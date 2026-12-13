// janbaars.com · small enhancements, the page works without them

(function () {
  // Menu (small screens)
  var btn = document.querySelector(".menu-btn");
  var menu = document.getElementById("menu");
  var header = document.querySelector(".site-header");
  if (btn && menu) {
    var setOpen = function (open) {
      btn.setAttribute("aria-expanded", String(open));
      menu.classList.toggle("is-open", open);
      header.classList.toggle("menu-open", open);
      document.body.style.overflow = open ? "hidden" : "";
    };
    btn.addEventListener("click", function () {
      setOpen(btn.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) {
        setOpen(false);
        btn.focus();
      }
    });
  }

  // Only animate the photo panels that are on screen (saves battery)
  var panels = document.querySelectorAll(".panel");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
      });
    }, { rootMargin: "100px 0px" });
    panels.forEach(function (p) { io.observe(p); });
  } else {
    panels.forEach(function (p) { p.classList.add("is-visible"); });
  }
  // footage frames (Yes-Girl, A plastic state of mind): 16:10 reel, pixel reveal, info layer on click
  Array.prototype.forEach.call(document.querySelectorAll("[data-ygf]"), function (ygf) {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var panel = ygf.closest(".panel");
    var frame = ygf.querySelector(".ygf-frame");
    var vid = ygf.querySelector(".ygf-v");
    var cv = ygf.querySelector(".ygf-px");
    var ctx = cv.getContext("2d");
    var tc = ygf.querySelector(".ygf-tc");
    var info = ygf.querySelector(".ygf-info");
    var openers = ygf.querySelectorAll('[aria-controls="' + info.id + '"]');
    var inView = false, revealed = false, raf = 0;

    var pix = function (block) {
      cv.width = Math.max(1, Math.ceil(frame.clientWidth / block));
      cv.height = Math.max(1, Math.ceil(frame.clientHeight / block));
      ctx.imageSmoothingEnabled = block < 2;
      try { ctx.drawImage(vid, 0, 0, cv.width, cv.height); } catch (e) {}
    };
    var tween = function (ms, from, to) {
      return new Promise(function (done) {
        var t0 = performance.now();
        var step = function (t) {
          var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
          pix(from + (to - from) * e);
          if (k < 1) requestAnimationFrame(step); else done();
        };
        requestAnimationFrame(step);
      });
    };
    var ready = function () {
      return new Promise(function (done) {
        if (vid.readyState >= 2) return done();
        var fin = function () { vid.removeEventListener("loadeddata", fin); done(); };
        vid.addEventListener("loadeddata", fin);
        setTimeout(fin, 3000);
      });
    };
    var pad = function (n) { return String(n).padStart(2, "0"); };
    var tick = function () {
      var t = vid.currentTime || 0;
      tc.textContent = pad(Math.floor(t / 60)) + ":" + pad(Math.floor(t % 60)) + ":" + pad(Math.floor((t % 1) * 25));
      raf = requestAnimationFrame(tick);
    };
    var play = function () {
      if (reduce) return;
      if (!vid.src) vid.src = vid.dataset.src;
      var p = vid.play(); if (p && p.catch) p.catch(function () {});
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
      if (!revealed) {
        revealed = true;
        cv.classList.add("is-on"); pix(40);
        ready().then(function () { return tween(900, 40, 1); }).then(function () { cv.classList.remove("is-on"); });
      }
    };
    var pause = function () { vid.pause(); cancelAnimationFrame(raf); };
    var sync = function () { (inView && !document.hidden) ? play() : pause(); };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; sync(); }, { threshold: 0.3 }).observe(frame);
    }
    document.addEventListener("visibilitychange", sync);

    // info layer + tabs
    var tabs = Array.prototype.slice.call(ygf.querySelectorAll(".ygf-tab"));
    var ind = ygf.querySelector(".ygf-ind");
    var moveInd = function (t) { ind.style.setProperty("--ind-x", t.offsetLeft + "px"); ind.style.setProperty("--ind-w", t.offsetWidth + "px"); };
    var select = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab, v = document.getElementById(t.getAttribute("aria-controls"));
        t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
        v.classList.toggle("is-on", on);
        if (on) v.removeAttribute("inert"); else v.setAttribute("inert", "");
      });
      moveInd(tab);
      if (focus) tab.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var n = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (n) { e.preventDefault(); select(tabs[(i + n + tabs.length) % tabs.length], true); }
      });
    });
    var isOpen = false;
    var setOpen = function (open, from) {
      isOpen = open;
      panel.classList.toggle("is-open", open);
      openers.forEach(function (b) { b.setAttribute("aria-expanded", String(open)); });
      if (open) {
        info.removeAttribute("inert");
        requestAnimationFrame(function () { moveInd(ygf.querySelector('.ygf-tab[aria-selected="true"]')); });
        setTimeout(function () { ygf.querySelector('.ygf-tab[aria-selected="true"]').focus({ preventScroll: true }); }, 50);
      } else {
        info.setAttribute("inert", "");
        if (from) from.focus({ preventScroll: true });
      }
    };
    openers.forEach(function (b) { b.addEventListener("click", function () { setOpen(!isOpen, b); }); });
    ygf.querySelector(".ygf-x").addEventListener("click", function () { setOpen(false, ygf.querySelector(".ygf-hit")); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && isOpen) setOpen(false, ygf.querySelector(".ygf-hit")); });
    window.addEventListener("resize", function () { if (isOpen) moveInd(ygf.querySelector('.ygf-tab[aria-selected="true"]')); });

    if (!reduce) {
      // scroll: frame opens from a line, photo moves slower than the page
      var ticking = false;
      var onFrame = function () {
        ticking = false;
        var r = panel.getBoundingClientRect(), vh = window.innerHeight;
        if (r.bottom < -100 || r.top > vh + 100) return;
        var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        var o = Math.min(1, Math.max(0, (p - 0.1) / 0.3));
        o = 1 - Math.pow(1 - o, 3);
        frame.style.setProperty("--ci", ((1 - o) * 50).toFixed(2) + "%");
        ygf.style.setProperty("--yg-y", ((0.5 - p) * (window.innerWidth <= 860 ? 50 : 110)).toFixed(1) + "px");
        panel.style.setProperty("--par", ((p - 0.5) * 90).toFixed(1) + "px");
      };
      var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(onFrame); } };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      onFrame();

      if (fine) {
        frame.addEventListener("pointerenter", function () { panel.classList.add("is-hover"); });
        frame.addEventListener("pointerleave", function () { panel.classList.remove("is-hover"); });
        frame.addEventListener("pointermove", function (e) {
          var b = frame.getBoundingClientRect();
          frame.style.setProperty("--gx", (e.clientX - b.left) + "px");
          frame.style.setProperty("--gy", (e.clientY - b.top) + "px");
        });
      }
    }
  });
})();

/* Spotify slot: custom frame around the real dark embed. The embed loads as soon as
   the slot is near the viewport, so the first click on its own play button starts the music. */
(function () {
  document.querySelectorAll(".ygf-spot[data-playlist]").forEach(function (box) {
    var m = (box.getAttribute("data-playlist") || "").match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(playlist|album|track|artist)\/([A-Za-z0-9]+)/);
    if (!m) return;
    var title = box.getAttribute("data-title") || "Playlist";
    var kind = m[1] === "playlist" ? "Playlist" : m[1].charAt(0).toUpperCase() + m[1].slice(1);
    var panel = box.closest(".panel");
    var link = "https://open.spotify.com/" + m[1] + "/" + m[2];
    box.innerHTML = "";
    var ph = document.createElement("div");
    ph.className = "ygf-spot-poster mono";
    ph.innerHTML = '<span class="ygf-spot-play" aria-hidden="true"></span><span class="ygf-spot-txt"><small></small><b></b></span>';
    ph.querySelector("small").textContent = kind + " \u00B7 Spotify";
    ph.querySelector("b").textContent = title;
    var a = document.createElement("a");
    a.className = "ygf-spot-open mono"; a.target = "_blank"; a.rel = "noopener";
    a.href = link; a.textContent = "Open in Spotify \u2197";
    var note = document.createElement("span");
    note.className = "ygf-spot-note mono"; note.hidden = true;
    note.textContent = "Speler laadt hier niet \u00B7 open in Spotify";
    box.appendChild(ph); box.appendChild(a); box.appendChild(note);

    var started = false;
    var start = function () {
      if (started) return; started = true;
      var heard = false, f = document.createElement("iframe");
      var onMsg = function (ev) {
        if (ev.source !== f.contentWindow) return;
        heard = true;
        box.classList.add("is-live");
        var d = ev.data;
        if (typeof d === "string") { try { d = JSON.parse(d); } catch (e) { d = null; } }
        if (d && d.type === "playback_update" && d.payload && panel) {
          panel.classList.toggle("is-music", d.payload.isPaused === false);
        }
      };
      window.addEventListener("message", onMsg);
      f.src = "https://open.spotify.com/embed/" + m[1] + "/" + m[2] + "?utm_source=generator&theme=0";
      f.height = "152"; f.title = title + " on Spotify";
      f.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      box.appendChild(f);
      setTimeout(function () {
        if (heard) return;
        window.removeEventListener("message", onMsg);
        f.remove(); box.classList.remove("is-live");
        if (panel) panel.classList.remove("is-music");
        note.hidden = false;
      }, 9000);
    };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); }
      }, { rootMargin: "400px" });
      io.observe(box);
    } else { start(); }
  });
})();
