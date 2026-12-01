(function () {
  const works = (window.YFABLES && window.YFABLES.works) || [];
  const realms = (window.YFABLES && window.YFABLES.realms) || [];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* Nav */
  const nav = document.querySelector(".nav");
  const drawer = document.querySelector(".nav-drawer");
  const openBtn = document.querySelector(".nav-toggle");
  const closeBtn = document.querySelector(".drawer-close");
  function setNav() {
    if (nav) nav.classList.toggle("is-solid", window.scrollY > 24);
  }
  setNav();
  window.addEventListener("scroll", setNav, { passive: true });
  function openDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    document.body.style.overflow = open ? "hidden" : "";
  }
  openBtn && openBtn.addEventListener("click", () => openDrawer(true));
  closeBtn && closeBtn.addEventListener("click", () => openDrawer(false));
  drawer && drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => openDrawer(false)));

  /* Ember / fog particles */
  const canvas = document.getElementById("embers");
  if (canvas && !reduce) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, parts = [];
    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      const n = Math.min(70, Math.floor((w * h) / 28000));
      parts = Array.from({ length: n }, () => spawn(true));
    }
    function spawn(anywhere) {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 10,
        r: Math.random() * 1.6 + 0.4,
        s: Math.random() * 0.35 + 0.12,
        a: Math.random() * 0.45 + 0.08,
        drift: (Math.random() - 0.5) * 0.25,
        gold: Math.random() > 0.3
      };
    }
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.y -= p.s;
        p.x += p.drift;
        if (p.y < -8) Object.assign(p, spawn(false));
        ctx.beginPath();
        ctx.fillStyle = p.gold
          ? `rgba(232, 200, 120, ${p.a})`
          : `rgba(216, 106, 50, ${p.a})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    resize();
    window.addEventListener("resize", resize);
    tick();
  }

  /* Hero parallax */
  const heroVid = document.querySelector(".hero-media video, .hero-media img");
  if (heroVid && !reduce) {
    window.addEventListener("scroll", () => {
      const y = Math.min(window.scrollY, 800);
      heroVid.style.transform = `scale(${1.06 + y * 0.00015}) translateY(${y * 0.12}px)`;
    }, { passive: true });
  }

  /* Reveal */
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) e.target.classList.add("in");
  }, { threshold: 0.01, rootMargin: "80px 0px 80px 0px" });
  function revealVisible() {
    document.querySelectorAll(".reveal:not(.in)").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight + 120 && r.bottom > -120) el.classList.add("in");
    });
  }
  function watchReveal(el) {
    io.observe(el);
  }
  document.querySelectorAll(".reveal").forEach(watchReveal);
  window.addEventListener("scroll", revealVisible, { passive: true });
  window.addEventListener("resize", revealVisible);
  window.addEventListener("load", revealVisible);
  setTimeout(revealVisible, 200);
  setTimeout(revealVisible, 1000);

  /* Render realms + cards */
  const mount = document.getElementById("realms-mount");
  if (mount) {
    mount.innerHTML = realms.map((r) => {
      const stills = (r.stills || []).map((s) =>
        `<img src="${s.src}" alt="${escapeHtml(s.alt || "")}" loading="lazy" width="1200" height="800">`
      ).join("");
      return `
        <article class="realm-block reveal" data-realm="${r.id}" id="realm-${r.id}">
          <div class="realm-banner">
            <img src="${r.banner}" alt="" loading="lazy">
            <div class="copy">
              <p class="kicker">${escapeHtml(r.kicker)}</p>
              <h3>${escapeHtml(r.name)}</h3>
              <p>${escapeHtml(r.for)}</p>
            </div>
          </div>
          ${stills ? `<div class="stills">${stills}</div>` : ""}
          <div class="grid" data-realm-grid="${r.id}"></div>
        </article>`;
    }).join("");
    document.querySelectorAll("#realms-mount .reveal").forEach(watchReveal);
  }

  const byRealm = {};
  for (const w of works) (byRealm[w.realm] ||= []).push(w);

  function cardHTML(w) {
    const fmt = w.format === "film" ? "16:9 Film" : "Reel · 9:16";
    const badge = w.format === "film" ? "Film" : "Reel";
    return `
      <figure class="card" data-id="${w.id}" data-realm="${w.realm}" data-format="${w.format}" data-aspect="${w.aspect}" tabindex="0" role="button" aria-label="Play ${escapeHtml(w.title)}">
        <div class="card-frame">
          <img src="${w.poster}" alt="${escapeHtml(w.title)}" loading="lazy">
          <video muted loop playsinline preload="none" poster="${w.poster}"></video>
          <span class="badge">${badge}</span>
        </div>
        <figcaption>${escapeHtml(w.title)}<span>${fmt}</span></figcaption>
      </figure>`;
  }

  for (const r of realms) {
    const grid = document.querySelector(`[data-realm-grid="${r.id}"]`);
    if (!grid) continue;
    const items = byRealm[r.id] || [];
    const hasFilm = items.some((w) => w.aspect === "16:9");
    const hasReel = items.some((w) => w.aspect === "9:16");
    if (hasFilm && !hasReel) grid.setAttribute("data-mix", "wide");
    grid.innerHTML = items.map(cardHTML).join("");
  }

  /* Filters */
  let realmFilter = "all";
  let formatFilter = "all";
  function applyFilters() {
    document.querySelectorAll(".realm-block").forEach((block) => {
      const id = block.getAttribute("data-realm");
      const showRealm = realmFilter === "all" || realmFilter === id;
      block.style.display = showRealm ? "" : "none";
    });
    document.querySelectorAll(".card").forEach((card) => {
      const ok = formatFilter === "all" || card.getAttribute("data-format") === formatFilter;
      card.classList.toggle("is-hidden", !ok);
    });
  }
  document.querySelectorAll("[data-filter-realm]").forEach((btn) => {
    btn.addEventListener("click", () => {
      realmFilter = btn.getAttribute("data-filter-realm");
      document.querySelectorAll("[data-filter-realm]").forEach((b) => b.classList.toggle("is-on", b === btn));
      applyFilters();
    });
  });
  document.querySelectorAll("[data-filter-format]").forEach((btn) => {
    btn.addEventListener("click", () => {
      formatFilter = btn.getAttribute("data-filter-format");
      document.querySelectorAll("[data-filter-format]").forEach((b) => b.classList.toggle("is-on", b === btn));
      applyFilters();
    });
  });

  /* Hover-to-play */
  function bindCard(card) {
    const work = works.find((w) => w.id === card.getAttribute("data-id"));
    if (!work) return;
    const video = card.querySelector("video");
    function ensureSrc() {
      if (video && !video.getAttribute("src")) {
        video.src = work.src;
        video.preload = "metadata";
      }
    }
    function playPreview() {
      if (reduce) return;
      ensureSrc();
      video.play().then(() => card.classList.add("is-playing")).catch(() => {});
    }
    function stopPreview() {
      video.pause();
      card.classList.remove("is-playing");
    }
    if (fine) {
      card.addEventListener("mouseenter", playPreview);
      card.addEventListener("mouseleave", stopPreview);
    }
    card.addEventListener("click", () => openLightbox(work.id));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(work.id); }
    });
  }
  document.querySelectorAll(".card").forEach(bindCard);

  /* Lightbox */
  const lb = document.getElementById("lightbox");
  const lbVideo = document.getElementById("lightbox-video");
  const lbTitle = document.getElementById("lightbox-title");
  let lbIndex = 0;
  const visibleWorks = () =>
    works.filter((w) => {
      if (realmFilter !== "all" && w.realm !== realmFilter) return false;
      if (formatFilter !== "all" && w.format !== formatFilter) return false;
      return true;
    });

  function openLightbox(id) {
    const list = visibleWorks();
    lbIndex = Math.max(0, list.findIndex((w) => w.id === id));
    showLB(list);
  }
  function showLB(list) {
    const listUse = list || visibleWorks();
    const w = listUse[lbIndex];
    if (!w || !lb) return;
    lb.classList.add("is-open");
    lb.classList.toggle("is-vert", w.aspect === "9:16");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lbTitle.textContent = w.title + (w.note ? "  ·  " + w.note : "");
    lbVideo.pause();
    lbVideo.src = w.src;
    lbVideo.poster = w.poster;
    lbVideo.controls = true;
    lbVideo.muted = false;
    lbVideo.play().catch(() => {});
  }
  function closeLB() {
    if (!lb) return;
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lbVideo.pause();
    lbVideo.removeAttribute("src");
    lbVideo.load();
  }
  function stepLB(dir) {
    const list = visibleWorks();
    if (!list.length) return;
    lbIndex = (lbIndex + dir + list.length) % list.length;
    showLB(list);
  }
  document.getElementById("lightbox-close")?.addEventListener("click", closeLB);
  document.getElementById("lightbox-prev")?.addEventListener("click", (e) => { e.stopPropagation(); stepLB(-1); });
  document.getElementById("lightbox-next")?.addEventListener("click", (e) => { e.stopPropagation(); stepLB(1); });
  lb?.addEventListener("click", (e) => { if (e.target === lb) closeLB(); });
  document.addEventListener("keydown", (e) => {
    if (!lb?.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLB();
    if (e.key === "ArrowLeft") stepLB(-1);
    if (e.key === "ArrowRight") stepLB(1);
  });


  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  window.YFABLES_UI = { openLightbox, closeLB };
})();
