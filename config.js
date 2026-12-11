// Event settings. Edit this file to change people, activities and prices.
module.exports = {
  eventName: "Midsommar",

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

  // Activities that can be chosen one by one (price in SEK per person)
  items: [
    { id: "logdans", label: "Logdans", question: "Vill du vara med på logdansen?", price: 130 },
    { id: "bbq", label: "BBQ", question: "Vill du vara med på BBQ:n?", price: 50 },
  ],

  // Package offered to guests connected to the listed people
  package: {
    id: "package",
    label: "Midsommarpaketet",
    price: 350,
    eligibleConnections: ["Elias", "Filip", "Gustav", "Emma", "Viktor"],
    // What the package covers. Ids here also count in the headcount per activity.
    includes: [
      { id: "lunch", label: "Midsommarlunch" },
      { id: "bbq", label: "BBQ" },
      { id: "logdans", label: "Logdans" },
      { id: "breakfast", label: "Frukost" },
    ],
  },
};
