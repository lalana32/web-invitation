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
  /**
   * Dok je `true`, na dnu ekrana stoji mala oznaka „Нацрт“,
   * da se zna da podaci još nisu konačni. Prije slanja: false.
   */
  draft: true,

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
     * Vrijeme (13:00) je privremeno — mora biti isto kao vrijeme proslave.
     */
    start: "2027-02-20T13:00:00+01:00",
    /** Okvirni kraj — koristi se za poruku nakon slavlja. */
    end: "2027-02-20T18:00:00+01:00", // PLACEHOLDER (vrijeme)
  },

  hero: {
    intro: "Са радошћу вас позивамо",
    occasion: "на први рођендан и крштење",
    message:
      "Прије годину дана у наше животе стигла је једна мала звијезда. Сада желимо да њен први рођендан и свето крштење прославимо с онима које волимо.",
    cta: "Погледајте детаље",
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
      id: "proslava",
      icon: "sparkle",
      title: "Прослава",
      place: "Филипово огњиште", // TEST lokacija
      address: "Војводе Радомира Путника 73, Источно Сарајево", // TEST lokacija
      time: "13:00", // PLACEHOLDER — uskladiti sa event.start
      /** Link sa Google Maps (Podijeli → Kopiraj link). Prazno = „Мапа ускоро“. */
      mapUrl: "https://www.google.com/maps/place/restoran+filipovo+ognjiste/data=!4m2!3m1!1s0x4758c9bb13038f49:0xef217dfe9364f397",
    },
  ],

  rsvp: {
    title: "Потврда доласка",
    /** Tekst roka, npr. "1. фебруара". Prazno = rečenica o roku se ne prikazuje. */
    deadline: "[датум]", // PLACEHOLDER
    maxGuests: 10,

    /**
     * Gdje se šalju odgovori:
     *  - "demo"     : nema servera — odgovor se NE čuva ni ne šalje
     *                 (gostu se to jasno kaže u poruci zahvalnosti).
     *  - "endpoint" : POST JSON na `endpoint` (npr. Supabase REST,
     *                 Formspree, vlastiti server).
     */
    provider: "demo",
    endpoint: "",
    headers: {},
  },

  closing: {
    message: "Хвала вам што ћете овај дан учинити још љепшим.",
    blessing: "Радујемо се што ћемо га подијелити с вама.",
  },
};
