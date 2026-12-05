/* ==========================================================================
   Thinlab — site behaviour
   - colour theme toggle (persisted, respects OS default until first choice)
   - hash routing between the four page sections
   - mobile nav, floating-nav scroll state, scroll progress bar
   - reveal-on-scroll + count-up numbers
   - hero tilt, instructor-console demo
   - member enquiry form (stored in memory for this visit)
   - team login / submissions table
   ========================================================================== */
(function () {
  "use strict";

  var ROUTES = ["home", "chungabox", "why", "contact"];
  var ADMIN_PASSCODE = "thinlab2026";
  var THEME_KEY = "thinlab-theme";
  var leads = [];
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- theme ---------- */
  function currentTheme() {
    var t = document.documentElement.getAttribute("data-theme");
    if (t === "light" || t === "dark") return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function wireTheme() {
    var btn = document.getElementById("themeToggle");
    if (!btn) return;
    btn.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  /* ---------- routing ---------- */
  function routeFromHash() {
    var h = (location.hash || "#home").replace(/^#/, "");
    return ROUTES.indexOf(h) === -1 ? "home" : h;
  }

  function applyRoute() {
    var route = routeFromHash();

    var pages = document.querySelectorAll(".page");
    for (var i = 0; i < pages.length; i++) {
      pages[i].classList.toggle("is-active", pages[i].getAttribute("data-page") === route);
    }

    var navEls = document.querySelectorAll("[data-nav]");
    for (var j = 0; j < navEls.length; j++) {
      navEls[j].classList.toggle("is-current", navEls[j].getAttribute("data-nav") === route);
    }

    setMenu(false);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" in document.documentElement.style ? "instant" : "auto" });
    revealInView();
    onScroll();
  }

  /* ---------- nav ---------- */
  function setMenu(open) {
    var navLinks = document.getElementById("navLinks");
    var toggle = document.getElementById("navToggle");
    var topnav = document.getElementById("topnav");
    if (navLinks) navLinks.classList.toggle("is-open", open);
    if (topnav) topnav.classList.toggle("menu-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }

  function wireNav() {
    window.addEventListener("hashchange", applyRoute);
    var toggle = document.getElementById("navToggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        setMenu(toggle.getAttribute("aria-expanded") !== "true");
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }

  /* ---------- scroll: floating nav + progress ---------- */
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    var topnav = document.getElementById("topnav");
    if (topnav) topnav.classList.toggle("is-scrolled", y > 12);
    var bar = document.getElementById("scrollProgress");
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty("--p", max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
    }
    ticking = false;
  }
  function wireScroll() {
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
  }

  /* ---------- reveal on scroll ---------- */
  var io = null;
  function onRevealed(el) {
    el.classList.add("in-view");
    var counters = el.querySelectorAll("[data-count]");
    for (var i = 0; i < counters.length; i++) countUp(counters[i]);
  }

  function revealInView() {
    var items = document.querySelectorAll(".page.is-active [data-reveal]:not(.in-view)");
    var hasIO = "IntersectionObserver" in window;
    var vh = window.innerHeight || document.documentElement.clientHeight;

    if (hasIO && !io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            onRevealed(entry.target);
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    }

    for (var i = 0; i < items.length; i++) {
      var el = items[i];
      var r = el.getBoundingClientRect();
      // Anything already on (or above) screen shows immediately — never wait on
      // async IO for above-the-fold content. The rest animates in on scroll.
      if (!hasIO || (r.top < vh * 0.94 && r.bottom > 0)) {
        onRevealed(el);
      } else {
        io.observe(el);
      }
    }
  }

  /* ---------- count-up numbers ---------- */
  // The final value is already in the markup, so no-JS and reduced-motion
  // visitors see it as-is; we only animate from zero when motion is allowed.
  function countUp(el) {
    if (el.getAttribute("data-counted")) return;
    el.setAttribute("data-counted", "1");
    if (reduceMotion) return;
    var target = parseFloat(el.getAttribute("data-count"));
    var suffix = el.getAttribute("data-suffix") || "";
    if (isNaN(target)) return;
    var dur = 1600;
    var start = null;
    function frame(ts) {
      if (start === null) start = ts;
      var t = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - t, 4);
      el.textContent = Math.round(target * eased).toLocaleString("en-US") + suffix;
      if (t < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  /* ---------- hero tilt ---------- */
  function wireTilt() {
    var el = document.getElementById("heroTilt");
    if (!el || !finePointer || reduceMotion) return;
    var hero = el.closest(".hero") || el;
    hero.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--ry", (x * 7).toFixed(2) + "deg");
      el.style.setProperty("--rx", (-y * 5).toFixed(2) + "deg");
    });
    hero.addEventListener("pointerleave", function () {
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--rx", "0deg");
    });
  }

  /* ---------- instructor console demo ---------- */
  // Cycles which student seat is "live", mirroring how ChungaBox hands
  // control around the room. Decorative only (aria-hidden in markup).
  function wireConsole() {
    var list = document.querySelectorAll("#console .console-list li");
    if (!list.length || reduceMotion) return;
    var idx = 0;
    window.setInterval(function () {
      if (document.hidden) return;
      list[idx].classList.remove("is-live");
      idx = (idx + 1) % list.length;
      list[idx].classList.add("is-live");
    }, 2200);
  }

  /* ---------- member form ---------- */
  function setStatus(msg, isError) {
    var el = document.getElementById("formStatus");
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle("is-error", !!isError);
  }

  function wireForm() {
    var form = document.getElementById("memberForm");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var fd = new FormData(form);
      var lead = {
        name: (fd.get("name") || "").toString().trim(),
        email: (fd.get("email") || "").toString().trim(),
        org: (fd.get("org") || "").toString().trim(),
        type: (fd.get("type") || "").toString().trim(),
        location: (fd.get("location") || "").toString().trim(),
        message: (fd.get("message") || "").toString().trim(),
        ts: new Date().toISOString()
      };
      if (!lead.name || !lead.email || !lead.org || !lead.type) {
        setStatus("Please fill in your name, email, organisation and organisation type.", true);
        return;
      }
      leads.push(lead);
      form.reset();
      setStatus("Thanks, " + (lead.name.split(" ")[0] || "there") + " — we'll be in touch. (Saved locally for this visit only.)", false);
      renderLeads();
    });
  }

  /* ---------- team login / submissions ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmtDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? iso : d.toLocaleString();
  }

  function renderLeads() {
    var wrap = document.getElementById("leadsTableWrap");
    if (!wrap) return;
    if (!leads.length) {
      wrap.innerHTML = '<p class="leads-empty">No submissions yet this visit.</p>';
      return;
    }
    var rows = leads.map(function (l) {
      return "<tr><td>" + esc(l.name) + "</td><td>" + esc(l.email) + "</td><td>" + esc(l.org) +
        "</td><td>" + esc(l.type) + "</td><td>" + esc(l.location) + "</td><td>" + esc(l.message) +
        "</td><td>" + esc(fmtDate(l.ts)) + "</td></tr>";
    }).join("");
    wrap.innerHTML =
      '<table class="leads-table"><thead><tr>' +
      "<th>Name</th><th>Email</th><th>Organisation</th><th>Type</th><th>Location</th><th>Message</th><th>Submitted</th>" +
      "</tr></thead><tbody>" + rows + "</tbody></table>";
  }

  function wireAdmin() {
    var toggle = document.getElementById("adminToggle");
    var panel = document.getElementById("leadsAdmin");
    if (!toggle || !panel) return;
    toggle.addEventListener("click", function () {
      if (!panel.hidden) { panel.hidden = true; return; }
      var code = window.prompt("Team passcode:");
      if (code === ADMIN_PASSCODE) {
        renderLeads();
        panel.hidden = false;
      } else if (code !== null) {
        window.alert("That's not the passcode.");
      }
    });
  }

  /* ---------- misc ---------- */
  function setYear() {
    var el = document.getElementById("year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  function boot() {
    setYear();
    wireTheme();
    wireNav();
    wireScroll();
    wireForm();
    wireAdmin();
    wireTilt();
    wireConsole();
    applyRoute();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
