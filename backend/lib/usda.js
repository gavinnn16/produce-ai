// USDA FoodData Central: nutrition per 100 g. Endpoint verified: GET https://api.nal.usda.gov/fdc/v1/foods/search
import { upstream, cached, metaFor, HttpError } from "./util.js";
import NUTR from "../../data/nutrition-fallback.js";

const BASE = "https://api.nal.usda.gov/fdc/v1";
const norm = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();

/** Pull one nutrient from either response shape (search: nutrientId/value; detail: nutrient.id/amount). */
export function pickNutrient(list, ids) {
  for (const id of ids) {
    const n = (list || []).find(x => Number(x.nutrientId != null ? x.nutrientId : x.nutrient && x.nutrient.id) === id);
    const v = n && (n.value != null ? n.value : n.amount);
    if (typeof v === "number" && Number.isFinite(v)) return Math.round(v * 100) / 100;
  }
  return null;
}
export function parseFood(fruitKey, foods) {
  const want = norm(NUTR.USDA_QUERY[fruitKey]);
  const list = Array.isArray(foods) ? foods : [];
  const exact = list.find(f => norm(f.description) === want);
  const food = exact || null;
  if (!food) return null;                       // never substitute a loosely-matched food as if it were the right one
  const values = {};
  NUTR.NUTRIENTS.forEach(n => { values[n.key] = pickNutrient(food.foodNutrients, n.fdc); });
  return { fdcId: food.fdcId, description: food.description, dataType: food.dataType, publishedDate: food.publishedDate || food.publicationDate || null, values };
}

export async function getNutrition(fruitKey, env) {
  const key = (env && env.USDA_API_KEY) || "DEMO_KEY";
  const c = await cached("usda:" + fruitKey, 7 * 24 * 3600 * 1000, async () => {
    const url = `${BASE}/foods/search?query=${encodeURIComponent(NUTR.USDA_QUERY[fruitKey])}&dataType=${encodeURIComponent("SR Legacy")}&pageSize=10`;
    const data = await upstream(url, { headers: { "X-Api-Key": key, Accept: "application/json" } });
    const parsed = parseFood(fruitKey, data && data.foods);
    if (!parsed) throw new HttpError(502, "USDA_NO_MATCH", "FoodData Central did not return the expected food entry for this fruit.");
    return parsed;
  });
  const f = c.value;
  return Object.assign({ fruit: fruitKey, basis: "per 100 g edible portion", source: "USDA FoodData Central", sourceUrl: "https://fdc.nal.usda.gov/",
    detailUrl: `https://fdc.nal.usda.gov/food-details/${f.fdcId}/nutrients`,
    note: f.dataType === "SR Legacy" ? "SR Legacy is USDA's final Standard Reference release and is no longer updated; 'published' is the record's original date." : null,
    usingDemoKey: !(env && env.USDA_API_KEY) }, f, { meta: metaFor(c, { source: "USDA FoodData Central" }) });
}
