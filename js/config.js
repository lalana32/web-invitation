/**
 * ============================================================
 *  KONFIGURACIJA POZIVNICE
 *  Sve podatke o događaju mijenjajte samo ovdje.
 *  Tekst koji gosti vide pišite ćirilicom.
 *
 *  Vrijednosti u [uglastim zagradama] su PRIVREMENE (placeholder)
 *  i moraju se zamijeniti stvarnim podacima prije slanja gostima.
 *  Datum i vremena ispod su također privremeni — provjerite ih.
 * ============================================================
 */
window.INVITE_CONFIG = {
  child: {
    /** Ime u osnovnom obliku — završna strana. */
    name: "Балша",
    /** Ime u genitivu — naslovna strana („на први рођендан и крштење …“). */
    nameGenitive: "Балше Лаловића",
  },

  /** Potpis na kraju pozivnice. */
  parents: "Маја и Немања",

  event: {
    /**
     * Početak. ISO format sa vremenskom zonom,
     * da odbrojavanje bude tačno bez obzira gdje se gost nalazi.
     * +01:00 = zimsko vrijeme (CET); ljeti bi bilo +02:00.
     * Mora biti isto kao vrijeme prvog dijela programa (krštenje, 15:00).
     */
    start: "2027-02-28T15:00:00+01:00",
    /** Okvirni kraj — koristi se za poruku nakon slavlja. */
    end: "2027-02-28T23:59:00+01:00",
  },

  hero: {
    intro: "Са радошћу вас позивамо",
    occasion: "на први рођендан и крштење",
    message:
      "Прије годину дана у наше животе стигла је једна мала звијезда. Сада желимо да њен први рођендан и свето крштење прославимо с онима које волимо.",
    cta: "Погледајте детаље",
  },

  /** Uvod sa kovertom (prikazuje se jednom po sesiji). */
  intro: {
    lead: "За вас имамо једну посебну позивницу",
    open: "Отвори позивницу",
    skip: "Прескочи",
    replay: "Поново отвори позивницу",
    /** Natpis na kartici koja izlazi iz koverte. */
    cardOccasion: "први рођендан и крштење",
  },

  countdown: {
    title: "До великог дана",
    startedMessage: "Славље је почело — хвала што сте с нама.",
    finishedMessage: "Хвала вам што сте били дио нашег дана.",
  },

  /**
   * Program — redoslijed u nizu je redoslijed na stranici.
   * Za dodatni dio (npr. krštenje u crkvi) dodajte još jedan objekat
   * ispred ovog, sa icon: "cross".
   */
  programme: [
    {
      id: "krstenje",
      icon: "cross",
      title: "Свето крштење",
      place: "Црква Светог Василија Острошког",
      /** Prazno = adresa se ne prikazuje. */
      address: "",
      time: "15:00",
      mapUrl: "https://www.google.com/maps/place/data=!4m2!3m1!1s0x4758c9be3c3421cb:0x131c2563fbda8953",
    },
    {
      id: "proslava",
      icon: "sparkle",
      title: "Прослава",
      place: "Филипово огњиште", // TEST lokacija
      address: "Војводе Радомира Путника 73, Источно Сарајево", // TEST lokacija
      time: "19:00",
      /** Link sa Google Maps (Podijeli → Kopiraj link). Prazno = „Мапа ускоро“. */
      mapUrl: "https://www.google.com/maps/place/restoran+filipovo+ognjiste/data=!4m2!3m1!1s0x4758c9bb13038f49:0xef217dfe9364f397",
    },
  ],

  closing: {
    message: "Хвала вам што ћете овај дан учинити још љепшим.",
    blessing: "Радујемо се што ћемо га подијелити с вама.",
  },
};
