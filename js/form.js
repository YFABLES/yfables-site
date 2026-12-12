(function () {
  const form = document.getElementById("quest-form");
  if (!form) return;

  const FORM_ENDPOINT = "https://formsubmit.co/ajax/yf.company@yfables.com";
  // Set this later to also POST the inquiry JSON to a CRM.
  const WEBHOOK_URL = "";

  const RATES = {
    reel: 120,
    longform: 400,
    photo: 25,
    shootDay: 250,
    rush: 0.25
  };
  /* Internal bundle rates only — never shown by name.
     3 Reels = $350, 6 Reels = $650, 10 Reels + 1 hero video = $1,100. */
  const BUNDLES = [
    { reels: 3, longform: 0, price: 350 },
    { reels: 6, longform: 0, price: 650 },
    { reels: 10, longform: 1, price: 1100 }
  ];

  const steps = [...form.querySelectorAll(".step")];
  const thanks = document.getElementById("thanks");
  const statusEl = document.getElementById("form-status");
  const progressLabel = document.getElementById("progress-label");
  const ticks = [...document.querySelectorAll(".progress .tick")];
  const names = ["The Summons", "The Charge", "The Campaign", "Your Quote"];
  let step = 0;
  let lastQuote = null;

  function showStep(i) {
    step = i;
    steps.forEach((s, n) => s.classList.toggle("is-on", n === i));
    ticks.forEach((t, n) => {
      t.classList.toggle("is-done", n < i);
      t.classList.toggle("is-now", n === i);
    });
    if (progressLabel) progressLabel.textContent = `Step ${i + 1} of ${steps.length} — ${names[i]}`;
    form.querySelectorAll(".error").forEach((e) => (e.textContent = ""));
    if (i === 3) renderQuote();
    form.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function fieldVal(name) {
    const el = form.elements[name];
    if (!el) return "";
    if (el instanceof RadioNodeList) {
      const checked = [...form.querySelectorAll(`[name="${name}"]:checked`)];
      if (!checked.length) return "";
      if (checked[0].type === "checkbox") return checked.map((c) => c.value).join(", ");
      return checked[0].value;
    }
    return (el.value || "").trim();
  }
  function intVal(name) {
    const n = parseInt(fieldVal(name), 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function videoCost(reels, longform) {
    let best = reels * RATES.reel + longform * RATES.longform;
    let used = null;
    for (const b of BUNDLES) {
      const extraReels = Math.max(0, reels - b.reels);
      const extraLong = Math.max(0, longform - b.longform);
      const total = b.price + extraReels * RATES.reel + extraLong * RATES.longform;
      if (total < best) {
        best = total;
        used = b;
      }
    }
    return { total: best, bundle: used };
  }

  function videoLines(reels, longform, video) {
    const lines = [];
    const b = video.bundle;
    let reelAmt = 0;
    let longAmt = 0;
    if (!b) {
      reelAmt = reels * RATES.reel;
      longAmt = longform * RATES.longform;
    } else {
      const extraReels = Math.max(0, reels - b.reels);
      const extraLong = Math.max(0, longform - b.longform);
      const coveredReels = Math.min(reels, b.reels);
      const coveredLong = Math.min(longform, b.longform);
      const acReels = coveredReels * RATES.reel;
      const acLong = coveredLong * RATES.longform;
      const acSum = acReels + acLong;
      if (acSum > 0) {
        reelAmt = Math.round((b.price * (acReels / acSum)) * 100) / 100;
        longAmt = Math.round((b.price - reelAmt) * 100) / 100;
      } else {
        reelAmt = b.price;
      }
      reelAmt += extraReels * RATES.reel;
      longAmt += extraLong * RATES.longform;
    }
    if (reels) {
      lines.push({
        label: reels === 1 ? "1 Reel" : reels + " Reels",
        amount: reelAmt
      });
    }
    if (longform) {
      lines.push({
        label: longform === 1 ? "1 long-form video" : longform + " long-form videos",
        amount: longAmt
      });
    }
    return lines;
  }

  function computeQuote() {
    const reels = intVal("reels_needed");
    const longform = intVal("longform_videos_needed");
    const photosNeeded = (form.querySelector('input[name="photos_needed"]:checked') || {}).value === "Yes";
    const photos = photosNeeded ? intVal("photo_count") : 0;
    const shoot = ((form.querySelector('input[name="shoot_or_edit"]:checked') || {}).value || "").startsWith("Full shoot");
    const rush = ((form.querySelector('input[name="rush"]:checked') || {}).value === "Yes");
    const monthly = ((form.querySelector('input[name="monthly_content"]:checked') || {}).value === "Yes");

    const video = videoCost(reels, longform);
    const lines = videoLines(reels, longform, video);
    let subtotal = video.total;

    if (photos) {
      const amt = photos * RATES.photo;
      lines.push({
        label: photos === 1 ? "1 photo" : photos + " photos",
        amount: amt
      });
      subtotal += amt;
    }
    if (shoot) {
      lines.push({ label: "On-location shoot day", amount: RATES.shootDay });
      subtotal += RATES.shootDay;
    }

    let rushAmt = 0;
    if (rush) {
      rushAmt = Math.round(subtotal * RATES.rush * 100) / 100;
      lines.push({ label: "Rush delivery (+25%)", amount: rushAmt });
    }
    const total = subtotal + rushAmt;
    const deposit = Math.round(total * 50) / 100;

    const q = {
      lines, subtotal, rushAmt, total, deposit,
      reels, longform, photos, shoot, rush, monthly, noteExtra: ""
    };
    if (monthly) {
      q.noteExtra = "You asked about monthly content — Sean will quote a retainer separately; it is not included in this number.";
    }
    if (shoot) {
      q.noteExtra = (q.noteExtra ? q.noteExtra + " " : "") + "The shoot day is included here; Sean will confirm the production plan before work begins.";
    }
    if (!reels && !longform && !photos && !shoot) {
      q.noteExtra = "Add how many Reels, long-form videos, or photos you need on the previous steps to see a fuller quote.";
    }
    return q;
  }

  function money(n) {
    return n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: n % 1 ? 2 : 0 });
  }

  function renderQuote() {
    lastQuote = computeQuote();
    const q = lastQuote;
    const totalEl = document.getElementById("quote-total");
    const depEl = document.getElementById("quote-deposit");
    const table = document.getElementById("quote-table");
    const note = document.getElementById("quote-note");
    if (totalEl) totalEl.textContent = money(q.total);
    if (depEl) depEl.textContent = `50% deposit to begin: ${money(q.deposit)}`;
    if (table) {
      table.innerHTML = q.lines.map((l) =>
        `<tr><td>${escapeHtml(l.label)}</td><td>${money(l.amount)}</td></tr>`
      ).join("") + `<tr class="quote-sum"><td>Your quote</td><td>${money(q.total)}</td></tr>`;
    }
    if (note) note.textContent = q.noteExtra;
    updateVenmo(q);
  }

  function venmoNote(q) {
    return `YFABLES 50% deposit — quote ${money(q.total)}`;
  }
  function venmoHref(q) {
    const amt = q.deposit.toFixed(2);
    const note = venmoNote(q);
    return "https://venmo.com/u/Yfables?txn=pay&amount=" + encodeURIComponent(amt) + "&note=" + encodeURIComponent(note);
  }
  function updateVenmo(q) {
    const link = document.getElementById("venmo-pay-link");
    const label = document.getElementById("venmo-amount-label");
    if (link) {
      link.href = venmoHref(q);
      link.textContent = `Pay ${money(q.deposit)} deposit with Venmo`;
    }
    if (label) label.textContent = `@Yfables · ${money(q.deposit)}`;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function validate(i) {
    const err = steps[i].querySelector(".error");
    const need = (name, label) => {
      if (!fieldVal(name)) {
        if (err) err.textContent = `Please add your ${label}.`;
        form.elements[name]?.focus();
        return false;
      }
      return true;
    };
    if (i === 0) {
      if (!need("name", "name")) return false;
      if (!need("email", "email")) return false;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fieldVal("email"))) {
        if (err) err.textContent = "Please enter a valid email.";
        return false;
      }
    }
    if (i === 1) {
      const genres = [...form.querySelectorAll('input[name="genres"]:checked')].map((c) => c.value);
      if (!genres.length) {
        if (err) err.textContent = "Choose at least one genre to film.";
        return false;
      }
      if (!fieldVal("goal")) {
        if (err) err.textContent = "Tell us the goal of the content.";
        return false;
      }
    }
    if (i === 3) {
      const action = fieldVal("next_action");
      if (!action) {
        if (err) err.textContent = "Choose how you’d like to proceed — pay the deposit, book a call, or send this without paying yet.";
        return false;
      }
      if (action === "Pay 50% deposit now") {
        if (!fieldVal("shoot_appt_date") || !fieldVal("shoot_appt_time")) {
          if (err) err.textContent = "Pick a preferred shoot date and time so Sean can hold the calendar.";
          return false;
        }
      }
      if (action === "Book a discovery call") {
        if (!fieldVal("appointment_date") || !fieldVal("appointment_time")) {
          if (err) err.textContent = "Pick a preferred date and time for the discovery call.";
          return false;
        }
      }
    }
    return true;
  }

  form.querySelectorAll("[data-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (validate(step)) showStep(Math.min(step + 1, steps.length - 1));
    });
  });
  form.querySelectorAll("[data-prev]").forEach((btn) => {
    btn.addEventListener("click", () => showStep(Math.max(step - 1, 0)));
  });

  form.querySelectorAll(".stepper").forEach((s) => {
    const input = s.querySelector("input");
    s.querySelector("[data-dec]")?.addEventListener("click", () => {
      input.value = Math.max(0, (parseInt(input.value, 10) || 0) - 1);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    s.querySelector("[data-inc]")?.addEventListener("click", () => {
      input.value = Math.max(0, (parseInt(input.value, 10) || 0) + 1);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });

  form.querySelectorAll(".choice, .path-choice").forEach((c) => {
    const input = c.querySelector("input");
    if (!input) return;
    const syncGroup = () => {
      if (input.type === "radio") {
        form.querySelectorAll(`input[name="${input.name}"]`).forEach((r) => {
          r.closest(".choice, .path-choice")?.classList.toggle("is-on", r.checked);
        });
      } else {
        c.classList.toggle("is-on", !!input.checked);
      }
    };
    input.addEventListener("change", () => {
      syncGroup();
      if (input.name === "next_action") togglePanels();
      renderQuote();
    });
    syncGroup();
  });

  form.addEventListener("input", () => { if (step === 3) renderQuote(); });
  form.addEventListener("change", () => { if (step >= 1) renderQuote(); });

  function togglePanels() {
    const action = fieldVal("next_action");
    document.getElementById("pay-panel")?.classList.toggle("is-on", action === "Pay 50% deposit now");
    document.getElementById("call-panel")?.classList.toggle("is-on", action === "Book a discovery call");
    const submit = document.getElementById("submit-quest");
    if (submit) {
      if (action === "Pay 50% deposit now") submit.textContent = "Send & continue to Venmo";
      else if (action === "Book a discovery call") submit.textContent = "Request the call";
      else submit.textContent = "Send the Quest";
    }
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  form.querySelectorAll('input[type="date"]').forEach((d) => { if (!d.min) d.min = todayIso; });

  function collect() {
    const genres = [...form.querySelectorAll('input[name="genres"]:checked')].map((c) => c.value);
    const platforms = [...form.querySelectorAll('input[name="platforms"]:checked')].map((c) => c.value);
    const photosNeeded = (form.querySelector('input[name="photos_needed"]:checked') || {}).value || "No";
    const q = lastQuote || computeQuote();
    lastQuote = q;
    const breakdown = q.lines.map((l) => `${l.label}: ${money(l.amount)}`).join("\n");
    return {
      name: fieldVal("name"),
      business: fieldVal("business"),
      email: fieldVal("email"),
      phone: fieldVal("phone"),
      instagram_or_website: fieldVal("instagram_or_website"),
      industry: fieldVal("industry"),
      genres: genres.join(", "),
      goal: fieldVal("goal"),
      reels_needed: fieldVal("reels_needed") || "0",
      longform_videos_needed: fieldVal("longform_videos_needed") || "0",
      photos_needed: photosNeeded,
      photo_count: fieldVal("photo_count") || "0",
      shoot_or_edit: (form.querySelector('input[name="shoot_or_edit"]:checked') || {}).value || "",
      locations: fieldVal("locations"),
      shoot_dates: fieldVal("shoot_dates"),
      deadline: fieldVal("deadline"),
      rush: (form.querySelector('input[name="rush"]:checked') || {}).value || "No",
      platforms: platforms.join(", "),
      budget: fieldVal("budget"),
      monthly_content: (form.querySelector('input[name="monthly_content"]:checked') || {}).value || "No",
      brand_style: fieldVal("brand_style"),
      how_heard: fieldVal("how_heard"),
      next_action: fieldVal("next_action"),
      shoot_appt_date: fieldVal("shoot_appt_date"),
      shoot_appt_time: fieldVal("shoot_appt_time"),
      appointment_date: fieldVal("appointment_date"),
      appointment_time: fieldVal("appointment_time"),
      notes: fieldVal("notes"),
      quote_total: q.total,
      quote_deposit: q.deposit,
      quote_breakdown: breakdown,
      quote_total_label: money(q.total),
      quote_deposit_label: money(q.deposit),
      quote: q
    };
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validate(step)) return;
    const data = collect();
    statusEl.textContent = "Sending your quest…";
    const option = data.next_action;
    const subject = `NEW YFABLES LEAD — ${data.name} — ${option} — ${data.quote_total_label}`;
    const payload = {
      _subject: subject,
      _template: "table",
      _captcha: "false",
      "Name": data.name,
      "Business": data.business,
      "Email": data.email,
      "Phone": data.phone,
      "Instagram or website": data.instagram_or_website,
      "Industry": data.industry,
      "Genres to film": data.genres,
      "Goal of the content": data.goal,
      "Short-form Reels needed": data.reels_needed,
      "Long-form / 16:9 videos needed": data.longform_videos_needed,
      "Photos needed": data.photos_needed,
      "Number of photos": data.photo_count,
      "Shoot or edit-only": data.shoot_or_edit,
      "Locations": data.locations,
      "Preferred shoot window": data.shoot_dates,
      "Deadline": data.deadline,
      "Rush delivery (within 5 days, +25%)": data.rush,
      "Platforms": data.platforms,
      "Budget range": data.budget,
      "Ongoing monthly content": data.monthly_content,
      "NEXT STEP": option,
      "Quote — total": data.quote_total_label,
      "Quote — 50% deposit": data.quote_deposit_label,
      "Quote — itemized breakdown": data.quote_breakdown,
      "Requested shoot date": data.shoot_appt_date,
      "Requested shoot time (America/Denver)": data.shoot_appt_time,
      "Preferred discovery call date": data.appointment_date,
      "Preferred discovery call time (America/Denver)": data.appointment_time,
      "Brand style / references": data.brand_style,
      "How they heard about YFABLES": data.how_heard,
      "Notes": data.notes
    };

    const webhookBody = {
      source: "yfables-site",
      subject,
      next_action: option,
      quote: {
        total: data.quote_total,
        deposit: data.quote_deposit,
        currency: "USD",
        breakdown: data.quote.lines,
        rush: data.quote.rush,
        shoot: data.quote.shoot
      },
      contact: {
        name: data.name,
        business: data.business,
        email: data.email,
        phone: data.phone,
        instagram_or_website: data.instagram_or_website,
        industry: data.industry
      },
      project: {
        genres: data.genres,
        goal: data.goal,
        reels_needed: Number(data.reels_needed) || 0,
        longform_videos_needed: Number(data.longform_videos_needed) || 0,
        photos_needed: data.photos_needed,
        photo_count: Number(data.photo_count) || 0,
        shoot_or_edit: data.shoot_or_edit,
        locations: data.locations,
        shoot_dates: data.shoot_dates,
        deadline: data.deadline,
        rush: data.rush,
        platforms: data.platforms,
        budget: data.budget,
        monthly_content: data.monthly_content
      },
      schedule: {
        shoot_date: data.shoot_appt_date,
        shoot_time: data.shoot_appt_time,
        call_date: data.appointment_date,
        call_time: data.appointment_time,
        timezone: "America/Denver"
      },
      brand_style: data.brand_style,
      how_heard: data.how_heard,
      notes: data.notes,
      submitted_at: new Date().toISOString()
    };

    try {
      const res = await fetch(FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json().catch(() => ({}));
      const ok = res.ok && (json.success === true || json.success === "true" || /success|sent|thank/i.test(JSON.stringify(json)));
      const activate = /confirm|activat|check your email|verify/i.test(JSON.stringify(json));

      if (WEBHOOK_URL) {
        fetch(WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(webhookBody)
        }).catch(() => {});
      }

      if (ok || activate) {
        showThanks(data, activate);
        if (data.next_action === "Pay 50% deposit now") {
          // Give the thanks state a moment, then open Venmo with amount + note.
          setTimeout(() => window.open(venmoHref(data.quote), "_blank", "noopener"), 600);
        }
      } else {
        statusEl.textContent = json.message || json.error || "Something went wrong. Email yf.company@yfables.com directly and we’ll take it from there.";
      }
    } catch (err) {
      statusEl.textContent = "Could not send just now. Email yf.company@yfables.com and we’ll pick it up.";
    }
  });

  function showThanks(data, pendingActivation) {
    form.style.display = "none";
    thanks.classList.add("is-on");
    const lead = document.getElementById("thanks-lead");
    const qbox = document.getElementById("thanks-quote");
    const q = data.quote;
    if (qbox) {
      qbox.innerHTML = `<p class="kicker">Your quote</p>
        <p class="quote-total">${money(q.total)}</p>
        <p class="quote-deposit">50% deposit: ${money(q.deposit)}</p>
        <table class="quote-table">${q.lines.map((l) => `<tr><td>${escapeHtml(l.label)}</td><td>${money(l.amount)}</td></tr>`).join("")}</table>`;
    }
    if (pendingActivation) {
      lead.textContent = "Your inquiry is in the queue. If this is the first message from the site, Sean may need to confirm the form inbox — you’ll still hear back.";
    } else if (data.next_action === "Pay 50% deposit now") {
      lead.textContent = `You chose to pay the ${money(q.deposit)} deposit now. Use the Venmo button below if the window didn’t open. Sean will confirm your shoot time.`;
    } else if (data.next_action === "Book a discovery call") {
      lead.textContent = "You requested a discovery call. Add it to your calendar below — Sean will confirm the time.";
    } else {
      lead.textContent = "You sent the brief without paying yet. Sean will follow up at the email you gave. You can still pay the deposit below whenever you’re ready.";
    }

    const cal = document.getElementById("cal-row");
    const venmoThanks = thanks.querySelector(".venmo-box a.btn");
    if (venmoThanks) {
      venmoThanks.href = venmoHref(q);
      venmoThanks.textContent = `Pay ${money(q.deposit)} deposit with Venmo`;
    }

    let calDate = "", calTime = "", calKind = "";
    if (data.next_action === "Pay 50% deposit now" && data.shoot_appt_date && data.shoot_appt_time) {
      calDate = data.shoot_appt_date; calTime = data.shoot_appt_time; calKind = "shoot";
    } else if (data.appointment_date && data.appointment_time) {
      calDate = data.appointment_date; calTime = data.appointment_time; calKind = "call";
    }
    if (calDate && calTime) {
      cal.style.display = "";
      const { icsUrl, gcal } = calendarLinks(data, calDate, calTime, calKind);
      document.getElementById("ics-link").href = icsUrl;
      document.getElementById("gcal-link").href = gcal;
      const label = calKind === "shoot" ? "Shoot" : "Discovery call";
      document.getElementById("appt-readout").textContent =
        `${label} requested: ${calDate} at ${formatTime(calTime)} America/Denver.`;
      document.getElementById("ics-link").setAttribute("download", calKind === "shoot" ? "YFABLES-shoot.ics" : "YFABLES-discovery-call.ics");
    } else {
      cal.style.display = "none";
    }
    thanks.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function formatTime(t) {
    const [h, m] = t.split(":").map(Number);
    const am = h >= 12 ? "PM" : "AM";
    const hr = ((h + 11) % 12) + 1;
    return `${hr}:${String(m || 0).padStart(2, "0")} ${am}`;
  }

  function calendarLinks(data, date, time, kind) {
    const start = parseDenver(date, time);
    const mins = kind === "shoot" ? 180 : 30;
    const end = new Date(start.getTime() + mins * 60 * 1000);
    const title = kind === "shoot" ? "YFABLES shoot" : "YFABLES Discovery Call";
    const details = kind === "shoot"
      ? `Requested shoot with YFABLES (Sean Yraguen).\n\n${data.name}${data.business ? " / " + data.business : ""}\nQuote ${money(data.quote.total)} · 50% deposit ${money(data.quote.deposit)}\n${data.quote_breakdown}\n\nYFABLES will confirm this time.\nyf.company@yfables.com`
      : `Discovery call with YFABLES (Sean Yraguen).\n\nRequested for ${data.name}${data.business ? " / " + data.business : ""}.\nQuote ${money(data.quote.total)}\nGenres: ${data.genres}\n\nYFABLES will confirm this time.\nyf.company@yfables.com`;
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//YFABLES//Quest//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `DTSTART;TZID=America/Denver:${fmtICS(start, false)}`,
      `DTEND;TZID=America/Denver:${fmtICS(end, false)}`,
      `SUMMARY:${title}`,
      `DESCRIPTION:${icsEscape(details)}`,
      "LOCATION:YFABLES will confirm",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const icsUrl = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
    const gcal = "https://calendar.google.com/calendar/render?action=TEMPLATE"
      + "&text=" + encodeURIComponent(title)
      + "&dates=" + fmtICS(toUTC(start), true) + "/" + fmtICS(toUTC(end), true)
      + "&details=" + encodeURIComponent(details)
      + "&ctz=America/Denver";
    return { icsUrl, gcal };
  }

  function parseDenver(date, time) {
    const [y, mo, d] = date.split("-").map(Number);
    const [hh, mm] = time.split(":").map(Number);
    const guess = new Date(Date.UTC(y, mo - 1, d, hh + 7, mm || 0));
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Denver", hour: "2-digit", minute: "2-digit",
      hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit"
    });
    const parts = Object.fromEntries(fmt.formatToParts(guess).map((p) => [p.type, p.value]));
    const got = `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
    const want = `${String(y).padStart(4,"0")}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")} ${String(hh).padStart(2,"0")}:${String(mm||0).padStart(2,"0")}`;
    if (got !== want) return new Date(guess.getTime() - 60 * 60 * 1000);
    return guess;
  }
  function toUTC(d) { return d; }
  function fmtICS(d, z) {
    const pad = (n) => String(n).padStart(2, "0");
    if (z) {
      return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z";
    }
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Denver", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    });
    const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
    return `${p.year}${p.month}${p.day}T${p.hour}${p.minute}${p.second}`;
  }
  function icsEscape(s) {
    return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,");
  }
})();
