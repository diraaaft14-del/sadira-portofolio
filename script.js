(() => {
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* ---------- Menu mobile, menu aktif, fallback gambar ---------- */
const burger = $('.burger'), menu = $('#menu');
burger.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
$$('#menu a').forEach(a => a.addEventListener('click', () => {
  menu.classList.remove('open');
  burger.setAttribute('aria-expanded', false);
}));
const links = $$('#menu a');
const spy = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
}), { rootMargin: '-40% 0px -55% 0px' });
links.forEach(a => { const s = $(a.getAttribute('href')); s && spy.observe(s); });
$$('.ph img').forEach(img => {
  const miss = () => { img.parentElement.classList.add('missing'); img.remove(); };
  if (img.complete && img.naturalWidth === 0) miss();
  else img.addEventListener('error', miss, { once: true });
});

/* ---------- Animasi ---------- */
if (!(window.gsap && window.ScrollTrigger) || reduce) { root.classList.remove('js'); return; }
gsap.registerPlugin(ScrollTrigger);
const navH = () => $('.nav').offsetHeight;

// Lenis: smooth scroll yang tersambung ke ScrollTrigger
let lenis;
if (window.Lenis) {
  lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'), t = id.length > 1 && $(id);
    if (!t) return;
    e.preventDefault();
    lenis.scrollTo(t, { offset: -navH() + 1, duration: 1.5 });
    history.pushState(null, '', id);
  }));
}
const lock = on => lenis ? (on ? lenis.stop() : lenis.start()) : (document.body.style.overflow = on ? 'hidden' : '');

// ScrollTrigger dihitung ulang saat gambar selesai dimuat
let rt;
const refresh = () => { clearTimeout(rt); rt = setTimeout(() => ScrollTrigger.refresh(), 150); };
$$('img').forEach(i => { if (!i.complete) i.addEventListener('load', refresh, { once: true }); });
addEventListener('load', refresh);

// Progress bar scroll
gsap.to('.progress', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.2 } });

// Kursor pengikut (hanya desktop)
const cur = $('.cursor');
if (cur && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
  const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
  addEventListener('pointermove', e => { gsap.to(cur, { opacity: 1, duration: 0.3, overwrite: 'auto' }); xTo(e.clientX); yTo(e.clientY); });
  $$('a,button,.ph').forEach(el => {
    el.addEventListener('pointerenter', () => gsap.to(cur, { scale: 3.2, duration: 0.3 }));
    el.addEventListener('pointerleave', () => gsap.to(cur, { scale: 1, duration: 0.3 }));
  });
}

// Marquee: berjalan terus, ngebut mengikuti kecepatan scroll
const track = $('.marquee-track');
track.innerHTML += track.innerHTML + track.innerHTML + track.innerHTML;
const loop = gsap.to(track, { xPercent: -25, ease: 'none', duration: 18, repeat: -1 });
let dir = 1, boost = 0;
ScrollTrigger.create({ onUpdate: s => { dir = s.direction || dir; boost = Math.min(Math.abs(s.getVelocity()) / 180, 9); } });
gsap.ticker.add(() => { boost *= 0.94; loop.timeScale(loop.timeScale() + (dir * (1 + boost) - loop.timeScale()) * 0.08); });

// Judul section: huruf naik satu-satu + garis bawah menggambar
const split = el => {
  const txt = el.textContent.trim();
  el.setAttribute('aria-label', txt);
  el.textContent = '';
  txt.split(' ').forEach((w, i, a) => {
    const ws = document.createElement('span');
    ws.className = 'word'; ws.setAttribute('aria-hidden', 'true');
    [...w].forEach(c => { const s = document.createElement('span'); s.className = 'char'; s.textContent = c; ws.appendChild(s); });
    el.appendChild(ws);
    if (i < a.length - 1) el.appendChild(document.createTextNode(' '));
  });
  return $$('.char', el);
};
$$('h2').forEach(h => {
  const chars = split(h);
  gsap.set(h, { '--ul': 0 });
  gsap.timeline({ scrollTrigger: { trigger: h, start: 'top 88%' } })
    .from(chars, { yPercent: 110, rotate: 6, duration: 0.9, ease: 'power4.out', stagger: 0.025 })
    .to(h, { '--ul': 1, duration: 0.9, ease: 'power3.inOut' }, '-=0.5');
});

// Hero: parallax saat scroll
const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
gsap.to('.hero-text', { y: -90, opacity: 0.15, ease: 'none', scrollTrigger: heroST });
gsap.to('.hero .cutout img', { yPercent: 8, ease: 'none', scrollTrigger: heroST });

// About: teks menyala kata demi kata mengikuti scroll
$$('.about p').forEach(p => {
  p.innerHTML = p.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  gsap.fromTo($$('.w', p), { opacity: 0.2 }, { opacity: 1, stagger: 0.1, ease: 'none',
    scrollTrigger: { trigger: p, start: 'top 90%', end: 'bottom 75%', scrub: true } });
});
gsap.from('.about .cutout img', { yPercent: 12, opacity: 0, duration: 1.3, ease: 'power4.out', scrollTrigger: { trigger: '.about', start: 'top 65%' } });

// Education
$$('.edu').forEach(e => {
  const tl = gsap.timeline({ scrollTrigger: { trigger: e, start: 'top 82%' }, defaults: { ease: 'power3.out' } });
  tl.from($('.ph', e), { clipPath: 'inset(0 100% 0 0)', duration: 1.1, ease: 'power4.inOut' })
    .from($('.edu-info', e), { x: -40, opacity: 0, duration: 0.9 }, 0.3)
    .from($('.year', e), { x: 40, opacity: 0, duration: 0.9 }, 0.4);
  const im = $('img', e); im && tl.from(im, { scale: 1.3, duration: 1.4 }, 0);
});

// Projects: teks berurutan, gambar terbuka + zoom turun
$$('.project').forEach(p => {
  gsap.from($$('.p-text > *', p), { y: 40, opacity: 0, duration: 0.8, stagger: 0.06, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 75%' } });
  $$('.p-gal .ph', p).forEach((f, i) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: f, start: 'top 90%' } });
    tl.from(f, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'power4.inOut', delay: i * 0.08 });
    const im = $('img', f); im && tl.from(im, { scale: 1.25, duration: 1.4, ease: 'power3.out' }, 0);
  });
});

// Experience & Contact
gsap.from('.exp-grid article', { y: 70, opacity: 0, duration: 0.9, stagger: 0.15, ease: 'power3.out', scrollTrigger: { trigger: '.exp-grid', start: 'top 82%' } });
gsap.from('.contact-grid .cutout img', { yPercent: 10, opacity: 0, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: '#contact', start: 'top 60%' } });

// Motion: tag Tech Stack & kontak muncul berurutan, hover kartu
const M = window.Motion;
if (M) {
  const { animate, inView, hover, stagger } = M;
  const target = (a, b) => (a && a.nodeType ? a : (a && a.target) || (b && b.target));
  const pop = kids => animate(kids, { opacity: [0, 1], y: [14, 0], scale: [0.8, 1] }, { delay: stagger(0.06), duration: 0.5, ease: [0.22, 1, 0.36, 1] });
  inView('.tags', (a, b) => { const el = target(a, b); el && pop(el.children); });
  inView('.contact', (a, b) => { const el = target(a, b); el && pop($$('li', el)); });
  hover('.exp-grid article', (a) => {
    const im = $('img', a); if (!im) return;
    animate(im, { scale: 1.08 }, { duration: 0.6 });
    return () => animate(im, { scale: 1 }, { duration: 0.6 });
  });
  hover('.contact li', (a) => {
    animate(a, { x: 12 }, { duration: 0.3 });
    return () => animate(a, { x: 0 }, { duration: 0.3 });
  });
} else {
  $$('.tags span,.contact li').forEach(e => (e.style.opacity = 1));
}

// Loader -> intro hero
const intro = () => {
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .from('.nav', { yPercent: -100, duration: 0.8 })
    .from('.hero .line > span', { yPercent: 110, duration: 1.1, stagger: 0.1 }, 0.1)
    .from('.uline', { scaleX: 0, transformOrigin: 'left', duration: 1 }, 0.7)
    .from('.hero .cutout img', { xPercent: 50, opacity: 0, duration: 1.3 }, 0.3)
    .from('.hero .page', { opacity: 0, duration: 0.6 }, 1);
};
const loader = $('.loader'), count = $('.loader-count'), st = { p: 0 };
lock(true);
gsap.timeline({ onComplete: () => { loader.remove(); lock(false); ScrollTrigger.refresh(); } })
  .from('.loader-name', { yPercent: 110, duration: 0.8, ease: 'power4.out' }, 0)
  .to(st, { p: 100, duration: 1.4, ease: 'power2.inOut', onUpdate: () => { count.textContent = Math.round(st.p); loader.style.setProperty('--p', st.p / 100); } }, 0)
  .to('.loader-inner,.loader-count,.loader-bar', { opacity: 0, duration: 0.3 })
  .to(loader, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' })
  .add(intro, '-=0.6');
})();
