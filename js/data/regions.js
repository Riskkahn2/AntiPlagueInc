// Abstracted "risk board" style world map: 26 regions, positions are stylized
// (percent of map viewBox), not a real projection.
window.AP = window.AP || {};

AP.REGIONS = [
  { id: "na_west",     name: "West North America", pop: 180, x: 8,  y: 33 },
  { id: "na_east",     name: "East North America", pop: 150, x: 25, y: 23 },
  { id: "canada",      name: "Canada",             pop: 38,  x: 17, y: 9  },
  { id: "mexico",      name: "Mexico",             pop: 128, x: 10, y: 45 },
  { id: "central_am",  name: "Central America",    pop: 50,  x: 18, y: 50 },
  { id: "caribbean",   name: "Caribbean",          pop: 44,  x: 30, y: 39 },
  { id: "brazil",      name: "Brazil",             pop: 215, x: 30, y: 65 },
  { id: "andes",       name: "Andean States",      pop: 100, x: 20, y: 72 },
  { id: "argentina",   name: "Argentina",          pop: 45,  x: 25, y: 88 },
  { id: "uk",          name: "United Kingdom",     pop: 67,  x: 43, y: 12 },
  { id: "scandinavia", name: "Scandinavia",        pop: 27,  x: 53, y: 5  },
  { id: "w_europe",    name: "Western Europe",     pop: 200, x: 46, y: 25 },
  { id: "s_europe",    name: "Southern Europe",    pop: 120, x: 50, y: 33 },
  { id: "e_europe",    name: "Eastern Europe",     pop: 120, x: 59, y: 14 },
  { id: "russia",      name: "Russia",             pop: 144, x: 73, y: 8  },
  { id: "n_africa",    name: "North Africa",       pop: 200, x: 49, y: 43 },
  { id: "w_africa",    name: "West Africa",        pop: 400, x: 41, y: 51 },
  { id: "c_africa",    name: "Central Africa",     pop: 180, x: 51, y: 62 },
  { id: "e_africa",    name: "East Africa",        pop: 250, x: 63, y: 58 },
  { id: "s_africa",    name: "Southern Africa",    pop: 65,  x: 53, y: 79 },
  { id: "middle_east", name: "Middle East",        pop: 250, x: 64, y: 29 },
  { id: "south_asia",  name: "South Asia",         pop: 1800,x: 71, y: 41 },
  { id: "china",       name: "China",              pop: 1400,x: 81, y: 26 },
  { id: "se_asia",     name: "Southeast Asia",     pop: 680, x: 80, y: 52 },
  { id: "japan_korea", name: "Japan & Korea",      pop: 180, x: 91, y: 22 },
  { id: "australia",   name: "Australia",          pop: 26,  x: 88, y: 82 },
];

// weight ~ relative travel volume: 0.15 (long-haul air) to 1.0 (dense land border)
AP.CONNECTIONS = [
  ["na_west", "na_east", 0.7], ["na_west", "canada", 0.5], ["na_east", "canada", 0.6],
  ["na_west", "mexico", 0.6], ["na_east", "caribbean", 0.5],
  ["mexico", "central_am", 0.8], ["central_am", "caribbean", 0.6],
  ["central_am", "andes", 0.4], ["andes", "brazil", 0.6], ["andes", "argentina", 0.5],
  ["brazil", "argentina", 0.6], ["brazil", "w_africa", 0.2], ["caribbean", "w_africa", 0.12],
  ["na_east", "uk", 0.35], ["uk", "w_europe", 0.8], ["uk", "scandinavia", 0.4],
  ["w_europe", "s_europe", 0.8], ["w_europe", "e_europe", 0.7], ["scandinavia", "russia", 0.4],
  ["e_europe", "russia", 0.6], ["e_europe", "middle_east", 0.4],
  ["s_europe", "n_africa", 0.4], ["n_africa", "w_africa", 0.5], ["n_africa", "middle_east", 0.5],
  ["w_africa", "c_africa", 0.6], ["c_africa", "e_africa", 0.6], ["e_africa", "s_africa", 0.5],
  ["e_africa", "middle_east", 0.3], ["middle_east", "south_asia", 0.5],
  ["russia", "china", 0.4], ["china", "south_asia", 0.5], ["china", "se_asia", 0.6],
  ["china", "japan_korea", 0.5], ["south_asia", "se_asia", 0.6], ["se_asia", "australia", 0.3],
  ["japan_korea", "na_west", 0.25], ["south_asia", "e_africa", 0.25],
];
