/* YFABLES — knight art direction.
   Places the five knight plates across the page, reveals them on enter,
   drifts them, and parallaxes them at different depths. Art is decorative:
   aria-hidden, pointer-events:none (see css/style.css, "Knight art"). */
(function () {
  "use strict";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* natural sizes of the cropped plates (media/knights/<name>-<w>.webp) */
  const PLATE = {
    crowned:     { w: 1076, h: 1415, widths: [360, 600, 960] },
    redcape:     { w: 816,  h: 1050, widths: [360, 600, 816] },
    goldprofile: { w: 707,  h: 1358, widths: [360, 600, 707] },
    overhead:    { w: 748,  h: 1808, widths: [360, 600, 748] },
    charging:    { w: 1192, h: 1912, widths: [360, 600, 960] }
  };

  /* Placement map.
     side  l|r  — anchored to the viewport edge (x nudges it in/out)
     flip  mirror the plate so it faces / bleeds the right way
     h     desktop height   hm  mobile height   m  show on mobile
     op    resting opacity  depth  parallax factor (+ drifts with scroll, - against)
     fx    embers: 1 = soft, 2 = dense */
  const HERO = [
    { k: "crowned",  side: "l", x: "-5vw", bottom: "-3%", h: "clamp(360px, 80svh, 880px)", op: 0.62, depth: 0.16, fx: 1, blend: true, big: true },
    { k: "overhead", side: "r", x: "-1vw", top: "3%",     h: "clamp(420px, 96svh, 980px)", hm: "64svh", op: 0.74, mop: 0.4, depth: 0.07, fx: 1, blend: true, big: true, m: true }
  ];
  const AFTER = [
    { at: "#realms", k: "redcape", side: "r", x: "-1vw", top: "2rem", h: "clamp(400px, 44vw, 640px)", hm: "290px", op: 0.62, depth: 0.12, fx: 1, big: true, m: true, mop: 0.3 },
    { at: "#begin",  k: "redcape",     side: "l", x: "-1vw", flip: true, top: "8%", h: "clamp(300px, 30vw, 460px)", hm: "230px", op: 0.72, depth: -0.08, fx: 0, m: true, mop: 0.5 },
    { at: "#begin",  k: "charging",    side: "r", x: "-1vw", top: "-4%", h: "clamp(340px, 36vw, 560px)", op: 0.8, depth: 0.1, fx: 2 },
    { at: "#quest",  k: "goldprofile", side: "r", x: "1vw", flip: false, top: "2rem", h: "clamp(460px, 54vw, 760px)", op: 0.5, depth: 0.1, fx: 1, big: true }
  ];
  const REALMS = {
    motorcycle: { k: "charging",    side: "r", x: "-3vw", top: "30%", h: "clamp(420px, 46vw, 680px)", hm: "250px", op: 0.8,  depth: 0.1,   fx: 2, m: true, mop: 0.5 },
    promos:     { k: "goldprofile", side: "l", x: "2vw", flip: true, top: "32%", h: "clamp(340px, 34vw, 520px)", op: 0.62, depth: -0.06, fx: 0 },
    cinematic:  { k: "crowned",     side: "r", x: "-3vw", flip: true, top: "36%", h: "clamp(340px, 34vw, 500px)", hm: "230px", op: 0.5,  depth: 0.09,  fx: 1, m: true, mop: 0.4 },
    events:     { k: "overhead",    side: "l", x: "-1vw", flip: true, top: "28%", h: "clamp(400px, 42vw, 620px)", op: 0.6, depth: 0.05,  fx: 1 },
    dj:         { k: "charging",    side: "l", x: "-2vw", flip: true, top: "26%", h: "clamp(420px, 44vw, 660px)", op: 0.8, depth: 0.12,  fx: 2 },
    podcasts:   { k: "redcape",     side: "l", x: "-2vw", flip: true, top: "34%", h: "clamp(320px, 32vw, 480px)", op: 0.55, depth: -0.07, fx: 0 },
    fitness:    { k: "overhead",    side: "r", x: "-1vw", top: "26%", h: "clamp(400px, 42vw, 620px)", hm: "270px", op: 0.6,  depth: 0.08,  fx: 1, m: true, mop: 0.4 }
  };

  function html(c) {
    const p = PLATE[c.k];
    const srcset = p.widths.map((w) => `media/knights/${c.k}-${w}.webp ${w}w`).join(", ");
    const sizes = c.big ? "(max-width: 699px) 60vw, 46vw" : "(max-width: 699px) 40vw, 34vw";
    const cls = ["knight", "k-" + c.side, c.flip ? "is-flip" : "", c.blend ? "k-blend" : "", c.big ? "k-big" : "k-med", c.m ? "k-m" : "", "fx-" + (c.fx || 0)].filter(Boolean).join(" ");
    const st = [
      `--x:${c.x || "0px"}`, `--h:${c.h}`, `--hm:${c.hm || c.h}`, `--op:${c.op}`, `--mop:${c.mop || c.op}`,
      c.top ? `--top:${c.top}` : "", c.bottom ? `--bottom:${c.bottom}` : "",
      `--delay:${(-Math.random() * 12).toFixed(1)}s`
    ].filter(Boolean).join(";");
    const eager = c.big && c.blend; // hero plates
    return `<div class="${cls}" data-depth="${c.depth}" style="${st}" aria-hidden="true"><div class="knight-in"><picture><source type="image/webp" srcset="${srcset}" sizes="${sizes}"><img alt="" src="media/knights/${c.k}-${p.widths[1]}.webp" width="${p.w}" height="${p.h}" ${eager ? 'fetchpriority="low"' : 'loading="lazy"'} decoding="async"></picture></div></div>`;
  }
  function put(host, c) {
    if (!host) return;
    host.classList.add("has-knights");
    host.insertAdjacentHTML("afterbegin", html(c));
  }

  HERO.forEach((c) => put(document.getElementById("top"), c));
  AFTER.forEach((c) => put(document.querySelector(c.at), c));
  Object.keys(REALMS).forEach((id) => put(document.getElementById("realm-" + id), REALMS[id]));

  const knights = Array.from(document.querySelectorAll(".knight"));
  if (!knights.length) return;

  /* reveal on enter */
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.01 });
    knights.forEach((k) => io.observe(k));
  } else {
    knights.forEach((k) => k.classList.add("is-in"));
  }

  /* depth parallax */
  if (reduce) return;
  let ticking = false;
  const items = knights.map((el) => ({ el, host: el.parentElement, depth: parseFloat(el.dataset.depth) || 0 }));
  function frame() {
    ticking = false;
    const vh = window.innerHeight;
    for (const it of items) {
      const r = it.host.getBoundingClientRect();
      if (r.height === 0 || r.bottom < -300 || r.top > vh + 300) continue;
      /* distance of the plate's own anchor from screen centre (host can be tall) */
      const off = r.top + it.el.offsetTop + it.el.offsetHeight / 2 - vh / 2;
      it.el.style.transform = `translate3d(0, ${(-off * it.depth).toFixed(1)}px, 0)`;
    }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", req);
  window.addEventListener("load", req);
  req();
})();
