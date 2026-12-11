// Inställningar för firandet. Ändra här för att byta personer, program, aktiviteter och priser.

// Programpunkter som återanvänds i de olika programmen nedan.
// OBS: datumen kommer från programbladet – kontrollera att de stämmer för i år.
const FREDAG = "Fredag 21 juni";
const LORDAG = "Lördag 22 juni";
const krans = { time: "10.00", what: "Plocka blommor och binda krans", where: "Sommargården" };
const lunch = { time: "12.00", what: "Midsommarlunch", where: "Egen plats" };
const stangen = { time: "13.30", what: "Transport till midsommarstången och dansen", where: "Sommargården" };
const fika = { time: "15.30", what: "Fika", where: "Sommargården" };
const grill = { time: "18.30", what: "Grillkväll", where: "Sommargården" };
const logdans = { time: "21.00", what: "Logdans", where: "Hjortkullen" };
const fotboll = { time: "12.00", what: "Fotbollsmatch samt grillning", where: "Bruksvallen" };

module.exports = {
  eventName: "Midsommar på Rostorp",
  venue: "Rostorps Gård, Vimmerby",
  since: "Sedan 1977",

  // Beskrivning av firandet, visas överst efter att gästen skrivit in koden.
  // Varje stycke är en egen rad i listan.
  description: [
    "Sedan 1977 firas midsommar på Rostorps Gård i Vimmerby. Familj, vänner och grannar samlas för att fira sommaren på riktigt gammaldags vis.",
    "Vi plockar blommor och binder kransar, dansar kring midsommarstången, grillar tillsammans på kvällen och avslutar med logdans. Välkommen att fira med oss!",
  ],

  // Text som visas ovanför programmet.
  programIntro:
    "Tidsschemat är en uppskattning och alla sällskap är välkomna att delta på alla aktiviteter.",

  // Programmet beror på vem gästen är kopplad till. Det första programmet vars
  // "connections" innehåller gästens val visas; "*" betyder alla övriga.
  programs: [
    {
      connections: ["Filip", "Gustav", "Viktor", "Emma"],
      days: [
        { day: FREDAG, events: [krans, lunch, stangen, fika, grill, logdans] },
        { day: LORDAG, events: [fotboll] },
      ],
    },
    {
      connections: ["Elias"],
      days: [{ day: FREDAG, events: [krans, lunch, stangen, fika, grill, logdans] }],
    },
    {
      connections: "*",
      days: [{ day: FREDAG, events: [stangen, grill, logdans] }],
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

  // Gäster kopplade till personerna i listan får bara välja paketet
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
