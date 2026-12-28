/**
 * Forma za potvrdu dolaska.
 *
 * Slanje je odvojeno od forme kroz „providere“. Forma samo
 * prikuplja i provjerava podatke, pa poziva:
 *
 *     provider.submit(payload) → Promise<{ persisted: boolean }>
 *
 * Za pravi backend (npr. Supabase) dovoljno je u config.js postaviti
 * provider: "endpoint" i endpoint URL, ili registrovati vlastiti
 * provider preko Invite.RSVP.register("ime", { submit: fn }).
 */
(function () {
  "use strict";

  var Invite = (window.Invite = window.Invite || {});

  /* ---------------- Provideri ---------------- */

  var providers = {
    /** Bez servera: ništa se ne čuva i ne šalje. */
    demo: {
      submit: function () {
        return new Promise(function (resolve) {
          setTimeout(function () {
            resolve({ persisted: false });
          }, 650);
        });
      },
    },

    /** POST JSON na proizvoljan URL (Supabase REST, Formspree, vlastiti API…). */
    endpoint: {
      submit: function (payload, settings) {
        if (!settings.endpoint) {
          return Promise.reject(new Error("RSVP endpoint nije podešen."));
        }
        var headers = Object.assign(
          { "Content-Type": "application/json", Accept: "application/json" },
          settings.headers || {}
        );
        return fetch(settings.endpoint, {
          method: "POST",
          headers: headers,
          body: JSON.stringify(payload),
        }).then(function (res) {
          if (!res.ok) throw new Error("Server je vratio grešku " + res.status);
          return { persisted: true };
        });
      },
    },
  };

  /* ---------------- Forma ---------------- */

  function init(options) {
    var form = options.form;
    var success = options.success;
    var settings = options.settings || {};
    if (!form || !success) return;

    var max = Math.max(1, parseInt(settings.maxGuests, 10) || 10);

    var nameInput = form.elements.name;
    var guestsInput = form.elements.guests;
    var messageInput = form.elements.message;
    var attendingInputs = form.querySelectorAll('input[name="attending"]');
    var guestsField = form.querySelector("[data-guests-field]");
    var stepButtons = form.querySelectorAll("[data-step]");
    var formError = form.querySelector("[data-form-error]");
    var submitBtn = form.querySelector('[type="submit"]');
    var submitText = submitBtn.querySelector(".btn__text");
    var submitLabel = submitText.textContent;

    guestsInput.max = String(max);

    /* --- pomoćne --- */

    function errorEl(input) {
      var id = input.getAttribute("aria-describedby") ||
        input.closest("[role=radiogroup]").getAttribute("aria-describedby");
      return document.getElementById(id);
    }

    function setError(input, message) {
      var el = errorEl(input);
      if (el) el.textContent = message || "";
      if (input.type === "radio") {
        var fieldset = input.closest("fieldset");
        if (message) fieldset.setAttribute("data-invalid", "");
        else fieldset.removeAttribute("data-invalid");
        attendingInputs.forEach(function (r) {
          r.setAttribute("aria-invalid", message ? "true" : "false");
        });
      } else {
        input.setAttribute("aria-invalid", message ? "true" : "false");
      }
    }

    function attendingValue() {
      var checked = form.querySelector('input[name="attending"]:checked');
      return checked ? checked.value : "";
    }

    function clampGuests(v) {
      var n = parseInt(v, 10);
      if (isNaN(n)) return NaN;
      return Math.min(max, Math.max(1, n));
    }

    function syncStepper() {
      var n = parseInt(guestsInput.value, 10) || 1;
      var disabled = attendingValue() === "no";
      stepButtons[0].disabled = disabled || n <= 1;
      stepButtons[1].disabled = disabled || n >= max;
    }

    function syncAttendance() {
      var notComing = attendingValue() === "no";
      guestsInput.disabled = notComing;
      guestsField.setAttribute("aria-disabled", notComing ? "true" : "false");
      if (notComing) setError(guestsInput, "");
      syncStepper();
    }

    /* --- validacija --- */

    function validate() {
      var errors = [];
      var name = nameInput.value.trim().replace(/\s+/g, " ");

      if (name.length < 2) {
        setError(nameInput, "Molimo upišite ime i prezime.");
        errors.push(nameInput);
      } else {
        setError(nameInput, "");
      }

      var attending = attendingValue();
      if (!attending) {
        setError(attendingInputs[0], "Molimo označite da li dolazite.");
        errors.push(attendingInputs[0]);
      } else {
        setError(attendingInputs[0], "");
      }

      var guests = 0;
      if (attending !== "no") {
        var raw = Number(guestsInput.value);
        if (!Number.isInteger(raw) || raw < 1 || raw > max) {
          setError(guestsInput, "Upišite broj od 1 do " + max + ".");
          errors.push(guestsInput);
        } else {
          setError(guestsInput, "");
          guests = raw;
        }
      }

      return {
        errors: errors,
        data: {
          name: name,
          attending: attending === "yes",
          guests: guests,
          message: messageInput.value.trim(),
        },
      };
    }

    /* --- stanja --- */

    function setSubmitting(on) {
      submitBtn.disabled = on;
      submitText.textContent = on ? "Šaljem…" : submitLabel;
      form.setAttribute("aria-busy", on ? "true" : "false");
    }

    function showSuccess(data, result) {
      var title = success.querySelector("[data-success-title]");
      var text = success.querySelector("[data-success-text]");
      var note = success.querySelector("[data-success-note]");
      var firstName = data.name.split(" ")[0];

      if (data.attending) {
        title.textContent = "Hvala, " + firstName + "!";
        text.textContent = data.guests > 1
          ? "Radujemo se što ćemo vas (" + data.guests + " " +
            Invite.Countdown.plural(data.guests, ["osoba", "osobe", "osoba"]) +
            ") vidjeti na našem slavlju."
          : "Radujemo se što ćemo vas vidjeti na našem slavlju.";
      } else {
        title.textContent = "Hvala, " + firstName + ".";
        text.textContent = "Žao nam je što nećete moći doći — mislićemo na vas tog dana.";
      }

      // Iskreno: u demo režimu odgovor nije nigdje sačuvan.
      if (!result.persisted) {
        note.textContent =
          "Napomena: ova verzija pozivnice još nema povezan sistem za prijem odgovora, " +
          "pa vaš odgovor nije poslan. Molimo javite se roditeljima i lično.";
        note.hidden = false;
      } else {
        note.hidden = true;
      }

      form.hidden = true;
      success.hidden = false;
      success.focus();
    }

    function showForm() {
      success.hidden = true;
      form.hidden = false;
      nameInput.focus();
    }

    /* --- događaji --- */

    attendingInputs.forEach(function (r) {
      r.addEventListener("change", function () {
        setError(attendingInputs[0], "");
        syncAttendance();
      });
    });

    stepButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var current = clampGuests(guestsInput.value) || 1;
        guestsInput.value = clampGuests(current + Number(btn.getAttribute("data-step")));
        setError(guestsInput, "");
        syncStepper();
      });
    });

    guestsInput.addEventListener("input", syncStepper);
    guestsInput.addEventListener("blur", function () {
      var n = clampGuests(guestsInput.value);
      guestsInput.value = isNaN(n) ? 1 : n;
      syncStepper();
    });

    nameInput.addEventListener("input", function () {
      if (nameInput.getAttribute("aria-invalid") === "true" && nameInput.value.trim().length >= 2) {
        setError(nameInput, "");
      }
    });

    success.querySelector("[data-rsvp-edit]").addEventListener("click", showForm);

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      formError.hidden = true;

      // Bot je popunio skriveno polje — tiho prekini.
      if (form.elements.company && form.elements.company.value) return;

      var result = validate();
      if (result.errors.length) {
        result.errors[0].focus();
        return;
      }

      var provider = providers[settings.provider] || providers.demo;
      var payload = Object.assign({}, result.data, {
        submittedAt: new Date().toISOString(),
      });

      setSubmitting(true);
      provider
        .submit(payload, settings)
        .then(function (res) {
          showSuccess(result.data, res || { persisted: false });
        })
        .catch(function (err) {
          console.warn("[RSVP]", err);
          formError.textContent =
            "Odgovor trenutno nije moguće poslati. Pokušajte ponovo za koji trenutak.";
          formError.hidden = false;
        })
        .then(function () {
          setSubmitting(false);
        });
    });

    syncAttendance();
  }

  Invite.RSVP = {
    init: init,
    register: function (name, provider) {
      providers[name] = provider;
    },
  };
})();
