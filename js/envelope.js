/**
 * Uvod: koverta koja se otvara prije pozivnice.
 *
 * Koreografiju otvaranja (pečat, preklop, izlazak kartice) radi CSS
 * (css/envelope.css, klasa .is-opening). Ovaj modul samo:
 *   - pokreće faze i čeka kraj animacije kartice,
 *   - izvučenu karticu (FLIP) dovodi u centar, pa je pretvara u
 *     karticu naslovne strane (.hero .card),
 *   - pamti u sessionStorage da je pozivnica otvorena,
 *   - nudi „Прескочи“ i „Поново отвори позивницу“.
 *
 * Događaji na document-u (sluša ih js/animations.js):
 *   invite:intro-start — uvod je ponovo prikazan
 *   invite:intro-done  — stranica je otkrivena
 */
(function () {
  "use strict";

  var Invite = (window.Invite = window.Invite || {});
  var root = document.documentElement;

  var ACTIVE_CLASS = "intro-active";
  var STAGES = ["is-opening", "is-presenting", "is-morphing", "is-leaving"];
  var CARD_STATES = ["is-lifted", "is-moving", "is-morphing"];

  /** Trajanja u ms — usklađena sa css/envelope.css */
  var TIMING = {
    riseFallback: 2600, // ako animationend izostane
    present: 520,       // kartica putuje u centar
    pause: 200,         // kratka pauza — kartica se čita
    contentFade: 200,   // tekst kartice nestaje
    morph: 600,         // kartica postaje naslovna
    leave: 380,         // uvod nestaje
  };

  var reducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  /* ---------------- Sesija ---------------- */

  var Session = {
    KEY: "invite.opened",
    markOpened: function () {
      try { sessionStorage.setItem(this.KEY, "1"); } catch (e) { /* privatni režim */ }
    },
  };

  /* ---------------- Stanje ---------------- */

  var els = {};
  var state = "idle"; // idle → opening → presenting → morphing → leaving → done
  var timers = [];

  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function nextFrame(fn) {
    requestAnimationFrame(function () { requestAnimationFrame(fn); });
  }

  function emit(name) {
    var evt;
    try {
      evt = new CustomEvent(name);
    } catch (e) {
      evt = document.createEvent("Event");
      evt.initEvent(name, false, false);
    }
    document.dispatchEvent(evt);
  }

  function setRect(node, left, top, width, height) {
    node.style.left = left + "px";
    node.style.top = top + "px";
    node.style.width = width + "px";
    node.style.height = height + "px";
  }

  /** Ostatak stranice je nedostupan tastaturi i čitačima dok je uvod otvoren. */
  function setPageInert(on) {
    Array.prototype.forEach.call(document.body.children, function (node) {
      if (node === els.root || node.tagName === "SCRIPT" || node.classList.contains("sprite")) return;
      if (on) {
        node.setAttribute("inert", "");
        node.setAttribute("aria-hidden", "true");
      } else {
        node.removeAttribute("inert");
        node.removeAttribute("aria-hidden");
      }
    });
  }

  function scrollTopInstant() {
    var prev = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    root.style.scrollBehavior = prev;
  }

  /* ---------------- Faze ---------------- */

  /** Klik na „Отвори позивницу“ ili na kovertu. */
  function open() {
    if (state !== "idle") return;
    state = "opening";
    els.cta.setAttribute("aria-disabled", "true");

    if (reducedMotion.matches) {
      finish();
      return;
    }

    var settled = false;
    function onRise(e) {
      if (e && (e.target !== els.card || e.animationName !== "env-card-rise")) return;
      if (settled) return;
      settled = true;
      els.card.removeEventListener("animationend", onRise);
      if (state === "opening") present();
    }
    els.card.addEventListener("animationend", onRise);
    later(onRise, TIMING.riseFallback);

    els.root.classList.add("is-opening");
  }

  /**
   * Kartica je izvan džepa: prenosimo je u sloj uvoda (da je koverta
   * može ostaviti) i FLIP-om dovodimo u centar ekrana.
   */
  function present() {
    state = "presenting";
    var card = els.card;
    var box = els.root.getBoundingClientRect();
    var r = card.getBoundingClientRect();
    var w = card.offsetWidth;
    var h = card.offsetHeight;
    var cx = r.left + r.width / 2 - box.left;
    var cy = r.top + r.height / 2 - box.top;

    // Nagib s kraja CSS animacije (čita se, da ne bude dupliran ovdje)
    var tilt = 0;
    var m = /matrix\(([^,]+),\s*([^,]+)/.exec(getComputedStyle(card).transform || "");
    if (m) tilt = Math.atan2(parseFloat(m[2]), parseFloat(m[1])) * 180 / Math.PI;

    card.classList.add("is-lifted");
    setRect(card, cx - w / 2, cy - h / 2, w, h);
    card.style.transform = "rotate(" + tilt.toFixed(2) + "deg)";
    els.root.appendChild(card);
    els.root.classList.add("is-presenting");

    var vw = els.root.clientWidth;
    var vh = els.root.clientHeight;
    var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    var scale = Math.min(Math.min(vw * 0.9, 24 * rem) / w, (vh * 0.6) / h);
    var tx = vw / 2;
    var ty = vh / 2;

    nextFrame(function () {
      if (state !== "presenting") return;
      card.classList.add("is-moving");
      card.style.transform =
        "translate(" + (tx - cx).toFixed(1) + "px," + (ty - cy).toFixed(1) + "px) scale(" + scale.toFixed(4) + ")";
    });

    later(function () {
      morph(tx, ty, w * scale, h * scale);
    }, TIMING.present + TIMING.pause);
  }

  /** Tekst kartice nestaje, a sam papir se širi u karticu naslovne strane. */
  function morph(cx, cy, w, h) {
    state = "morphing";
    els.root.classList.add("is-morphing");

    later(function () {
      var card = els.card;
      var box = els.root.getBoundingClientRect();
      var target = els.heroCard ? els.heroCard.getBoundingClientRect() : null;
      if (!target || !target.width) {
        finish();
        return;
      }

      // Iz transformacije u stvarne dimenzije (bez vidljivog skoka)
      card.classList.remove("is-moving");
      card.style.transform = "none";
      setRect(card, cx - w / 2, cy - h / 2, w, h);
      void card.offsetWidth;

      card.classList.add("is-morphing");
      setRect(card, target.left - box.left, target.top - box.top, target.width, target.height);

      // Uvod počinje da nestaje pred kraj širenja — preklapanje bez reza
      later(finish, TIMING.morph - 140);
    }, TIMING.contentFade);
  }

  /** Otkriva stranicu. Koristi se i za „Прескочи“. */
  function finish() {
    if (state === "leaving" || state === "done") return;
    clearTimers();
    state = "leaving";
    Session.markOpened();

    setPageInert(false);
    els.root.classList.add("is-leaving");
    emit("invite:intro-done");

    if (els.heading) {
      if (!els.heading.hasAttribute("tabindex")) els.heading.setAttribute("tabindex", "-1");
      els.heading.focus({ preventScroll: true });
    }

    later(function () {
      root.classList.remove(ACTIVE_CLASS);
      reset();
      state = "done";
    }, reducedMotion.matches ? 0 : TIMING.leave);
  }

  /** Vraća kovertu u zatvoreno stanje (za ponovno otvaranje). */
  function reset() {
    var card = els.card;
    CARD_STATES.forEach(function (c) { card.classList.remove(c); });
    card.removeAttribute("style");
    if (card.parentNode !== els.body) els.body.insertBefore(card, els.pocket);
    STAGES.forEach(function (c) { els.root.classList.remove(c); });
    els.cta.removeAttribute("aria-disabled");
  }

  /** „Поново отвори позивницу“ iz podnožja. */
  function replay() {
    if (state !== "done") return;
    clearTimers();
    reset();
    state = "idle";
    scrollTopInstant();
    emit("invite:intro-start");
    root.classList.add(ACTIVE_CLASS);
    setPageInert(true);
    els.cta.focus({ preventScroll: true });
  }

  function skip() {
    if (state === "leaving" || state === "done") return;
    finish();
  }

  /* ---------------- Inicijalizacija ---------------- */

  function setSealLetter(name) {
    var letter = (name || "").trim().charAt(0).toUpperCase();
    els.root.querySelectorAll("[data-seal-letter]").forEach(function (t) {
      t.textContent = letter;
    });
  }

  Invite.Envelope = {
    ready: false,

    /**
     * @param {Object} opts
     * @param {string} [opts.initial]   ime djeteta — prvo slovo ide na pečat
     * @param {string} [opts.heroCard]  selektor kartice naslovne strane
     */
    init: function (opts) {
      opts = opts || {};
      els.root = document.querySelector("[data-intro]");
      if (!els.root) return;

      els.body = els.root.querySelector(".env__body");
      els.card = els.root.querySelector("[data-intro-card]");
      els.pocket = els.root.querySelector("[data-intro-pocket]");
      els.cta = els.root.querySelector("[data-intro-open]");
      els.skip = els.root.querySelector("[data-intro-skip]");
      els.envelope = els.root.querySelector("[data-intro-envelope]");
      els.heroCard = document.querySelector(opts.heroCard || ".hero .card");
      els.heading = document.getElementById("hero-name");
      els.replay = document.querySelector("[data-intro-replay]");

      if (opts.initial) setSealLetter(opts.initial);

      els.cta.addEventListener("click", open);
      els.envelope.addEventListener("click", open);
      els.skip.addEventListener("click", skip);
      document.addEventListener("keydown", function (e) {
        if ((e.key === "Escape" || e.key === "Esc") && root.classList.contains(ACTIVE_CLASS)) skip();
      });

      if (els.replay) {
        els.replay.hidden = false;
        els.replay.addEventListener("click", replay);
      }

      if (root.classList.contains(ACTIVE_CLASS)) {
        state = "idle";
        setPageInert(true);
      } else {
        state = "done";
      }

      this.ready = true;
    },

    isActive: function () {
      return root.classList.contains(ACTIVE_CLASS);
    },
  };
})();
