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

  /* Render realms + coverflow */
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
          <div class="coverflow" data-coverflow="${r.id}">
            <div class="coverflow-frame">
              <button class="coverflow-nav coverflow-prev" type="button" aria-label="Previous video">‹</button>
              <div class="coverflow-stage" tabindex="0" role="region" aria-roledescription="carousel" aria-label="${escapeHtml(r.name)} work">
                <div class="coverflow-track" data-realm-grid="${r.id}"></div>
              </div>
              <button class="coverflow-nav coverflow-next" type="button" aria-label="Next video">›</button>
            </div>
            <div class="coverflow-meter" aria-hidden="true"><span class="coverflow-meter-fill"></span></div>
            <div class="coverflow-dots" role="tablist" aria-label="Choose a video"></div>
          </div>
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
      <figure class="card" data-id="${w.id}" data-realm="${w.realm}" data-format="${w.format}" data-aspect="${w.aspect}" tabindex="-1" role="button" aria-label="Play ${escapeHtml(w.title)}">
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
    grid.innerHTML = (byRealm[r.id] || []).map(cardHTML).join("");
  }

  const liteMQ = window.matchMedia("(max-width: 699px), ((hover: none) and (pointer: coarse))");

  function ensureSrc(card) {
    const work = works.find((w) => w.id === card.getAttribute("data-id"));
    const video = card.querySelector("video");
    if (!work || !video) return video;
    if (!video.getAttribute("src")) {
      video.src = work.src;
      video.preload = "metadata";
    }
    return video;
  }
  function playPreview(card) {
    if (reduce) return;
    const video = ensureSrc(card);
    if (!video) return;
    video.play().then(() => card.classList.add("is-playing")).catch(() => {});
  }
  function stopPreview(card) {
    const video = card.querySelector("video");
    if (!video) return;
    video.pause();
    card.classList.remove("is-playing");
  }

  function initCoverflow(root) {
    const stage = root.querySelector(".coverflow-stage");
    const track = root.querySelector(".coverflow-track");
    const prevBtn = root.querySelector(".coverflow-prev");
    const nextBtn = root.querySelector(".coverflow-next");
    const dotsWrap = root.querySelector(".coverflow-dots");
    const meterFill = root.querySelector(".coverflow-meter-fill");
    if (!stage || !track) return;

    let items = [];
    let pos = 0;
    let target = 0;
    let vel = 0;
    let pressing = false;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startPos = 0;
    let lastX = 0;
    let lastT = 0;
    let pointerId = null;
    let raf = 0;
    let snapTimer = 0;
    let lastIndex = -1;

    function visible() {
      return [...track.querySelectorAll(".card")].filter((c) => !c.classList.contains("is-hidden"));
    }
    function isLite() {
      return liteMQ.matches;
    }
    function spacing() {
      const c = items[Math.round(Math.max(0, Math.min(items.length - 1, pos)))] || items[0];
      const w = (c && c.offsetWidth) || 260;
      return isLite() ? w * 0.5 : w * 0.58;
    }
    function metrics() {
      const liteMode = isLite();
      return {
        spacing: spacing(),
        rot: reduce ? 0 : (liteMode ? 16 : 46),
        zStep: reduce ? 8 : (liteMode ? 36 : 150),
        scaleStep: liteMode ? 0.07 : 0.11,
        maxVisible: liteMode ? 2.35 : 3.15
      };
    }

    function renderDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = items.map((card, i) => {
        const title = card.querySelector("figcaption")?.childNodes[0]?.textContent?.trim() || ("Video " + (i + 1));
        return `<button type="button" role="tab" aria-label="${escapeHtml(title)}" aria-selected="false" data-go="${i}"></button>`;
      }).join("");
      dotsWrap.querySelectorAll("button").forEach((btn) => {
        btn.addEventListener("click", () => goTo(Number(btn.getAttribute("data-go"))));
      });
    }

    function layout() {
      const n = items.length;
      const m = metrics();
      const max = Math.max(0, n - 1);
      items.forEach((card, i) => {
        const off = i - pos;
        const abs = Math.abs(off);
        const x = off * m.spacing;
        const z = -abs * m.zStep;
        const ry = Math.max(-66, Math.min(66, -off * m.rot));
        const s = Math.max(0.58, 1 - abs * m.scaleStep);
        const hidden = abs > m.maxVisible;
        const opacity = hidden ? 0 : Math.max(0.28, 1 - abs * 0.2);
        const bright = abs < 0.45 ? 1 : Math.max(0.42, 1 - abs * 0.2);
        card.style.transform = `translate(-50%, -50%) translateX(${x}px) translateZ(${z}px) rotateY(${ry}deg) scale(${s})`;
        card.style.opacity = String(opacity);
        card.style.zIndex = String(Math.round(120 - abs * 12));
        card.style.filter = hidden ? "none" : `brightness(${bright}) saturate(${abs < 0.45 ? 1 : 0.72})`;
        card.style.pointerEvents = hidden ? "none" : "auto";
        const isCenter = abs < 0.5;
        card.classList.toggle("is-center", isCenter);
        card.classList.toggle("is-side", !isCenter);
        card.setAttribute("aria-hidden", isCenter ? "false" : "true");
        card.tabIndex = -1;
      });
      track.querySelectorAll(".card.is-hidden").forEach((card) => {
        card.style.opacity = "0";
        card.style.pointerEvents = "none";
        card.classList.remove("is-center");
      });
      const idx = n ? Math.max(0, Math.min(max, Math.round(pos))) : 0;
      if (dotsWrap) {
        dotsWrap.querySelectorAll("button").forEach((b, i) => {
          const on = i === idx;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
      }
      if (meterFill) {
        meterFill.style.width = (n <= 1 ? 100 : ((Math.min(max, Math.max(0, pos)) + 1) / n) * 100) + "%";
      }
      if (prevBtn) prevBtn.disabled = n <= 1 || (pos <= 0.04 && !pressing);
      if (nextBtn) nextBtn.disabled = n <= 1 || (pos >= max - 0.04 && !pressing);
      if (stage) {
        stage.setAttribute("aria-valuemin", "1");
        stage.setAttribute("aria-valuemax", String(Math.max(1, n)));
        stage.setAttribute("aria-valuenow", String(idx + 1));
      }
      syncPlayback(idx);
    }

    function syncPlayback(idx) {
      const settled = Math.abs(pos - idx) < 0.12;
      const allow = fine && !reduce && !isLite() && settled && items.length;
      const center = items[idx];
      items.forEach((card) => {
        if (allow && card === center) {
          if (lastIndex !== idx || !card.classList.contains("is-playing")) playPreview(card);
        } else {
          stopPreview(card);
        }
      });
      if (settled) lastIndex = idx;
    }

    function tick() {
      raf = 0;
      if (pressing && dragging) {
        layout();
        return;
      }
      const d = target - pos;
      if (Math.abs(d) < 0.0015) {
        pos = target;
        layout();
        return;
      }
      pos += d * (reduce ? 1 : 0.18);
      layout();
      raf = requestAnimationFrame(tick);
    }
    function kick() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function clampTarget(t) {
      const max = Math.max(0, items.length - 1);
      return Math.max(0, Math.min(max, t));
    }
    function goTo(i, instant) {
      target = clampTarget(Math.round(i));
      if (instant) {
        pos = target;
        layout();
        return;
      }
      kick();
    }
    function snap() {
      goTo(Math.round(clampTarget(target)));
    }

    function onDown(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target.closest(".coverflow-nav")) return;
      pressing = true;
      dragging = false;
      startX = e.clientX;
      startY = e.clientY;
      startPos = pos;
      lastX = e.clientX;
      lastT = performance.now();
      vel = 0;
      pointerId = e.pointerId;
    }
    function onMove(e) {
      if (!pressing || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!dragging) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          pressing = false;
          return;
        }
        dragging = true;
        try { stage.setPointerCapture(pointerId); } catch (_) {}
        stage.classList.add("is-dragging");
      }
      e.preventDefault();
      const sp = spacing() || 160;
      let next = startPos - dx / sp;
      const max = Math.max(0, items.length - 1);
      if (next < 0) next *= 0.32;
      if (next > max) next = max + (next - max) * 0.32;
      pos = next;
      target = next;
      const now = performance.now();
      const dt = Math.max(7, now - lastT);
      vel = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastT = now;
      layout();
    }
    function onUp(e) {
      if (!pressing || (e.pointerId !== undefined && e.pointerId !== pointerId)) return;
      const wasDrag = dragging;
      pressing = false;
      stage.classList.remove("is-dragging");
      if (wasDrag) {
        const sp = spacing() || 160;
        target = clampTarget(pos - vel * 240 / (sp / 160));
        snap();
        dragging = false;
        return;
      }
      dragging = false;
      const card = e.target.closest(".card");
      if (card && items.includes(card)) {
        const i = items.indexOf(card);
        if (i === Math.round(clampTarget(pos))) {
          const id = card.getAttribute("data-id");
          if (id) openLightbox(id);
        } else {
          goTo(i);
        }
      }
    }

    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);

    stage.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) + 1) return;
      e.preventDefault();
      const sp = spacing() || 160;
      target = clampTarget(target + e.deltaX / sp);
      pos = target;
      layout();
      clearTimeout(snapTimer);
      snapTimer = setTimeout(snap, 90);
    }, { passive: false });

    stage.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(Math.round(pos) - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(Math.round(pos) + 1); }
      if (e.key === "Enter" || e.key === " ") {
        const c = items[Math.round(clampTarget(pos))];
        if (c) { e.preventDefault(); openLightbox(c.getAttribute("data-id")); }
      }
    });

    prevBtn && prevBtn.addEventListener("click", () => goTo(Math.round(pos) - 1));
    nextBtn && nextBtn.addEventListener("click", () => goTo(Math.round(pos) + 1));

    const ro = new ResizeObserver(() => layout());
    ro.observe(stage);

    root.refresh = function refresh(keep) {
      const currentId = items[Math.round(clampTarget(pos))]?.getAttribute("data-id");
      items = visible();
      renderDots();
      let next = 0;
      if (keep && currentId) {
        const i = items.findIndex((c) => c.getAttribute("data-id") === currentId);
        if (i >= 0) next = i;
      }
      pos = next;
      target = next;
      lastIndex = -1;
      layout();
    };
    root.refresh(false);
  }

  const flows = [...document.querySelectorAll("[data-coverflow]")];
  flows.forEach(initCoverflow);
  if (liteMQ.addEventListener) liteMQ.addEventListener("change", () => flows.forEach((f) => f.refresh?.(true)));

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
    flows.forEach((f) => {
      const block = f.closest(".realm-block");
      if (block && block.style.display === "none") return;
      f.refresh?.(true);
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
