/**
 * ============================================================
 *  KONFIGURACIJA POZIVNICE
 *  Sve podatke o događaju mijenjajte samo ovdje.
 *
 *  Vrijednosti u [uglastim zagradama] su PRIVREMENE (placeholder)
 *  i moraju se zamijeniti stvarnim podacima prije slanja gostima.
 *  Datum i vremena ispod su također privremeni — provjerite ih.
 * ============================================================
 */
window.INVITE_CONFIG = {
  /**
   * Dok je `true`, na dnu ekrana stoji mala oznaka „Nacrt“,
   * da se zna da podaci još nisu konačni. Prije slanja: false.
   */
  draft: true,

  child: {
    /** Ime u osnovnom obliku — završna strana i kalendar. */
    name: "Balša",
    /** Ime u genitivu — naslovna strana („na prvi rođendan i krštenje …“). */
    nameGenitive: "Balše Lalovića",
  },

  /** Potpis na kraju pozivnice, npr. "Ana i Marko". */
  parents: "Maja i Nemanja",

  event: {
    /**
     * Početak (prvi dio programa). ISO format sa vremenskom zonom,
     * da odbrojavanje bude tačno bez obzira gdje se gost nalazi.
     * +01:00 = zimsko vrijeme (CET); ljeti bi bilo +02:00.
     * Vrijeme (13:00) je privremeno — mora biti isto kao vrijeme proslave.
     */
    start: "2027-02-20T13:00:00+01:00",
    /** Okvirni kraj — koristi se za kalendar i poruku nakon slavlja. */
    end: "2027-02-20T18:00:00+01:00", // PLACEHOLDER (vrijeme)
  },

  hero: {
    intro: "Sa radošću vas pozivamo",
    occasion: "na prvi rođendan i krštenje",
    message:
      "Prije godinu dana u naše živote stigla je jedna mala zvijezda. Sada želimo da njen prvi rođendan i sveto krštenje proslavimo s onima koje volimo.",
    cta: "Pogledajte detalje",
  },

  countdown: {
    title: "Do velikog dana",
    startedMessage: "Slavlje je počelo — hvala što ste s nama.",
    finishedMessage: "Hvala vam što ste bili dio našeg dana.",
  },

  /** Program — redoslijed u nizu je redoslijed na stranici. */
  /**
   * Za dodatni dio (npr. krštenje u crkvi) dodajte još jedan objekat
   * ispred ovog, sa icon: "cross".
   */
  programme: [
    {
      id: "proslava",
      icon: "sparkle",
      title: "Proslava",
      place: "Filipovo ognjište", // TEST lokacija
      address: "Vojvode Radomira Putnika 73, Istočno Sarajevo", // TEST lokacija
      time: "13:00", // PLACEHOLDER — uskladiti sa event.start
      /** Link sa Google Maps (Podijeli → Kopiraj link). Prazno = „Mapa uskoro“. */
      mapUrl: "https://www.google.com/maps/place/restoran+filipovo+ognjiste/data=!4m2!3m1!1s0x4758c9bb13038f49:0xef217dfe9364f397",
    },
  ],

  rsvp: {
    title: "Potvrda dolaska",
    /** Tekst roka, npr. "1. juna". Prazno = rečenica o roku se ne prikazuje. */
    deadline: "[datum]", // PLACEHOLDER
    maxGuests: 10,

    /**
     * Gdje se šalju odgovori:
     *  - "demo"     : nema servera — odgovor se NE čuva ni ne šalje
     *                 (gostu se to jasno kaže u poruci zahvalnosti).
     *  - "endpoint" : POST JSON na `endpoint` (npr. Supabase REST,
     *                 Formspree, vlastiti server). Vidi README.md.
     */
    provider: "demo",
    endpoint: "",
    headers: {},
  },

  closing: {
    message: "Hvala vam što ćete ovaj dan učiniti još ljepšim.",
    blessing: "Radujemo se što ćemo ga podijeliti s vama.",
  },
};
