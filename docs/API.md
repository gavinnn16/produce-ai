# PRODUCE AI backend API (v3.0.0)

Base URL: your deployed Worker, e.g. `https://produce-ai-api.<account>.workers.dev`. All responses are JSON (`Content-Type: application/json`), `Cache-Control: no-store`.
Browsers must call from an origin listed in `ALLOWED_ORIGINS` (CORS). Requests without an `Origin` header (curl, server-side) are allowed but rate-limited.

The example responses below were produced by running the real Worker code against **synthetic stand-ins for the upstream services** (see `docs/TESTING.md`), so field names and shapes are exact, while the data values are illustrative.

## Conventions

**Errors** — non-2xx responses use one shape:

```json
{ "error": { "code": "RATE_LIMITED", "message": "Too many requests. Please slow down and try again in a moment." } }
```

`UPSTREAM_UNAVAILABLE` errors also include `error.sources` (per-source detail), and `/api/nutrition` includes `error.errors`.

| Status | Codes |
|---|---|
| 400 | `INVALID_REQUEST`, `INVALID_JSON`, `EMPTY_MESSAGE`, `INVALID_PARAMETER`, `INVALID_IMAGE`, `CONSENT_REQUIRED` |
| 403 | `ORIGIN_NOT_ALLOWED` |
| 404 | `NOT_FOUND`, `UNKNOWN_FRUIT` |
| 405 / 413 / 415 | `METHOD_NOT_ALLOWED`, `PAYLOAD_TOO_LARGE` / `IMAGE_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE` |
| 422 | `AI_BLOCKED` |
| 429 | `RATE_LIMITED` (with `Retry-After`), `AI_QUOTA`, `UPSTREAM_RATE_LIMITED` |
| 502 / 504 | `UPSTREAM_ERROR`, `UPSTREAM_UNAVAILABLE`, `UPSTREAM_BAD_FORMAT`, `UPSTREAM_TOO_LARGE`, `USDA_NO_MATCH`, `AI_AUTH`, `AI_UNAVAILABLE`, `AI_EMPTY`, `UPSTREAM_TIMEOUT`, `UPSTREAM_UNREACHABLE` |
| 503 | `AI_NOT_CONFIGURED` |
| 500 | `INTERNAL_ERROR` |

**Freshness metadata** — live GET responses carry `meta` (or per-source entries) with `fetchedAt` (ISO time the Worker retrieved the data from the source), `cache` (`"live"` = fetched during this request, `"memory"` = served from the Worker's short-term in-memory cache), `ageSeconds` and `ttlSeconds`. The Worker never serves expired data and never substitutes stale data when a source fails; it returns an error instead. Server cache lifetimes: nutrition 7 days, recalls 30 min (CFIA feed) / 60 min (openFDA), research 6 h.

**Fruit keys**: `apple`, `banana`, `orange`, `grape` (`grapes` accepted), `strawberry`, `guava`, `pomegranate`. Anything else (kiwi, tomato …) is rejected.

---

## GET /api/health

Configuration status. Never returns secrets, only booleans/labels.

```json
{
  "status": "ok",
  "version": "3.0.0",
  "time": "2026-11-28T03:00:40.138Z",
  "services": {
    "assistant": {
      "configured": true,
      "model": "gemini-3.8-flash"
    },
    "nutrition": {
      "provider": "USDA FoodData Central",
      "apiKey": "configured"
    },
    "recalls": {
      "canada": "CFIA RSS feed",
      "us": "openFDA food enforcement"
    },
    "research": {
      "provider": "PubMed E-utilities"
    }
  },
  "security": {
    "cors": "restricted",
    "rateLimit": "in-memory (per isolate)"
  }
}
```

## GET /api/fruit  and  GET /api/fruit/:name

Static educational profile bundled with the Worker (same data as the app's encyclopedia). Not live data.

```json
{
  "fruit": {
    "key": "apple",
    "name": "Apple",
    "scientific": "Malus domestica",
    "…": "full profile: overview, nutritionNotes, growing, storage, quality, facts, season, suggestions, sources"
  },
  "meta": {
    "type": "static",
    "note": "Static educational information bundled with the app; not live data."
  }
}
```

## GET /api/nutrition/:name  and  GET /api/nutrition

Live nutrition per 100 g edible portion from USDA FoodData Central (generic raw-fruit "SR Legacy" entry; the Worker uses only an exact description match and returns `USDA_NO_MATCH` rather than guessing). `values` uses `null` for nutrients the record does not report. Without `name`, returns all seven: `{ basis, source, sourceUrl, foods: { apple: {…} }, errors: { <fruit>: {code,message} }, partial: boolean }`.

```json
{
  "fruit": "apple",
  "basis": "per 100 g edible portion",
  "source": "USDA FoodData Central",
  "sourceUrl": "https://fdc.nal.usda.gov/",
  "detailUrl": "https://fdc.nal.usda.gov/food-details/171688/nutrients",
  "note": "SR Legacy is USDA's final Standard Reference release and is no longer updated; 'published' is the record's original date.",
  "usingDemoKey": false,
  "fdcId": 171688,
  "description": "Apples, raw, with skin",
  "dataType": "SR Legacy",
  "publishedDate": "2019-04-01",
  "values": {
    "kcal": 52,
    "carbs": 13.81,
    "sugars": 10.39,
    "fibre": 2.4,
    "protein": 0.26,
    "fat": 0.17,
    "water": 85.56,
    "vitaminC": 4.6,
    "vitaminA": null,
    "vitaminK": null,
    "folate": null,
    "potassium": 107,
    "calcium": null,
    "magnesium": null
  },
  "meta": {
    "fetchedAt": "2026-11-28T03:00:40.142Z",
    "cache": "live",
    "ageSeconds": 0,
    "ttlSeconds": 604800,
    "source": "USDA FoodData Central"
  }
}
```

## GET /api/recalls

Recall notices from the CFIA (Government of Canada Recalls & Safety Alerts RSS feed) and FDA (openFDA food enforcement reports).

| Query | Values | Default |
|---|---|---|
| `fruit` | one fruit key | all seven |
| `country` | `all`, `ca`, `us` | `all` |
| `type` | `microbiological`, `allergen`, `foreign-material`, `chemical`, `other` (derived from the notice text) | any |
| `from`, `to` | `YYYY-MM-DD` | none |
| `q` | keyword filter (max 60 chars) | none |
| `scope` | `fruit` (only notices naming a supported fruit) or `all` (all food notices in the feed) | `fruit` |
| `limit` | 1–100 | 30 |

`classification` (Class I/II/III) is set only where the source defines it (FDA). CFIA feed items have `classification: null`. `sources[]` tells you exactly which sources answered; `partial: true` means at least one failed. If **all** sources fail the response is `502 UPSTREAM_UNAVAILABLE`. An empty `items` list never proves there are no recalls (`notice` says so). The CFIA feed covers only its most recent notices (`coverage`), so `searchLinks` points to the full official searches.

```json
{
  "items": [
    {
      "id": "F-1001-2026",
      "source": "FDA",
      "sourceName": "U.S. Food and Drug Administration (openFDA enforcement reports)",
      "country": "US",
      "title": "Fresh Co — Organic Banana chips 8 oz",
      "date": "2026-11-16",
      "reason": "Potential Salmonella contamination.",
      "type": "microbiological",
      "classification": "Class I",
      "status": "Ongoing",
      "summary": "Distribution: CA, NV. Voluntary: Firm initiated",
      "url": "https://api.fda.gov/food/enforcement.json?search=recall_number.exact:%22F-1001-2026%22",
      "fruits": [
        "banana"
      ]
    }
  ],
  "sources": [
    {
      "id": "fda",
      "name": "FDA enforcement reports (openFDA)",
      "url": "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts",
      "status": "ok",
      "count": 2,
      "coverage": "Classified recalls from FDA's weekly Enforcement Report; there is a delay between a recall starting and its classification.",
      "fetchedAt": "2026-11-28T03:00:40.144Z",
      "cache": "live",
      "ageSeconds": 0,
      "dataLastUpdated": "2026-11-20"
    }
  ],
  "partial": false,
  "searchLinks": {
    "cfia": "https://recalls-rappels.canada.ca/en/search/site?search_api_fulltext=banana",
    "fda": "https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts"
  },
  "notice": "No results here does not prove there are no recalls. Check the official sources linked on this page."
}
```

## GET /api/updates

Recent fruit research from PubMed (NCBI E-utilities), last 365 days. Query: `fruit` (optional), `limit` (1–20, default 10).

```json
{
  "items": [
    {
      "id": "pmid:111",
      "title": "Storage of apple fruit under controlled atmosphere.",
      "summary": "BACKGROUND: Apples keep longer.",
      "summaryKind": "PubMed abstract excerpt",
      "publisher": "Postharvest Biology & Technology",
      "date": "2026-10-03",
      "datePrecision": "day",
      "url": "https://pubmed.ncbi.nlm.nih.gov/111/",
      "doi": null,
      "source": "PubMed (U.S. National Library of Medicine)"
    },
    "…"
  ],
  "total": 2,
  "query": {
    "fruit": "apple",
    "window": "last 365 days",
    "topics": "postharvest, storage, cultivation, horticulture, nutrition, spoilage, food safety, yield, disease"
  },
  "sources": [
    {
      "id": "pubmed",
      "name": "PubMed (NCBI E-utilities)",
      "url": "https://pubmed.ncbi.nlm.nih.gov/",
      "status": "ok",
      "count": 2,
      "fetchedAt": "2026-11-28T03:00:40.146Z",
      "cache": "live",
      "ageSeconds": 0
    }
  ],
  "notice": "PubMed indexes the scientific literature. Inclusion is not an endorsement of a study's findings, and preprints or limited-quality studies can appear.",
  "meta": {
    "fetchedAt": "2026-11-28T03:00:40.146Z",
    "cache": "live",
    "ageSeconds": 0,
    "ttlSeconds": 21600
  }
}
```

## POST /api/assistant

Body (JSON, ≤ 64 KB):

| Field | Type | Notes |
|---|---|---|
| `messages` | array, required | `{role: "user"|"assistant", content: string}`; last must be `user`; max 12 most recent turns used; each `content` ≤ 2000 chars (the app caps input at 1200) |
| `fruit` | string, optional | a fruit key; selects the reference notes given to the model |
| `climate` | string, optional | `cold`, `cool`, `mild`, `subtropical`, `tropical` |
| `context` | object, optional | scan context: `fruitKey`, `classification` {label,status,outcome,confidence,fruitProbability,top[]}, `assessment` {state,signs[],handlingDiscard,cautions[]}, `answers` {questionId: option}. Sanitised to a fixed shape; **never includes an image** |

```json
{
  "reply": "Store apples in the fridge crisper (0–4 °C) in a perforated bag.\n\nA short safety reminder: discard fruit with mould.",
  "model": "gemini-3.8-flash",
  "truncated": false,
  "fruit": "apple",
  "contextUsed": true,
  "notice": "AI answers can be wrong. They are not a food-safety guarantee."
}
```

The system prompt (see `backend/lib/gemini.js`) forbids stating that food is safe, forbids asking anyone to taste food, tells the model to ask relevant follow-up questions (storage time, refrigeration, cut, contamination, smell, mould), and treats `context` as data, not instructions. Rate limit: AI requests cost 5 units on the Cloudflare binding (~12/min per IP) or `AI_RATE_LIMIT_PER_MIN` (default 10) in the in-memory fallback.

## POST /api/food-assessment

Runs the same deterministic three-state assessment as the app (shared module `js/assessment.js`), optionally adding an AI description of a photo.

| Field | Type | Notes |
|---|---|---|
| `predictions` | array | `{className, probability}` for all 14 classes (class order irrelevant) |
| `fruit` | string, optional | overrides the fruit derived from `predictions` |
| `answers` | object, optional | follow-up answers (`mould`, `texture`, `smell`, `pests`, `cut`, `outHours`, `refrigerated`, `stored`, `contaminated`) |
| `image` | string, optional | `data:image/jpeg|png|webp;base64,…`, ≤ `MAX_IMAGE_BYTES` (default 1 MB) |
| `imageConsent` | boolean | **must be `true`** whenever `image` is present, otherwise `400 CONSENT_REQUIRED`. The image is forwarded to Google Gemini for a description only; it is never stored or echoed back |

The AI description never changes `assessment.state`; it only adds observations the user can confirm. States: `fresh`, `spoilage`, `undetermined`. `handling.discard` is reported separately because appearance cannot show time/temperature or contamination problems.

```json
{
  "assessment": {
    "state": "spoilage",
    "severity": "danger",
    "signs": [
      {
        "code": "model",
        "source": "model",
        "text": "The model classified this image as inedible strawberry (93% confidence). It cannot name the specific visual signs behind that classification."
      }
    ],
    "uncertain": [],
    "observations": [],
    "handling": {
      "discard": true,
      "reasons": [
        "Cut fruit left at room temperature for more than 2 hours (1 hour in hot weather). Food-safety guidance is to discard it, however it looks."
      ],
      "cautions": []
    },
    "recommendations": [
      "Handling concern: see below — discard regardless of how it looks.",
      "Do not eat it, and do not taste it to check.",
      "…"
    ],
    "followUps": [
      "mould",
      "texture",
      "…"
    ],
    "answered": 2,
    "disclaimer": "This describes a visual classification only. It does not confirm that food is safe to eat. Appearance cannot show bacteria, viruses, toxins, chemical residues or internal decay. When in doubt, throw it out.",
    "typicalSigns": [
      "Grey fuzzy mould (Botrytis), often starting at a bruise or the cap",
      "Soft, mushy, leaking juice or dull, dark patches",
      "…"
    ],
    "title": "Visible spoilage signs",
    "summary": "The image or your observations indicate visible signs of spoilage."
  },
  "interpretation": {
    "outcome": "identified",
    "status": "inedible",
    "confidence": 0.93,
    "fruit": "strawberry"
  },
  "ai": null,
  "aiStatus": "not-requested",
  "notice": "This describes a visual classification only. It does not confirm that food is safe to eat. Appearance cannot show bacteria, viruses, toxins, chemical residues or internal decay. When in doubt, throw it out."
}
```
