/**
 * Odbrojavanje do početka događaja.
 * Vrijeme se svaki put računa iznova iz Date.now(), pa nema
 * „klizanja“ ni pogrešnih vrijednosti nakon što je tab bio u pozadini.
 */
(function () {
  "use strict";

  var Invite = (window.Invite = window.Invite || {});

  var SECOND = 1000;
  var MINUTE = 60 * SECOND;
  var HOUR = 60 * MINUTE;
  var DAY = 24 * HOUR;

  /** Srpski oblici množine: [1, 2–4, 5+] */
  var FORMS = {
    days: ["дан", "дана", "дана"],
    hours: ["сат", "сата", "сати"],
    minutes: ["минут", "минута", "минута"],
    seconds: ["секунда", "секунде", "секунди"],
  };

  function plural(n, forms) {
    var mod10 = n % 10;
    var mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
    return forms[2];
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  /** Razlika u milisekundama → { days, hours, minutes, seconds } */
  function split(ms) {
    return {
      days: Math.floor(ms / DAY),
      hours: Math.floor((ms % DAY) / HOUR),
      minutes: Math.floor((ms % HOUR) / MINUTE),
      seconds: Math.floor((ms % MINUTE) / SECOND),
    };
  }

  function init(options) {
    var root = options.root;
    var doneEl = options.doneEl;
    var start = new Date(options.start).getTime();
    var end = options.end ? new Date(options.end).getTime() : start + DAY;
    var messages = options.messages || {};

    if (!root || isNaN(start)) {
      if (root) root.hidden = true;
      return;
    }

    var units = ["days", "hours", "minutes", "seconds"];
    var valueEls = {};
    var labelEls = {};
    var last = {};
    units.forEach(function (u) {
      valueEls[u] = root.querySelector('[data-unit="' + u + '"]');
      labelEls[u] = root.querySelector('[data-label="' + u + '"]');
    });

    var timer = null;
    var animate = options.animate !== false;

    function finish(now) {
      root.hidden = true;
      if (doneEl) {
        doneEl.textContent = now >= end ? messages.finished : messages.started;
        doneEl.hidden = false;
      }
    }

    function render() {
      var now = Date.now();
      var diff = start - now;

      if (diff <= 0) {
        finish(now);
        return false;
      }

      var parts = split(diff);
      units.forEach(function (u) {
        var v = parts[u];
        if (last[u] === v) return;
        var el = valueEls[u];
        el.textContent = u === "days" ? String(v) : pad(v);
        labelEls[u].textContent = plural(v, FORMS[u]);
        // Blaga animacija samo za vrijednost koja se promijenila
        if (animate && last[u] !== undefined) {
          el.classList.remove("is-ticking");
          void el.offsetWidth; // restart animacije
          el.classList.add("is-ticking");
        }
        last[u] = v;
      });

      root.setAttribute(
        "aria-label",
        "Још " + parts.days + " " + plural(parts.days, FORMS.days) + ", " +
          parts.hours + " " + plural(parts.hours, FORMS.hours) + " и " +
          parts.minutes + " " + plural(parts.minutes, FORMS.minutes)
      );
      return true;
    }

    function loop() {
      if (!render()) return;
      // Poravnanje sa početkom sljedeće sekunde
      timer = setTimeout(loop, SECOND - (Date.now() % SECOND) + 10);
    }

    loop();

    // Nakon povratka u tab odmah osvježi prikaz
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        loop();
      }
    });
  }

  Invite.Countdown = { init: init, plural: plural, split: split };
})();
