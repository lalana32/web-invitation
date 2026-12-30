/**
 * Animacije pozivnice.
 *
 *  - ulazak naslovne strane (klasa .is-loaded, nakon koverte)
 *  - otkrivanje sekcija pri skrolovanju (.reveal → .is-visible)
 *  - razbijanje teksta na slova/riječi za kaskadne ulaze
 *  - jedan requestAnimationFrame „scroll engine“: paralaks slojeva,
 *    naginjanje kartice, traka progresa, crtanje niti programa
 *  - iskrice prate miš (desktop) ili nagib telefona
 *  - kiša zlatnih iskrica i latica na kraju stranice
 *
 * CSS (css/styles.css, odjeljak „SCROLL ANIMACIJE“) definiše izgled;
 * ovdje se samo mjeri skrol i dodaju klase/varijable.
 * Sve je isključeno uz prefers-reduced-motion (klasa .anim se ne dodaje).
 *
 * Podešavanje:
 *   - jačina paralaksa: data-parallax (dio brzine skrola) u index.html
 *   - pomak za mišem/nagibom: data-depth (pikseli) u index.html
 *   - naginjanje kartice: TILT ispod
 */
(function () {
  "use strict";

  var Invite = (window.Invite = window.Invite || {});
  var root = document.documentElement;

  var reducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  /** Naginjanje kartice dok naslovna odlazi sa ekrana. */
  var TILT = { lift: 40, rotate: 9, scale: 0.06, fade: 0.55 };

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  /* ---------------- Razbijanje teksta ---------------- */

  function graphemes(word) {
    if (window.Intl && Intl.Segmenter) {
      var seg = new Intl.Segmenter("sr", { granularity: "grapheme" });
      return Array.from(seg.segment(word), function (s) { return s.segment; });
    }
    return Array.from(word);
  }

  /**
   * Tekst elementa → <span.split__w> (riječi) i po potrebi <span.split__c> (slova).
   * Čitač ekrana čita skrivenu kopiju cijelog teksta; razbijeni prikaz je aria-hidden.
   * Svaki dio dobija --i (redni broj) za kašnjenje u CSS-u.
   */
  function splitText(el, mode) {
    if (!el || el.hasAttribute("data-split")) return;
    var text = el.textContent.replace(/\s+/g, " ").trim();
    if (!text) return;

    var sr = document.createElement("span");
    sr.className = "visually-hidden";
    sr.textContent = text;

    var vis = document.createElement("span");
    vis.className = "split";
    vis.setAttribute("aria-hidden", "true");

    var i = 0;
    text.split(" ").forEach(function (word, wi) {
      if (wi) vis.appendChild(document.createTextNode(" "));
      var w = document.createElement("span");
      w.className = "split__w";
      if (mode === "chars") {
        graphemes(word).forEach(function (ch) {
          var c = document.createElement("span");
          c.className = "split__c";
          c.textContent = ch;
          c.style.setProperty("--i", i++);
          w.appendChild(c);
        });
      } else {
        w.textContent = word;
        w.style.setProperty("--i", i++);
      }
      vis.appendChild(w);
    });

    el.textContent = "";
    el.appendChild(sr);
    el.appendChild(vis);
    el.setAttribute("data-split", mode);
    el.style.setProperty("--n", i);
  }

  function initSplit() {
    var map = [
      [".hero__name", "chars"],
      [".hero__message", "words"],
      [".section-title", "chars"],
      [".closing__name", "chars"],
      [".closing__message", "words"],
      [".closing__blessing", "words"],
    ];
    map.forEach(function (m) {
      document.querySelectorAll(m[0]).forEach(function (el) {
        splitText(el, m[1]);
      });
    });
  }

  /* ---------------- Otkrivanje pri skrolovanju ---------------- */

  function initReveal() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!nodes.length) return;

    if (reducedMotion.matches || !("IntersectionObserver" in window)) {
      nodes.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }

    // Svaki element ulazi samo jednom — nema treperenja pri skrolu gore-dolje
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );

    nodes.forEach(function (el) { observer.observe(el); });
  }

  /* ---------------- Ulazak naslovne strane ---------------- */

  function initLoad(onIntroStart) {
    var go = function () {
      requestAnimationFrame(function () {
        root.classList.add("is-loaded");
      });
    };
    // Sačekaj fontove (najviše ~1.2 s) da naslov ne „skoči“ tokom animacije
    var start = function () {
      if (document.fonts && document.fonts.ready) {
        var done = false;
        var once = function () {
          if (!done) { done = true; go(); }
        };
        document.fonts.ready.then(once);
        setTimeout(once, 1200);
      } else {
        go();
      }
    };

    // Uvod sa kovertom (js/envelope.js): naslovna se animira tek kad se otvori
    document.addEventListener("invite:intro-start", function () {
      root.classList.remove("is-loaded");
      if (onIntroStart) onIntroStart();
    });
    document.addEventListener("invite:intro-done", start);

    if (!root.classList.contains("intro-active")) start();
  }

  /* ---------------- Scroll engine ---------------- */

  function initScrollEngine() {
    var supportsTranslate = window.CSS && CSS.supports && CSS.supports("translate", "1px 1px");
    var finePointer = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;

    var hero = document.querySelector(".hero");
    var card = hero && hero.querySelector(".card");
    var links = Array.prototype.slice.call(document.querySelectorAll(".timeline__link"));

    var bar = document.createElement("div");
    bar.className = "scroll-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);

    // Slojevi paralaksa, grupisani po sekciji (mjeri se samo sekcija, ne svaki sloj)
    var groups = [];
    if (supportsTranslate) {
      var bySection = new Map();
      document.querySelectorAll("[data-parallax], [data-depth]").forEach(function (el) {
        var section = el.closest("section");
        if (!section) return;
        if (!bySection.has(section)) {
          var g = { section: section, layers: [] };
          bySection.set(section, g);
          groups.push(g);
        }
        bySection.get(section).layers.push({
          el: el,
          speed: parseFloat(el.getAttribute("data-parallax")) || 0,
          depth: parseFloat(el.getAttribute("data-depth")) || 0,
        });
      });
    }

    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    var queued = false;
    var cardTilted = false;

    function request() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(frame);
    }

    function frame() {
      queued = false;

      // Glatko praćenje miša/nagiba
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      var moving = Math.abs(pointer.tx - pointer.x) > 0.001 || Math.abs(pointer.ty - pointer.y) > 0.001;

      var scrollY = window.pageYOffset || root.scrollTop;
      var docH = root.scrollHeight - vh;
      bar.style.transform = "scaleX(" + (docH > 0 ? clamp(scrollY / docH, 0, 1) : 0) + ")";

      // Paralaks: pomak u odnosu na centar ekrana; slabiji na malim ekranima
      var strength = vw < 640 ? 0.6 : 1;
      groups.forEach(function (g) {
        var r = g.section.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var delta = r.top + r.height / 2 - vh / 2;
        g.layers.forEach(function (l) {
          var y = -delta * l.speed * strength + pointer.y * l.depth;
          var x = pointer.x * l.depth;
          l.el.style.translate = x.toFixed(1) + "px " + y.toFixed(1) + "px";
        });
      });

      // Kartica se podiže i naginje dok naslovna odlazi.
      // Na vrhu stranice nema transformacije — koverta mjeri karticu baš tada.
      if (card) {
        var hr = hero.getBoundingClientRect();
        var p = clamp(-hr.top / (hr.height || 1), 0, 1);
        if (p > 0.001) {
          card.style.transform =
            "translate3d(0," + (-p * TILT.lift).toFixed(1) + "px,0) perspective(1400px) rotateX(" +
            (p * TILT.rotate).toFixed(2) + "deg) scale(" + (1 - p * TILT.scale).toFixed(4) + ")";
          card.style.opacity = (1 - p * TILT.fade).toFixed(3);
          cardTilted = true;
        } else if (cardTilted) {
          card.style.transform = "";
          card.style.opacity = "";
          cardTilted = false;
        }
      }

      // Niti programa se crtaju u ritmu skrola (scrub)
      links.forEach(function (link) {
        var r = link.getBoundingClientRect();
        var lp = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.3), 0, 1);
        link.style.setProperty("--p1", clamp(lp * 2, 0, 1).toFixed(3));
        link.style.setProperty("--p2", clamp(lp * 2 - 1, 0, 1).toFixed(3));
        link.classList.toggle("is-lit", lp >= 0.5);
      });

      if (moving) request();
    }

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", function () {
      vw = window.innerWidth;
      vh = window.innerHeight;
      request();
    }, { passive: true });

    // Iskrice prate miš na desktopu…
    if (finePointer) {
      window.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        pointer.tx = clamp((e.clientX / vw) * 2 - 1, -1, 1);
        pointer.ty = clamp((e.clientY / vh) * 2 - 1, -1, 1);
        request();
      }, { passive: true });
    } else if ("DeviceOrientationEvent" in window &&
               typeof DeviceOrientationEvent.requestPermission !== "function") {
      // …a nagib telefona na mobilnom (iOS traži dozvolu — tamo se preskače)
      window.addEventListener("deviceorientation", function (e) {
        if (e.gamma == null || e.beta == null) return;
        pointer.tx = clamp(e.gamma / 30, -1, 1);
        pointer.ty = clamp((e.beta - 45) / 30, -1, 1);
        request();
      }, { passive: true });
    }

    request();
    return { update: request };
  }

  /* ---------------- Kiša iskrica na kraju ---------------- */

  function initShower() {
    var section = document.querySelector(".closing");
    if (!section || !("IntersectionObserver" in window)) return;
    var canvas = document.createElement("canvas");
    if (!canvas.getContext) return;

    canvas.className = "shower";
    canvas.setAttribute("aria-hidden", "true");
    var sky = section.querySelector(".closing__sky");
    section.insertBefore(canvas, sky ? sky.nextSibling : section.firstChild);

    var ctx = canvas.getContext("2d");
    var COUNT = 30;
    var COLORS = ["#b39461", "#d9c7a0", "#fffdf9", "#bcd2e4"];
    var w = 0, h = 0, dpr = 1;
    var parts = [];
    var last = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = section.clientWidth;
      h = section.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    function make(i) {
      var sparkle = Math.random() < 0.55;
      return {
        sparkle: sparkle,
        x: Math.random() * w,
        y: -20 - Math.random() * 40,
        delay: i * 140 + Math.random() * 400,
        vy: 26 + Math.random() * 42,          // px/s
        sway: 10 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        freq: 0.6 + Math.random() * 0.9,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 1.6,
        size: sparkle ? 2.5 + Math.random() * 4 : 3 + Math.random() * 3.5,
        color: COLORS[sparkle ? (Math.random() < 0.6 ? 0 : 2) : 1 + Math.floor(Math.random() * 3)],
        t: 0,
      };
    }

    function drawSparkle(s) {
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.quadraticCurveTo(0, 0, 0, s);
      ctx.quadraticCurveTo(0, 0, -s, 0);
      ctx.quadraticCurveTo(0, 0, 0, -s);
      ctx.fill();
    }

    function tick(now) {
      var dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      var alive = 0;
      parts.forEach(function (p) {
        if (p.delay > 0) { p.delay -= dt * 1000; alive++; return; }
        if (p.y > h + 20) return;
        alive++;
        p.t += dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        var x = p.x + Math.sin(p.t * p.freq + p.phase) * p.sway;
        var fade = clamp(Math.min(p.t / 0.6, (h - p.y) / (h * 0.25)), 0, 1);

        ctx.save();
        ctx.globalAlpha = fade * (p.sparkle ? 0.95 : 0.75);
        ctx.fillStyle = p.color;
        ctx.translate(x, p.y);
        ctx.rotate(p.rot);
        if (p.sparkle) {
          drawSparkle(p.size * (0.85 + 0.15 * Math.sin(p.t * 6 + p.phase)));
        } else {
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      if (alive) {
        requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        canvas.remove();
      }
    }

    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      resize();
      for (var i = 0; i < COUNT; i++) parts.push(make(i));
      last = performance.now();
      requestAnimationFrame(tick);
    }, { threshold: 0.35 });
    io.observe(section);
  }

  /* ---------------- Glatki skrol do sidra ---------------- */

  /** Glatko skrolovanje za interne linkove + fokus na cilj (pristupačnost). */
  function initAnchors() {
    document.addEventListener("click", function (e) {
      var link = e.target.closest && e.target.closest('a[href^="#"]');
      if (!link) return;
      var id = link.getAttribute("href").slice(1);
      var target = id && document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({
        behavior: reducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      if (history.replaceState) history.replaceState(null, "", "#" + id);
    });
  }

  Invite.Animations = {
    init: function () {
      var engine = null;
      if (!reducedMotion.matches) {
        root.classList.add("anim");
        initSplit();
        engine = initScrollEngine();
        initShower();
      }
      initLoad(function () { if (engine) engine.update(); });
      initReveal();
      initAnchors();
    },
    prefersReducedMotion: function () {
      return reducedMotion.matches;
    },
  };
})();
