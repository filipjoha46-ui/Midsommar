// Event settings. Edit this file to change people, activities and prices.
module.exports = {
  eventName: "Midsummer",

  // "Who are you connected to?" options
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
    "Locals",
    "Ola & Anna Carin",
    "Johan",
    "Elias",
  ],

  // Activities that can be chosen one by one (price in SEK per person)
  items: [
    { id: "logdans", label: "Log dance (logdans)", price: 130 },
    { id: "bbq", label: "BBQ", price: 50 },
  ],

  // Package offered to guests connected to the listed people
  package: {
    id: "package",
    label: "Midsummer package",
    price: 350,
    eligibleConnections: ["Elias", "Filip", "Gustav", "Emma", "Viktor"],
    // What the package covers. Ids here also count in the headcount per activity.
    includes: [
      { id: "lunch", label: "Midsummer lunch" },
      { id: "bbq", label: "BBQ" },
      { id: "logdans", label: "Log dance (logdans)" },
      { id: "breakfast", label: "Breakfast" },
    ],
  },
};
