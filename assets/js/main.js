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
    // alternative start effects: data-reveal="crt" (tube switching on) / "glitch" (torn signal)
    var fit = function () {
      var r = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.max(1, Math.round(frame.clientWidth * r));
      cv.height = Math.max(1, Math.round(frame.clientHeight * r));
      ctx.imageSmoothingEnabled = true;
    };
    var black = function () { ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, cv.width, cv.height); };
    var cover = function (dx, dy, dw, dh) {
      var vw = vid.videoWidth, vh = vid.videoHeight; if (!vw || !vh) return;
      var a = cv.width / cv.height, sw = vw, sh = vw / a;
      if (sh > vh) { sh = vh; sw = vh * a; }
      try { ctx.drawImage(vid, (vw - sw) / 2, (vh - sh) / 2, sw, sh, dx, dy, dw, dh); } catch (e) {}
    };
    var run = function (ms, draw) {
      return new Promise(function (done) {
        var t0 = performance.now();
        var step = function (t) {
          var k = Math.min(1, (t - t0) / ms);
          draw(k, t - t0);
          if (k < 1) requestAnimationFrame(step); else done();
        };
        requestAnimationFrame(step);
      });
    };
    var crt = function (k) {
      var W = cv.width, H = cv.height;
      black();
      if (k < 0.2) {
        var a = 1 - Math.pow(1 - k / 0.2, 3), w = W * a, h = Math.max(2, H * 0.006);
        ctx.fillStyle = "#fff"; ctx.fillRect((W - w) / 2, (H - h) / 2, w, h);
        ctx.globalAlpha = 0.25; ctx.fillRect((W - w) / 2, (H - h * 6) / 2, w, h * 6); ctx.globalAlpha = 1;
        return;
      }
      var b = (k - 0.2) / 0.8, e = 1 - Math.pow(1 - b, 4), bh = Math.max(2, H * e), y = (H - bh) / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(0, y, W, bh); ctx.clip();
      cover(0, y, W, bh);
      ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.pow(1 - b, 2) * 0.95;
      ctx.fillStyle = "#fff"; ctx.fillRect(0, y, W, bh);
      ctx.restore();
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 0.4 * (1 - b); ctx.fillStyle = "#000";
      for (var i = 0; i < H; i += 4) ctx.fillRect(0, i, W, 2);
      ctx.globalAlpha = 1;
    };
    var rnd = function (seed) { return function () { seed = (seed + 0x6d2b79f5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    var glitch = function (k, ms) {
      var W = cv.width, H = cv.height, amt = Math.pow(1 - k, 1.6), R = rnd(Math.floor(ms / 70) + 7);
      black();
      ctx.globalAlpha = Math.min(1, 0.25 + k * 2.5); cover(0, 0, W, H); ctx.globalAlpha = 1;
      var n = 4 + Math.round(10 * amt);
      for (var i = 0; i < n; i++) {
        var y = R() * H, h = 2 + R() * H * 0.14 * (0.4 + amt), o = (R() - 0.5) * W * 0.35 * amt;
        try { ctx.drawImage(cv, 0, y, W, h, o, y, W, h); } catch (e) {}
        if (R() < 0.5 * amt) {
          ctx.globalCompositeOperation = "screen"; ctx.globalAlpha = 0.55 * amt;
          ctx.fillStyle = R() < 0.5 ? "#36e0c2" : "#9a6bff";
          ctx.fillRect(o < 0 ? W + o : 0, y, Math.abs(o) + W * 0.08 * R(), h);
          ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
        }
      }
      if (R() < 0.35 * amt) {
        var by = R() * H;
        ctx.globalCompositeOperation = "difference"; ctx.fillStyle = "#fff";
        ctx.fillRect(0, by, W, 3 + R() * H * 0.05);
        ctx.globalCompositeOperation = "source-over";
      }
      if (k < 0.12) { ctx.globalAlpha = 1 - k / 0.12; black(); ctx.globalAlpha = 1; for (var j = 0; j < 3; j++) { var yy = R() * H; ctx.globalAlpha = 0.8; cover(0, yy, W, 2 + R() * 18); } ctx.globalAlpha = 1; }
    };
    var ready = function () {
      return new Promise(function (done) {
        var st = parseFloat(vid.dataset.start) > 0, ev = st ? "seeked" : "loadeddata";
        if (vid.readyState >= 2 && (!st || (vid.currentTime > 0 && !vid.seeking))) return done();
        var fin = function () { vid.removeEventListener(ev, fin); done(); };
        vid.addEventListener(ev, fin);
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
      if (!vid.src) {
        vid.src = vid.dataset.src;
        var st = parseFloat(vid.dataset.start);
        if (st > 0) {
          var seek = function () { try { vid.currentTime = st; } catch (e) {} };
          if (vid.readyState >= 1) seek(); else vid.addEventListener("loadedmetadata", seek, { once: true });
        }
      }
      var p = vid.play(); if (p && p.catch) p.catch(function () {});
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
      if (!revealed) {
        revealed = true;
        var mode = ygf.dataset.reveal;
        var off = function () { cv.classList.remove("is-on"); ctx.setTransform(1, 0, 0, 1, 0, 0); };
        if (mode === "crt" || mode === "glitch") {
          fit(); black(); cv.classList.add("is-on");
          ready().then(function () { return run(mode === "crt" ? 1100 : 1150, mode === "crt" ? crt : glitch); }).then(off);
        } else {
          cv.classList.add("is-on"); pix(40);
          ready().then(function () { return tween(900, 40, 1); }).then(off);
        }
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
    document.addEventListener("langchange", function () { var t = ygf.querySelector('.ygf-tab[aria-selected="true"]'); if (t) moveInd(t); });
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
    note.textContent = "Player can\u2019t load here \u00B7 open in Spotify"; note.setAttribute("data-nl", "Speler laadt hier niet \u00B7 open in Spotify");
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

/* Education: shared-element expansion. The photo stays continuous while the window
   grows from the tile to full screen, the title flies to its new spot, the surroundings
   go dark, an old-TV scanline flash passes over, then the project tiles rise in. */
(function () {
  var tile = document.getElementById("education"), modal = document.getElementById("edu-modal");
  if (!tile || !modal || !modal.animate) return;
  var media = tile.querySelector(".tile-media"), pill = tile.querySelector(".pill");
  var tLabel = tile.querySelector(".tile-wide-text .mono"), tTitle = tile.querySelector(".tile-wide-title");
  var win = modal.querySelector(".edu-win"), dim = modal.querySelector(".edu-dim"), bg = modal.querySelector(".edu-bg");
  var shade = modal.querySelector(".edu-shade"), scan = modal.querySelector(".edu-scan"), scroller = modal.querySelector(".edu-scroll");
  var mLabel = modal.querySelector(".edu-head .mono"), mTitle = modal.querySelector("#edu-title");
  var items = [].slice.call(modal.querySelectorAll(".edu-tiles .tile")), closeBtn = modal.querySelector(".edu-close");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var EASE = "cubic-bezier(.76,0,.24,1)", OUT = "cubic-bezier(.2,.8,.2,1)", D = 950;
  var anims = [], state = "closed";

  function cover(w, h, py) {
    var iw = bg.naturalWidth || 1200, ih = bg.naturalHeight || 711, s = Math.max(w / iw, h / ih);
    return { x: (w - iw * s) / 2, y: (h - ih * s) * py, w: iw * s, h: ih * s };
  }
  function lock() {
    var sw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight = sw > 0 ? sw + "px" : "";
    document.body.classList.add("edu-open");
  }
  function unlock() { document.body.classList.remove("edu-open"); document.body.style.paddingRight = ""; }
  function placeBg() {
    var b = cover(win.clientWidth, win.clientHeight, 0.35);
    bg.style.left = b.x + "px"; bg.style.top = b.y + "px"; bg.style.width = b.w + "px"; bg.style.height = b.h + "px";
    return b;
  }
  function geom() {
    var r = media.getBoundingClientRect(), W = win.clientWidth, H = win.clientHeight;
    var full = placeBg(), t = cover(r.width, r.height, 0.35);
    var rad = parseFloat(getComputedStyle(media).borderTopLeftRadius) || 16;
    return {
      clip: "inset(" + r.top + "px " + (W - r.right) + "px " + (H - r.bottom) + "px " + r.left + "px round " + rad + "px)",
      bg: "translate(" + (r.left + t.x - full.x) + "px," + (r.top + t.y - full.y) + "px) scale(" + (t.w / full.w) + ")"
    };
  }
  function flip(from, to) {
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    return "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + (a.width / b.width) + ")";
  }
  function clear() { anims.forEach(function (a) { a.cancel(); }); anims = []; }
  function play(el, frames, opts) { var a = el.animate(frames, opts); anims.push(a); return a; }

  function open() {
    if (state === "open" || state === "opening") return;
    clear(); state = "opening";
    lock(); modal.hidden = false; scroller.scrollTop = 0;
    if (reduce.matches) {
      play(modal, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: "backwards" }).onfinish = function () { state = "open"; };
      closeBtn.focus({ preventScroll: true }); return;
    }
    var g = geom(), ft = flip(tTitle, mTitle), fl = flip(tLabel, mLabel);
    var o = { duration: D, easing: EASE, fill: "backwards" };
    var main = play(win, [{ clipPath: g.clip }, { clipPath: "inset(0px 0px 0px 0px round 22px)" }], o);
    play(bg, [{ transform: g.bg }, { transform: "translate(0px,0px) scale(1)" }], o);
    play(mTitle, [{ transform: ft }, { transform: "none" }], o);
    play(mLabel, [{ transform: fl }, { transform: "none" }], o);
    play(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: D * 0.7, easing: "ease-out", fill: "backwards" });
    play(shade, [{ opacity: 0 }, { opacity: 0 }, { opacity: 1 }], { duration: D, easing: "ease-in-out", fill: "backwards" });
    play(scan, [{ opacity: 0, transform: "translateY(0)" }, { opacity: 0.9, transform: "translateY(-6px)", offset: 0.4 }, { opacity: 0.18, transform: "translateY(0)" }], { duration: D, easing: "linear", fill: "backwards" });
    items.forEach(function (it, i) {
      play(it, [{ opacity: 0, transform: "translateY(48px)", filter: "blur(10px)" }, { opacity: 1, transform: "none", filter: "blur(0px)" }],
        { duration: 700, delay: D * 0.55 + i * 70, easing: OUT, fill: "backwards" });
    });
    play(closeBtn, [{ opacity: 0, transform: "scale(.5) rotate(-90deg)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: D * 0.6, easing: OUT, fill: "backwards" });
    main.onfinish = function () { if (state === "opening") { state = "open"; anims = []; } };
    setTimeout(function () { closeBtn.focus({ preventScroll: true }); }, D * 0.6);
  }

  function done() { modal.hidden = true; clear(); unlock(); state = "closed"; tile.focus({ preventScroll: true }); }

  function close() {
    if (state === "closed" || state === "closing") return;
    if (state === "opening" && anims.length) {               // interrupted: rewind from where it is
      state = "closing"; anims.forEach(function (a) { a.reverse(); });
      anims[0].onfinish = done; return;
    }
    clear(); state = "closing";
    if (reduce.matches) { play(modal, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).onfinish = done; return; }
    scroller.scrollTop = 0;
    var g = geom(), ft = flip(tTitle, mTitle), fl = flip(tLabel, mLabel), DC = D * 0.8;
    var o = { duration: DC, delay: 120, easing: EASE, fill: "forwards" };
    items.forEach(function (it) { play(it, [{ opacity: 1 }, { opacity: 0, transform: "translateY(24px)" }], { duration: 180, easing: "ease-in", fill: "forwards" }); });
    play(closeBtn, [{ opacity: 1 }, { opacity: 0, transform: "scale(.5)" }], { duration: 160, fill: "forwards" });
    var main = play(win, [{ clipPath: "inset(0px 0px 0px 0px round 22px)" }, { clipPath: g.clip }], o);
    play(bg, [{ transform: "translate(0px,0px) scale(1)" }, { transform: g.bg }], o);
    play(mTitle, [{ transform: "none" }, { transform: ft }], o);
    play(mLabel, [{ transform: "none" }, { transform: fl }], o);
    play(shade, [{ opacity: 1 }, { opacity: 0 }], o);
    play(dim, [{ opacity: 1 }, { opacity: 0 }], { duration: DC, delay: 120 + DC * 0.3, easing: "ease-in", fill: "forwards" });
    play(scan, [{ opacity: 0.18 }, { opacity: 0.7, offset: 0.5 }, { opacity: 0 }], o);
    main.onfinish = done;
  }

  tile.addEventListener("click", open);
  closeBtn.addEventListener("click", close);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !document.body.classList.contains("eok-open")) close(); });
  window.addEventListener("resize", function () { if (state === "open") placeBg(); });
  if (!bg.complete) bg.addEventListener("load", function () { if (state === "open") placeBg(); });
})();

/* Ervaren of kunnen: the screenshot tile grows into a yellow explainer. The Education
   window sinks back, the title rises word by word, three cards are dealt in. */
[].slice.call(document.querySelectorAll("[data-explainer]")).forEach(function (trigger) {
  var modal = document.getElementById(trigger.getAttribute("data-explainer"));
  if (!modal || !modal.animate) return;
  var media = trigger.querySelector(".tile-media"), tImg = media.querySelector("img");
  var win = modal.querySelector(".eok-win"), shot = modal.querySelector(".eok-shot"), hasShot = !!(shot && tImg), scroller = modal.querySelector(".eok-scroll");
  var edu = trigger.closest(".edu-modal"), scrim = modal.querySelector(".eok-scrim");
  var target = modal.querySelector(".eok-target img"), by = modal.querySelector(".dt-by");
  var words = [].slice.call(modal.querySelectorAll(".eok-title .w > span"));
  var kicker = modal.querySelector(".eok-kicker"), lead = modal.querySelector(".eok-lead");
  var rise = modal.classList.contains("eok-modal--nolai") || modal.hasAttribute("data-rise"), photo = modal.querySelector(".eok-photo");
  var cards = [].slice.call(modal.querySelectorAll(".eok-card, .eok-rise")), foot = modal.querySelector(".eok-foot"), back = modal.querySelector(".eok-back");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var EASE = "cubic-bezier(.76,0,.24,1)", OUT = "cubic-bezier(.2,.8,.2,1)", DEAL = "cubic-bezier(.22,1.25,.36,1)", D = 900;
  var anims = [], state = "closed";

  function cover(w, h, py) {
    var iw = shot.naturalWidth || 900, ih = shot.naturalHeight || 675, s = Math.max(w / iw, h / ih);
    return { x: (w - iw * s) / 2, y: (h - ih * s) * py, w: iw * s, h: ih * s };
  }
  function geom() {
    var r = media.getBoundingClientRect(), ir = tImg ? tImg.getBoundingClientRect() : r, wr = win.getBoundingClientRect(), W = win.clientWidth, H = win.clientHeight;
    var full = hasShot ? cover(W, H, 0) : { x: 0, y: 0, w: W, h: H }, t = hasShot ? cover(ir.width, ir.height, 0.5) : full;
    if (hasShot && target) { var tr = target.getBoundingClientRect(); full = { x: tr.left - wr.left, y: tr.top - wr.top, w: tr.width, h: tr.height }; }
    if (!hasShot) return { clip: "inset(" + (r.top - wr.top) + "px " + (wr.right - r.right) + "px " + (wr.bottom - r.bottom) + "px " + (r.left - wr.left) + "px round 16px)", shot: "none" };
    shot.style.left = full.x + "px"; shot.style.top = full.y + "px"; shot.style.width = full.w + "px"; shot.style.height = full.h + "px";
    return {
      clip: "inset(" + (r.top - wr.top) + "px " + (wr.right - r.right) + "px " + (wr.bottom - r.bottom) + "px " + (r.left - wr.left) + "px round 16px)",
      shot: "translate(" + (ir.left - wr.left + t.x - full.x) + "px," + (ir.top - wr.top + t.y - full.y) + "px) scale(" + (t.w / full.w) + ")"
    };
  }
  function clear() { anims.forEach(function (a) { a.cancel(); }); anims = []; }
  function play(el, frames, opts) { var a = el.animate(frames, opts); anims.push(a); return a; }
  function up(el, delay) { play(el, [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: delay, easing: OUT, fill: "backwards" }); }

  function open() {
    if (state === "open" || state === "opening") return;
    clear(); state = "opening";
    modal.hidden = false; scroller.scrollTop = 0; document.body.classList.add("eok-open");
    if (reduce.matches) {
      play(modal, [{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: "backwards" }).onfinish = function () { state = "open"; };
      back.focus({ preventScroll: true }); return;
    }
    var g = geom();
    if (edu && !edu.hidden) edu.classList.add("is-behind");
    if (scrim) play(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: D * 0.6, easing: "ease-out", fill: "backwards" });
    var main = play(win, [{ clipPath: g.clip }, { clipPath: "inset(0px 0px 0px 0px round 22px)" }], { duration: D, easing: EASE, fill: "backwards" });
    if (hasShot && target) {
      play(shot, [{ transform: g.shot, opacity: 1 }, { transform: "translate(0px,0px) scale(1)", opacity: 1 }], { duration: D, easing: EASE, fill: "backwards" });
      play(target, [{ opacity: 0 }, { opacity: 0 }], { duration: D, fill: "backwards" });
    } else if (hasShot) play(shot, [{ transform: g.shot, opacity: 1 }, { opacity: 1, offset: 0.3 }, { transform: "translate(0px,0px) scale(1)", opacity: 0 }], { duration: D, easing: EASE, fill: "backwards" });
    up(kicker, D * 0.45);
    if (by) up(by, D * 0.66);
    words.forEach(function (w, i) {
      play(w, [{ transform: "translateY(110%) rotate(6deg)" }, { transform: "none" }], { duration: 800, delay: D * 0.42 + i * 90, easing: OUT, fill: "backwards" });
    });
    up(lead, D * 0.7);
    if (photo) play(photo, [{ opacity: 0, transform: "translateY(40px)" }, { opacity: 1, transform: "none" }], { duration: 800, delay: D * 0.5, easing: OUT, fill: "backwards" });
    cards.forEach(function (c, i) {
      if (rise) { play(c, [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { duration: 650, delay: D * 0.6 + i * 60, easing: OUT, fill: "backwards" }); return; }
      play(c, [{ opacity: 0, transform: "translate(" + (18 + i * 6) + "vw, 70vh) rotate(" + (22 - i * 8) + "deg)" }, { opacity: 1, offset: 0.25 }, { opacity: 1, transform: "none" }],
        { duration: 900, delay: D * 0.62 + i * 120, easing: DEAL, fill: "backwards" });
    });
    up(foot, rise ? D * 0.6 + cards.length * 60 + 150 : D * 0.62 + 3 * 120 + 250);
    play(back, [{ opacity: 0, transform: "translateX(-12px)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: D * 0.6, easing: OUT, fill: "backwards" });
    main.onfinish = function () { if (state === "opening") { state = "open"; anims = []; } };
    setTimeout(function () { back.focus({ preventScroll: true }); }, D * 0.6);
  }

  function done() {
    [].slice.call(modal.querySelectorAll(".ygf-spot iframe")).forEach(function (f) { var src = f.src; f.src = "about:blank"; f.src = src; });
    [].slice.call(modal.querySelectorAll("[data-yt-facade]")).forEach(function (f) { if (f.ytReset) f.ytReset(); });
    modal.hidden = true; clear(); document.body.classList.remove("eok-open"); state = "closed"; trigger.focus({ preventScroll: true });
  }

  function close() {
    if (state === "closed" || state === "closing") return;
    if (edu) edu.classList.remove("is-behind");
    if (state === "opening" && anims.length) {
      state = "closing"; anims.forEach(function (a) { a.reverse(); }); anims[0].onfinish = done; return;
    }
    clear(); state = "closing";
    if (reduce.matches) { play(modal, [{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).onfinish = done; return; }
    var g = geom(), DC = D * 0.8, delay = 200;
    if (scrim) play(scrim, [{ opacity: 1 }, { opacity: 0 }], { duration: DC, delay: delay, easing: "ease-in", fill: "forwards" });
    [foot, lead, kicker, back, photo, by].filter(Boolean).forEach(function (el) { play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }); });
    cards.slice().reverse().forEach(function (c, i) {
      play(c, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: rise ? "translateY(30px)" : "translateY(60px) rotate(" + (8 - i * 6) + "deg)" }], { duration: 260, delay: i * 40, easing: "ease-in", fill: "forwards" });
    });
    words.forEach(function (w) { play(w, [{ transform: "none" }, { transform: "translateY(110%)" }], { duration: 260, easing: "ease-in", fill: "forwards" }); });
    var main = play(win, [{ clipPath: "inset(0px 0px 0px 0px round 22px)" }, { clipPath: g.clip }], { duration: DC, delay: delay, easing: EASE, fill: "forwards" });
    if (hasShot && target) {
      play(shot, [{ transform: "translate(0px,0px) scale(1)", opacity: 1 }, { transform: g.shot, opacity: 1 }], { duration: DC, delay: delay, easing: EASE, fill: "both" });
      play(target, [{ opacity: 0 }, { opacity: 0 }], { duration: DC + delay, fill: "forwards" });
    } else if (hasShot) play(shot, [{ transform: "translate(0px,0px) scale(1)", opacity: 0 }, { opacity: 1, offset: 0.6 }, { transform: g.shot, opacity: 1 }], { duration: DC, delay: delay, easing: EASE, fill: "both" });
    main.onfinish = done;
  }

  trigger.addEventListener("click", open);
  back.addEventListener("click", close);
  modal.addEventListener("click", function (e) { if (e.target === modal || e.target === scrim) close(); });
  /* credits rows rise into view one by one as the page scrolls, like an end-credits roll */
  var rows = [].slice.call(modal.querySelectorAll(".dt-row"));
  if (rows.length) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
      }, { root: scroller, threshold: 0.15 });
      rows.forEach(function (r) { io.observe(r); });
    } else rows.forEach(function (r) { r.classList.add("is-in"); });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && state !== "closed") close(); });
  window.addEventListener("resize", function () { if (state === "open") geom(); });
});

/* Language: English is the base text in the HTML, Dutch sits in data-nl / data-nl-<attr>.
   Choice order: ?lang=nl|en, then the visitor's saved choice, then the browser language. */
(function () {
  var KEY = "jb-lang", root = document.documentElement, ATTRS = ["aria-label", "alt", "content"];
  function pick() {
    var q = (location.search.match(/[?&]lang=(nl|en)/) || [])[1];
    if (q) return q;
    try { var s = localStorage.getItem(KEY); if (s === "nl" || s === "en") return s; } catch (e) {}
    return /^nl\b/i.test(navigator.language || "") ? "nl" : "en";
  }
  function apply(lang) {
    document.querySelectorAll("[data-nl]").forEach(function (el) {
      if (!el.hasAttribute("data-en")) el.setAttribute("data-en", el.innerHTML);
      var v = el.getAttribute("data-" + lang);
      if (el.innerHTML !== v) el.innerHTML = v;
    });
    ATTRS.forEach(function (a) {
      document.querySelectorAll("[data-nl-" + a + "]").forEach(function (el) {
        if (!el.hasAttribute("data-en-" + a)) el.setAttribute("data-en-" + a, el.getAttribute(a) || "");
        el.setAttribute(a, el.getAttribute("data-" + lang + "-" + a));
      });
    });
    root.lang = lang;
    document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
    document.querySelectorAll("[data-set-lang]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-set-lang") === lang ? "true" : "false");
    });
  }
  apply(pick());
  root.classList.remove("i18n-wait");
  document.querySelectorAll("[data-set-lang]").forEach(function (b) {
    b.addEventListener("click", function () {
      var lang = b.getAttribute("data-set-lang");
      /* clicking the language that is already on flips back to the other one */
      if (b.getAttribute("aria-pressed") === "true") lang = lang === "nl" ? "en" : "nl";
      try { localStorage.setItem(KEY, lang); } catch (e) {}
      apply(lang);
    });
  });
})();

// under construction toast for tiles that aren't finished yet
(function () {
  var toast = document.getElementById("soon-toast");
  if (!toast) return;
  var timer = 0;
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-soon]");
    if (!t) return;
    e.preventDefault();
    t.classList.remove("is-nudge"); void t.offsetWidth; t.classList.add("is-nudge");
    toast.hidden = false;
    requestAnimationFrame(function () { toast.classList.add("is-on"); });
    clearTimeout(timer);
    timer = setTimeout(function () {
      toast.classList.remove("is-on");
      setTimeout(function () { if (!toast.classList.contains("is-on")) toast.hidden = true; }, 450);
    }, 2600);
  });
})();

// YouTube background loop + watch-with-sound (Breakthrough)
Array.prototype.forEach.call(document.querySelectorAll(".yt-bg[data-yt]"), function (bg) {
  var panel = bg.closest(".panel"), id = bg.dataset.yt, start = parseInt(bg.dataset.start || "0", 10);
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var watchBtn = panel.querySelector(".yt-watch"), closeBtn = panel.querySelector(".yt-close");
  var frame = null, mode = "", inView = false, timer = 0;
  var base = "https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1&rel=0&iv_load_policy=3&modestbranding=1&enablejsapi=1" + (/^https?:/.test(location.origin) ? "&origin=" + encodeURIComponent(location.origin) : "");
  var cmd = function (f) { if (frame && frame.contentWindow) frame.contentWindow.postMessage(JSON.stringify({ event: "command", func: f, args: [] }), "*"); };
  var load = function (m) {
    mode = m;
    var src = m === "bg"
      ? base + "&autoplay=1&mute=1&controls=0&loop=1&playlist=" + id + "&disablekb=1&fs=0&cc_load_policy=0&start=" + start
      : base + "&autoplay=1&mute=0&controls=1&start=0";
    if (!frame) {
      frame = document.createElement("iframe");
      frame.title = bg.dataset.title || "Music video";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.setAttribute("allowfullscreen", "");
      frame.addEventListener("load", function () {
        // ask the player to report its state; show the screen only once it really plays
        var n = 0; clearInterval(timer);
        timer = setInterval(function () {
          if (++n > 20 || !frame.contentWindow) return clearInterval(timer);
          frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: id, channel: "widget" }), "*");
        }, 250);
      });
      bg.appendChild(frame);
    }
    bg.classList.remove("is-playing"); lastT = null;
    frame.src = src;
  };
  var playable = false, lastT = null;
  window.addEventListener("message", function (e) {
    if (!frame || e.source !== frame.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    var d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    if (!d) return;
    if (d.event === "onReady" || d.event === "initialDelivery") {
      playable = true; clearInterval(timer);
      if (mode === "bg" && inView) cmd("playVideo"); // nudge autoplay in browsers that held it back
    }
    var st = d.event === "onStateChange" ? d.info : (d.info && d.info.playerState);
    var ct = d.info && typeof d.info.currentTime === "number" ? d.info.currentTime : null;
    if (st == null && ct != null) { if (lastT != null && ct > lastT) st = 1; lastT = ct; }
    if (st === 1 && !bg.classList.contains("is-playing")) {
      playable = true;
      setTimeout(function () { bg.classList.add("is-playing"); }, 400);
    }
  });
  if (!reduce && "IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      inView = es[0].isIntersecting;
      if (mode === "watch") return;
      if (inView) { if (!frame) load("bg"); else cmd("playVideo"); }
      else cmd("pauseVideo");
    }, { rootMargin: "200px 0px" }).observe(panel);
  }
  var watch = function () {
    var a = bg.getBoundingClientRect();
    panel.classList.add("is-watch"); load("watch");
    var b = bg.getBoundingClientRect();
    if (!reduce && bg.animate && b.width) {
      bg.animate([
        { transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + (a.width / b.width) + "," + (a.height / b.height) + ")", transformOrigin: "0 0", borderRadius: "10px" },
        { transform: "none", transformOrigin: "0 0", borderRadius: "0" }
      ], { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    closeBtn.focus();
  };
  if (watchBtn) watchBtn.addEventListener("click", function (e) { if (!playable) return; e.preventDefault(); watch(); }); // without a working player the link opens YouTube
  var openYT = function () { window.open(watchBtn ? watchBtn.href : "https://www.youtube.com/watch?v=" + id, "_blank", "noopener"); };
  bg.addEventListener("click", function () { if (panel.classList.contains("is-watch")) return; if (playable) watch(); else openYT(); });
  bg.addEventListener("keydown", function (e) { if ((e.key === "Enter" || e.key === " ") && !panel.classList.contains("is-watch")) { e.preventDefault(); if (playable) watch(); else openYT(); } });
  if (closeBtn) closeBtn.addEventListener("click", function () {
    panel.classList.remove("is-watch");
    if (reduce) { frame.src = "about:blank"; mode = ""; } else load("bg");
    watchBtn.focus();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("is-watch")) closeBtn.click(); });
});

// Boze Geesten: click-to-play YouTube episode; shows a YouTube link if the player can't start here
Array.prototype.forEach.call(document.querySelectorAll("[data-yt-facade]"), function (fig) {
  var id = fig.getAttribute("data-yt-facade"), btn = fig.querySelector(".bg-play"), fb = fig.querySelector(".bg-fallback");
  var frame = null, ok = false, poll = 0, guard = 0;
  window.addEventListener("message", function (e) {
    if (!frame || e.source !== frame.contentWindow || !/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
    var d; try { d = typeof e.data === "string" ? JSON.parse(e.data) : e.data; } catch (err) { return; }
    if (d && (d.event === "onReady" || d.event === "initialDelivery" || d.event === "infoDelivery")) { ok = true; clearInterval(poll); clearTimeout(guard); fb.hidden = true; }
  });
  btn.addEventListener("click", function () {
    ok = false; fb.hidden = true;
    frame = document.createElement("iframe");
    frame.title = "Boze Geesten – Het nieuwe muziek-examen leidt op tot activist";
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.setAttribute("allowfullscreen", "");
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1&enablejsapi=1" + (/^https?:/.test(location.origin) ? "&origin=" + encodeURIComponent(location.origin) : "");
    frame.addEventListener("load", function () {
      var n = 0; clearInterval(poll);
      poll = setInterval(function () { if (++n > 20 || !frame || !frame.contentWindow) return clearInterval(poll); frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: id, channel: "widget" }), "*"); }, 250);
    });
    fig.appendChild(frame); fig.classList.add("is-playing");
    clearTimeout(guard); guard = setTimeout(function () { if (!ok) fb.hidden = false; }, 6000);
  });
  fig.ytReset = function () { clearInterval(poll); clearTimeout(guard); if (frame) frame.remove(); frame = null; fig.classList.remove("is-playing"); fb.hidden = true; };
});

// Wat was dat ook alweer?: type a half-remembered query, then let the results surface
(function () {
  var modal = document.getElementById("wwd-modal");
  if (!modal) return;
  var demo = modal.querySelector(".ww-demo"), out = modal.querySelector(".ww-typed"), timer = 0;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function run() {
    clearTimeout(timer); demo.classList.remove("is-done");
    var q = out.getAttribute(document.documentElement.lang === "nl" ? "data-q-nl" : "data-q-en"), i = 0;
    if (reduce) { out.textContent = q; demo.classList.add("is-done"); return; }
    out.textContent = "";
    (function step() {
      out.textContent = q.slice(0, ++i);
      if (i < q.length) timer = setTimeout(step, 38 + Math.random() * 60);
      else timer = setTimeout(function () { demo.classList.add("is-done"); }, 350);
    })();
  }
  new MutationObserver(function () { if (!modal.hidden) timer = setTimeout(run, 900); else clearTimeout(timer); }).observe(modal, { attributes: true, attributeFilter: ["hidden"] });
  document.addEventListener("langchange", function () { if (!modal.hidden) run(); });
})();

// Wat was dat ook alweer?: load the Space's own fonts only when its page is first opened
(function () {
  var t = document.querySelector('[data-explainer="wwd-modal"]'), done = false;
  if (!t) return;
  var go = function () {
    if (done) return; done = true;
    var l = document.createElement("link"); l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=Noticia+Text:ital,wght@0,400;0,700;1,400&display=swap";
    document.head.appendChild(l);
  };
  t.addEventListener("pointerenter", go, { once: true }); t.addEventListener("focus", go, { once: true }); t.addEventListener("click", go, { once: true });
})();
