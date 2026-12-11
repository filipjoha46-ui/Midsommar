// Inställningar för festen. Ändra här för att byta personer, program, aktiviteter och priser.
module.exports = {
  eventName: "Midsommar på Rostorp",
  venue: "Rostorps Gård, Vimmerby",
  since: "Sedan 1977",

  // Programmet som visas för gästerna efter att de skrivit in koden.
  // OBS: datumen kommer från programbladet – kontrollera att de stämmer för i år.
  programIntro:
    "Tidsschemat är en uppskattning och alla sällskap är välkomna att delta på alla aktiviteter.",
  program: [
    {
      day: "Fredag 21 juni",
      events: [
        { time: "10.00", what: "Plocka blommor och binda krans", where: "Sommargården" },
        { time: "12.00", what: "Midsommarlunch", where: "Egen plats" },
        { time: "13.30", what: "Transport till midsommardans", where: "Sommargården" },
        { time: "15.30", what: "Fika", where: "Sommargården" },
        { time: "18.30", what: "Grillkväll", where: "Sommargården" },
        { time: "21.00", what: "Logdans", where: "Hjortkullen" },
      ],
    },
    {
      day: "Lördag 22 juni",
      events: [{ time: "12.00", what: "Fotbollsmatch samt grillning", where: "Bruksvallen" }],
    },
  ],

  // Swish-nummer som gästerna betalar till
  swish: { number: "0722350256", display: "072-235 02 56" },

  // Alternativ för "Vem är du kopplad till?"
  connections: [
    "Filip",
    "Ola",
    "Emma",
    "Viktor",
    "Bettan & Kjell",
    "Maria",
    "Gustav",
    "Per & Elisabeth",
    "Lasse & Karin",
    "Lokala",
    "Ola & Anna Carin",
    "Johan",
    "Elias",
  ],

  // Aktiviteter som väljs var för sig (pris i kr per person)
  items: [
    { id: "logdans", label: "Logdans", question: "Vill du vara med på logdansen?", when: "Fredag 21.00 · Hjortkullen", price: 130 },
    { id: "bbq", label: "Grillkväll", question: "Vill du vara med på grillkvällen?", when: "Fredag 18.30 · Sommargården", price: 50 },
  ],

  // Paket som erbjuds gäster kopplade till personerna i listan
  package: {
    id: "package",
    label: "Midsommarpaketet",
    price: 350,
    eligibleConnections: ["Elias", "Filip", "Gustav", "Emma", "Viktor"],
    // Det som ingår i paketet. Räknas med i antal per aktivitet.
    includes: [
      { id: "lunch", label: "Midsommarlunch" },
      { id: "bbq", label: "Grillkväll" },
      { id: "logdans", label: "Logdans" },
      { id: "breakfast", label: "Frukost" },
    ],
  },
};
