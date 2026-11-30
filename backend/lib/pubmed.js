// Fruit research: NCBI PubMed E-utilities (esearch + efetch). Public, documented, no key needed at low volume.
import { upstream, cached, metaFor, HttpError, stripTags, truncate, decodeEntities } from "./util.js";

const EU = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const TERMS = {
  apple: `apple[Title] OR apples[Title] OR "Malus domestica"[Title]`, banana: `banana[Title] OR bananas[Title] OR Musa[Title]`,
  orange: `orange[Title] OR oranges[Title] OR "Citrus sinensis"[Title]`, grape: `grape[Title] OR grapes[Title] OR "Vitis vinifera"[Title]`,
  strawberry: `strawberry[Title] OR strawberries[Title] OR Fragaria[Title]`, guava: `guava[Title] OR guavas[Title] OR "Psidium guajava"[Title]`,
  pomegranate: `pomegranate[Title] OR pomegranates[Title] OR "Punica granatum"[Title]`
};
const TOPICS = `(postharvest OR storage OR cultivation OR horticulture OR nutrition OR spoilage OR "food safety" OR yield OR disease)`;
const MONTHS = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };

export function buildTerm(fruit) {
  const f = fruit ? `(${TERMS[fruit]})` : "(" + Object.values(TERMS).map(t => `(${t})`).join(" OR ") + ")";
  return `${f} AND ${TOPICS}`;
}
const first = (b, re) => { const m = b.match(re); return m ? m[1] : ""; };
export function parsePubmedXml(xml) {
  const arts = String(xml).match(/<PubmedArticle[\s>][\s\S]*?<\/PubmedArticle>/g) || [];
  return arts.map(a => {
    const pmid = first(a, /<PMID[^>]*>(\d+)<\/PMID>/);
    const title = stripTags(first(a, /<ArticleTitle[^>]*>([\s\S]*?)<\/ArticleTitle>/));
    const abs = [...a.matchAll(/<AbstractText([^>]*)>([\s\S]*?)<\/AbstractText>/g)].map(m => { const lab = /Label="([^"]+)"/.exec(m[1]); return (lab ? decodeEntities(lab[1]) + ": " : "") + stripTags(m[2]); }).join(" ");
    const journal = stripTags(first(a, /<Journal>[\s\S]*?<Title>([\s\S]*?)<\/Title>/));
    const ad = a.match(/<ArticleDate[^>]*>\s*<Year>(\d{4})<\/Year>\s*<Month>(\d{1,2})<\/Month>\s*<Day>(\d{1,2})<\/Day>/);
    const pd = a.match(/<PubDate>\s*<Year>(\d{4})<\/Year>(?:\s*<Month>([A-Za-z0-9]+)<\/Month>)?(?:\s*<Day>(\d{1,2})<\/Day>)?/);
    let date = null, precision = "day";
    if (ad) date = `${ad[1]}-${ad[2].padStart(2, "0")}-${ad[3].padStart(2, "0")}`;
    else if (pd) { const mo = pd[2] ? (/^\d+$/.test(pd[2]) ? pd[2].padStart(2, "0") : MONTHS[pd[2].slice(0, 3).toLowerCase()]) : null; date = mo ? `${pd[1]}-${mo}${pd[3] ? "-" + pd[3].padStart(2, "0") : ""}` : pd[1]; precision = pd[3] ? "day" : mo ? "month" : "year"; }
    const doi = first(a, /<ArticleId IdType="doi">([^<]+)<\/ArticleId>/);
    if (!pmid || !title) return null;
    return { id: "pmid:" + pmid, title, summary: abs ? truncate(abs, 320) : null, summaryKind: abs ? "PubMed abstract excerpt" : null, publisher: journal || null, date, datePrecision: precision,
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, doi: doi || null, source: "PubMed (U.S. National Library of Medicine)" };
  }).filter(Boolean);
}

export async function getResearch({ fruit, limit }, env) {
  const extra = (env && env.NCBI_API_KEY ? `&api_key=${encodeURIComponent(env.NCBI_API_KEY)}` : "") + `&tool=produce-ai` + (env && env.NCBI_EMAIL ? `&email=${encodeURIComponent(env.NCBI_EMAIL)}` : "");
  const c = await cached(`pubmed:${fruit || "all"}:${limit}`, 6 * 3600 * 1000, async () => {
    const term = buildTerm(fruit);
    const s = await upstream(`${EU}/esearch.fcgi?db=pubmed&retmode=json&retmax=${limit}&sort=pub_date&datetype=pdat&reldate=365&term=${encodeURIComponent(term)}${extra}`);
    const ids = s && s.esearchresult && s.esearchresult.idlist;
    if (!Array.isArray(ids)) throw new HttpError(502, "UPSTREAM_BAD_FORMAT", "PubMed returned an unexpected search response.");
    if (!ids.length) return { items: [], total: Number(s.esearchresult.count) || 0 };
    const xml = await upstream(`${EU}/efetch.fcgi?db=pubmed&retmode=xml&id=${ids.join(",")}${extra}`, { as: "text", maxBytes: 6_000_000 });
    const byId = Object.fromEntries(parsePubmedXml(xml).map(i => [i.id, i]));
    return { items: ids.map(id => byId["pmid:" + id]).filter(Boolean), total: Number(s.esearchresult.count) || ids.length };
  });
  return { items: c.value.items, total: c.value.total, query: { fruit: fruit || null, window: "last 365 days", topics: "postharvest, storage, cultivation, horticulture, nutrition, spoilage, food safety, yield, disease" },
    sources: [{ id: "pubmed", name: "PubMed (NCBI E-utilities)", url: "https://pubmed.ncbi.nlm.nih.gov/", status: "ok", count: c.value.items.length, fetchedAt: c.fetchedAt, cache: c.cache, ageSeconds: c.ageSeconds }],
    notice: "PubMed indexes the scientific literature. Inclusion is not an endorsement of a study's findings, and preprints or limited-quality studies can appear." , meta: metaFor(c) };
}
