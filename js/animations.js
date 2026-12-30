/**
 * Ulazne animacije i otkrivanje sekcija pri skrolovanju.
 * CSS (klase .load / .reveal) definiše izgled; ovdje se samo
 * dodaju klase u pravom trenutku.
 */
(function () {
  "use strict";

  var Invite = (window.Invite = window.Invite || {});

  var reducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  function revealAll(nodes) {
    nodes.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  function initReveal() {
    var nodes = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!nodes.length) return;

    if (reducedMotion.matches || !("IntersectionObserver" in window)) {
      revealAll(nodes);
      return;
    }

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

    nodes.forEach(function (el) {
      observer.observe(el);
    });
  }

  function initLoad() {
    var root = document.documentElement;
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
    });
    document.addEventListener("invite:intro-done", start);

    if (!root.classList.contains("intro-active")) start();
  }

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
      initLoad();
      initReveal();
      initAnchors();
    },
    prefersReducedMotion: function () {
      return reducedMotion.matches;
    },
  };
})();
