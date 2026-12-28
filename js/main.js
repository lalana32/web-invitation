/**
 * Ulazna tačka: puni stranicu podacima iz config.js
 * i pokreće module (odbrojavanje, animacije, RSVP).
 */
(function () {
  "use strict";

  var Invite = (window.Invite = window.Invite || {});
  var config = window.INVITE_CONFIG;

  if (!config) {
    console.error("[Pozivnica] Nedostaje js/config.js");
    return;
  }

  /* ---------------- Datumi (srpski, ijekavica) ---------------- */

  var WEEKDAYS = ["nedjelja", "ponedjeljak", "utorak", "srijeda", "četvrtak", "petak", "subota"];
  var MONTHS_GEN = ["januara", "februara", "marta", "aprila", "maja", "juna",
    "jula", "avgusta", "septembra", "oktobra", "novembra", "decembra"];

  /**
   * Datum se čita direktno iz ISO teksta (lokalni datum događaja),
   * a ne iz vremenske zone gosta — tako je dan uvijek tačan.
   */
  function parseEventDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    var weekday = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
    return {
      weekday: WEEKDAYS[weekday],
      long: d + ". " + MONTHS_GEN[mo - 1] + " " + y + ".",
      short: pad(d) + " · " + pad(mo) + " · " + y,
      iso: m[0],
    };
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function capitalize(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  }

  /* ---------------- Vezivanje podataka ---------------- */

  function get(obj, path) {
    return path.split(".").reduce(function (o, k) {
      return o == null ? undefined : o[k];
    }, obj);
  }

  function bindText(data) {
    document.querySelectorAll("[data-bind]").forEach(function (el) {
      var value = get(data, el.getAttribute("data-bind"));
      if (value != null && value !== "") el.textContent = value;
    });
  }

  /* ---------------- Program ---------------- */

  var NUMERALS = ["I", "II", "III", "IV", "V"];
  var SVG_NS = "http://www.w3.org/2000/svg";

  function icon(id, className) {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", "#i-" + id);
    svg.appendChild(use);
    return svg;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderProgramme(list, items) {
    if (!list || !items || !items.length) return;
    var frag = document.createDocumentFragment();

    items.forEach(function (item, i) {
      if (i > 0) {
        var link = el("li", "timeline__link reveal");
        link.setAttribute("aria-hidden", "true");
        link.style.setProperty("--d", "1");
        link.appendChild(icon("sparkle", ""));
        frag.appendChild(link);
      }

      var li = el("li", "event reveal");
      li.style.setProperty("--d", String(i));

      var marker = el("div", "event__marker");
      marker.appendChild(icon(item.icon || "sparkle", "event__icon event__icon--" + (item.icon || "sparkle")));
      li.appendChild(marker);

      if (items.length > 1) {
        li.appendChild(el("span", "event__numeral", NUMERALS[i] || String(i + 1)));
      }

      var time = el("time", "event__time", item.time);
      if (config.event && config.event.start && item.time) {
        time.setAttribute("datetime", config.event.start.slice(0, 10) + "T" + item.time);
      }
      li.appendChild(time);

      li.appendChild(el("h3", "event__title", item.title));
      li.appendChild(el("p", "event__place", item.place));
      li.appendChild(el("address", "event__address", item.address));

      if (item.mapUrl) {
        var a = el("a", "event__map link-btn");
        a.href = item.mapUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.appendChild(icon("pin", ""));
        a.appendChild(document.createTextNode("Otvori mapu"));
        var sr = el("span", "visually-hidden", " (" + item.place + ", otvara se u novom prozoru)");
        a.appendChild(sr);
        li.appendChild(a);
      } else {
        var pending = el("p", "event__map event__map--pending");
        pending.appendChild(icon("pin", ""));
        pending.appendChild(document.createTextNode("Mapa uskoro"));
        li.appendChild(pending);
      }

      frag.appendChild(li);
    });

    list.appendChild(frag);
  }

  /* ---------------- Start ---------------- */

  function start() {
    var date = parseEventDate(config.event && config.event.start) || {};

    bindText({
      hero: config.hero,
      child: config.child,
      countdown: config.countdown,
      rsvp: config.rsvp,
      closing: config.closing,
      parents: config.parents,
      date: {
        weekday: date.weekday,
        long: date.long,
        short: date.short,
        full: date.weekday ? capitalize(date.weekday) + ", " + date.long : "",
      },
    });

    var dateEl = document.querySelector("[data-datetime]");
    if (dateEl && date.iso) dateEl.setAttribute("datetime", date.iso);

    var deadline = document.querySelector("[data-rsvp-deadline]");
    if (deadline && config.rsvp && config.rsvp.deadline) {
      deadline.textContent = "Molimo vas da nam odgovorite do " + config.rsvp.deadline + ".";
    }

    document.querySelectorAll("[data-draft-badge]").forEach(function (b) {
      b.hidden = !config.draft;
    });

    renderProgramme(document.querySelector("[data-programme]"), config.programme);

    if (Invite.Countdown) {
      Invite.Countdown.init({
        root: document.querySelector("[data-countdown]"),
        doneEl: document.querySelector("[data-countdown-done]"),
        start: config.event.start,
        end: config.event.end,
        messages: {
          started: config.countdown.startedMessage,
          finished: config.countdown.finishedMessage,
        },
        animate: !(Invite.Animations && Invite.Animations.prefersReducedMotion()),
      });
    }

    if (Invite.RSVP) {
      Invite.RSVP.init({
        form: document.getElementById("rsvp-form"),
        success: document.querySelector("[data-rsvp-success]"),
        settings: config.rsvp,
      });
    }

    // Animacije na kraju, kada je sav sadržaj (i program) u DOM-u
    if (Invite.Animations) Invite.Animations.init();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
