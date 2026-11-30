/*  PRODUCE AI — STATIC nutrition reference (fallback only, never presented as live).
 *  Values are per 100 g edible raw portion, rounded, approximating USDA FoodData Central "SR Legacy"
 *  entries (generic raw fruit). SR Legacy was a final release (2018/2019) and is not updated.
 *  null = not reported here (the UI shows "—", never 0). Live values from the backend supersede these.
 *  NUTRIENTS also maps each field to FoodData Central nutrient IDs; the Worker uses that mapping.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PRODUCE_NUTRITION = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const NUTRIENTS = [
    { key: "kcal", label: "Energy", unit: "kcal", group: "macro", fdc: [1008, 2047, 2048] },
    { key: "carbs", label: "Carbohydrate", unit: "g", group: "macro", fdc: [1005] },
    { key: "sugars", label: "Total sugars", unit: "g", group: "macro", fdc: [2000, 1063] },
    { key: "fibre", label: "Dietary fibre", unit: "g", group: "macro", fdc: [1079] },
    { key: "protein", label: "Protein", unit: "g", group: "macro", fdc: [1003] },
    { key: "fat", label: "Fat", unit: "g", group: "macro", fdc: [1004] },
    { key: "water", label: "Water", unit: "g", group: "macro", fdc: [1051] },
    { key: "vitaminC", label: "Vitamin C", unit: "mg", group: "micro", fdc: [1162] },
    { key: "vitaminA", label: "Vitamin A (RAE)", unit: "µg", group: "micro", fdc: [1106] },
    { key: "vitaminK", label: "Vitamin K", unit: "µg", group: "micro", fdc: [1185] },
    { key: "folate", label: "Folate (DFE)", unit: "µg", group: "micro", fdc: [1190] },
    { key: "potassium", label: "Potassium", unit: "mg", group: "micro", fdc: [1092] },
    { key: "calcium", label: "Calcium", unit: "mg", group: "micro", fdc: [1087] },
    { key: "magnesium", label: "Magnesium", unit: "mg", group: "micro", fdc: [1090] }
  ];
  /* Search phrases matching exact SR Legacy descriptions, used by the Worker to find each food. */
  const USDA_QUERY = {
    apple: "Apples, raw, with skin", banana: "Bananas, raw", orange: "Oranges, raw, all commercial varieties",
    grape: "Grapes, red or green (European type, such as Thompson seedless), raw", strawberry: "Strawberries, raw",
    guava: "Guavas, common, raw", pomegranate: "Pomegranates, raw"
  };
  const v = (kcal, carbs, sugars, fibre, protein, fat, water, vitaminC, vitaminA, vitaminK, folate, potassium, calcium, magnesium) =>
    ({ kcal, carbs, sugars, fibre, protein, fat, water, vitaminC, vitaminA, vitaminK, folate, potassium, calcium, magnesium });
  const values = {
    apple:       v(52, 13.8, 10.4, 2.4, 0.3, 0.2, 85.6, 4.6, 3, 2.2, 3, 107, 6, 5),
    banana:      v(89, 22.8, 12.2, 2.6, 1.1, 0.3, 74.9, 8.7, 3, 0.5, 20, 358, 5, 27),
    orange:      v(47, 11.8, 9.4, 2.4, 0.9, 0.1, 86.8, 53.2, 11, null, 30, 181, 40, 10),
    grape:       v(69, 18.1, 15.5, 0.9, 0.7, 0.2, 80.5, 3.2, 3, 14.6, 2, 191, 10, 7),
    strawberry:  v(32, 7.7, 4.9, 2.0, 0.7, 0.3, 90.9, 58.8, 1, 2.2, 24, 153, 16, 13),
    guava:       v(68, 14.3, 8.9, 5.4, 2.6, 1.0, 80.8, 228.3, 31, 2.6, 49, 417, 18, 22),
    pomegranate: v(83, 18.7, 13.7, 4.0, 1.7, 1.2, 77.9, 10.2, 0, 16.4, 38, 236, 10, 12)
  };
  return {
    NUTRIENTS, USDA_QUERY, values,
    meta: {
      type: "static", basis: "per 100 g edible portion",
      source: "Approximate USDA FoodData Central (SR Legacy) values, rounded",
      sourceUrl: "https://fdc.nal.usda.gov/",
      note: "Static reference values compiled into the app. Not live data; individual fruit varies by cultivar, ripeness and growing conditions."
    }
  };
});
