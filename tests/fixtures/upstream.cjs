// SYNTHETIC upstream fixtures for e2e tests (shapes follow public API docs; openFDA field names confirmed from real records).
const usdaFood = (desc, nutrients, id) => ({ fdcId: id || 171688, description: desc, dataType: "SR Legacy", publishedDate: "2019-04-01", foodNutrients: nutrients.map(([i, value]) => ({ nutrientId: i, value })) });
const N = { apple: [[1008, 52], [1003, 0.26], [1004, 0.17], [1005, 13.81], [2000, 10.39], [1079, 2.4], [1051, 85.56], [1162, 4.6], [1092, 107]] };
const DESC = { apple: "Apples, raw, with skin", banana: "Bananas, raw", orange: "Oranges, raw, all commercial varieties", grape: "Grapes, red or green (European type, such as Thompson seedless), raw", strawberry: "Strawberries, raw", guava: "Guavas, common, raw", pomegranate: "Pomegranates, raw" };
const nutrients = k => N[k] || [[1008, 40 + k.length], [1003, 1], [1004, 0.5], [1005, 10], [2000, 6], [1079, 2], [1051, 85], [1162, 20], [1092, 200]];
const rss = items => `<?xml version="1.0"?><rss version="2.0"><channel><title>t</title>${items.map(i => `<item><title>${i.t}</title><link>${i.l}</link><pubDate>${i.d}</pubDate><description><![CDATA[${i.s || ""}]]></description></item>`).join("")}</channel></rss>`;
const d = n => new Date(Date.now() - n * 86400000).toUTCString(), ymd = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10).replace(/-/g, "");
module.exports = {
  usdaFood, DESC, nutrients,
  FEED: rss([{ t: "Smith brand fresh strawberries recalled due to Hepatitis A", l: "https://recalls-rappels.canada.ca/en/alert-recall/smith-strawberries", d: d(8), s: "Check to see if you have recalled strawberries." },
    { t: "Brand X peanut cookies recalled due to undeclared milk", l: "https://recalls-rappels.canada.ca/en/alert-recall/cookies", d: d(10) },
    { t: "Green grapes recalled due to pieces of metal", l: "https://recalls-rappels.canada.ca/en/alert-recall/grapes", d: d(40) }]),
  FDA: { meta: { last_updated: "2026-11-20" }, results: [
    { recall_number: "F-1001-2026", recalling_firm: "Fresh Co", product_description: "Organic Banana chips 8 oz", reason_for_recall: "Potential Salmonella contamination.", classification: "Class I", status: "Ongoing", report_date: ymd(12), distribution_pattern: "CA, NV", voluntary_mandated: "Voluntary: Firm initiated" },
    { recall_number: "F-1002-2026", recalling_firm: "Berry Inc", product_description: "Apple slices tray", reason_for_recall: "Possible Listeria monocytogenes", classification: "Class II", status: "Terminated", report_date: ymd(70), distribution_pattern: "Nationwide" }] },
  ESEARCH: { esearchresult: { count: "2", idlist: ["111", "222"] } },
  EFETCH: `<PubmedArticleSet><PubmedArticle><MedlineCitation><PMID Version="1">111</PMID><Article><Journal><Title>Postharvest Biology &amp; Technology</Title></Journal><ArticleTitle>Storage of apple fruit under controlled atmosphere.</ArticleTitle><Abstract><AbstractText Label="BACKGROUND">Apples keep longer.</AbstractText></Abstract><ArticleDate DateType="Electronic"><Year>2026</Year><Month>10</Month><Day>03</Day></ArticleDate></Article></MedlineCitation></PubmedArticle><PubmedArticle><MedlineCitation><PMID>222</PMID><Article><Journal><Title>Journal B</Title><JournalIssue><PubDate><Year>2026</Year><Month>Sep</Month></PubDate></JournalIssue></Journal><ArticleTitle>Guava anthracnose.</ArticleTitle></Article></MedlineCitation></PubmedArticle></PubmedArticleSet>`
};
