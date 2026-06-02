#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const [inputPath, outputDirArg] = process.argv.slice(2);

if (!inputPath || !outputDirArg) {
  console.error("Usage: node scripts/render-xhs-cards.mjs <cards.json> <output-dir>");
  process.exit(1);
}

const root = process.cwd();
const outputDir = path.resolve(root, outputDirArg);
const data = JSON.parse(await fs.readFile(path.resolve(root, inputPath), "utf8"));
const brand = {
  author: "@刘铁柱",
  series: "内容复盘",
  ...(data.brand || {})
};
const cards = data.cards || [];

if (!Array.isArray(cards) || cards.length === 0) {
  throw new Error("cards.json must contain a non-empty cards array.");
}

await fs.mkdir(outputDir, { recursive: true });

const html = renderDocument(cards, brand);
const htmlPath = path.join(outputDir, "final-preview.html");
await fs.writeFile(htmlPath, html, "utf8");

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({
  viewport: { width: 1400, height: 2000 },
  deviceScaleFactor: 1
});

await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
await page.locator(".canvas > .card").first().waitFor();

const renderedCards = page.locator(".canvas > .card");
const count = await renderedCards.count();
if (count !== cards.length) {
  throw new Error(`Expected ${cards.length} cards, rendered ${count}.`);
}

for (let index = 0; index < count; index += 1) {
  const suffix = String(index + 1).padStart(2, "0");
  await renderedCards.nth(index).screenshot({ path: path.join(outputDir, `final-${suffix}.png`) });
  await renderedCards.nth(index).screenshot({ path: path.join(outputDir, `${suffix}.png`) });
}

const imageUrls = Array.from({ length: count }, (_, index) => {
  const suffix = String(index + 1).padStart(2, "0");
  return pathToFileURL(path.join(outputDir, `final-${suffix}.png`)).href;
});
const rows = Math.ceil(count / 3);
const overviewHeight = rows * 510 + Math.max(0, rows - 1) * 24 + 56;
const overviewHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;padding:38px;background:linear-gradient(180deg,#d8d0c4,#cfc5b8);font-family:-apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}.overview{display:grid;grid-template-columns:repeat(3,360px);gap:24px;padding:28px;border-radius:28px;background:rgba(255,255,255,.42);box-shadow:0 24px 68px rgba(30,24,20,.16)}img{width:360px;height:510px;display:block;border-radius:12px;box-shadow:0 12px 32px rgba(30,24,20,.14)}
</style></head><body><main class="overview">${imageUrls.map((src, index) => `<img src="${src}" alt="page ${index + 1}">`).join("")}</main></body></html>`;

await page.setViewportSize({ width: 1240, height: overviewHeight + 76 });
await page.setContent(overviewHtml, { waitUntil: "load" });
await page.locator(".overview img").first().waitFor();
await page.evaluate(async () => Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => undefined))));
await page.locator(".overview").screenshot({ path: path.join(outputDir, "final-overview.png") });
await page.locator(".overview").screenshot({ path: path.join(outputDir, "overview.png") });

await browser.close();

console.log(`Rendered ${count} cards to ${outputDir}`);

function renderDocument(cardData, brandData) {
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>XHS Card Template Preview</title>
    <style>${css()}</style>
  </head>
  <body>
    <main class="canvas">
      ${cardData.map((card, index) => renderCard(card, index, brandData)).join("\n")}
    </main>
  </body>
</html>`;
}

function renderCard(card, index, brandData) {
  const cardType = card.type || "generic";
  const body = renderCardBody(cardType, card);
  return `<section class="card ${escapeAttr(cardType)}">
    <div class="${cardType === "cover" ? "hero" : "content"}">
      ${body}
    </div>
    ${renderFooter(card, index, brandData)}
  </section>`;
}

function renderCardBody(type, card) {
  if (type === "cover") return renderCover(card);
  if (type === "two-column") return renderTwoColumn(card);
  if (type === "diagnosis") return renderDiagnosis(card);
  if (type === "flow") return renderFlow(card);
  if (type === "case") return renderCase(card);
  if (type === "rewrite") return renderRewrite(card);
  return renderGeneric(card);
}

function renderHeading(card, className = "") {
  return `<h1 class="${className}">${renderLines(card.title)}</h1>${card.subtitle ? `<p class="subtitle">${escapeHtml(card.subtitle)}</p>` : ""}`;
}

function renderCover(card) {
  const panels = (card.panels || []).slice(0, 2).map((panel) => `
    <div class="panel-block">
      <div>
        <div class="label">${escapeHtml(panel.label || "")}</div>
        <div class="panel-title">${renderLines(panel.title)}</div>
      </div>
      ${renderDotList(panel.items, "panel-list")}
    </div>`).join("");
  const miniCards = (card.miniCards || []).slice(0, 3).map((mini) => `
    <div class="mini-card ${mini.accent ? "accent" : ""}">
      <div class="mini-label">${escapeHtml(mini.label || "")}</div>
      <div class="mini-value">${renderLines(mini.value)}</div>
    </div>`).join("");
  return `${renderHeading(card)}
    <div class="highlight-panel">${panels}</div>
    <div class="mini-row">${miniCards}</div>`;
}

function renderTwoColumn(card) {
  const columns = (card.columns || []).slice(0, 2).map((column) => `
    <article class="input-card ${column.accent ? "accent" : ""}">
      <div class="label">${escapeHtml(column.label || "")}</div>
      <h2 class="card-title">${renderLines(column.title)}</h2>
      ${column.body ? `<p class="card-copy">${escapeHtml(column.body)}</p>` : ""}
      ${renderDotList(column.items, "list")}
    </article>`).join("");
  return `${renderHeading(card)}
    <div class="input-grid">${columns}</div>
    ${renderNote(card.note)}`;
}

function renderDiagnosis(card) {
  const feature = card.feature || {};
  const symptoms = (card.symptoms || []).slice(0, 2).map((symptom) => `
    <article class="symptom-card">
      <div class="metric">${renderLines(symptom.metric)}</div>
      <p>${escapeHtml(symptom.text || "")}</p>
    </article>`).join("");
  const chips = (feature.chips || []).map((chip) => `<span class="chip">${escapeHtml(chip)}</span>`).join("");
  return `${renderHeading(card)}
    <div class="symptom-feature">
      <div>
        <div class="label">${escapeHtml(feature.label || "")}</div>
        <div class="metric">${renderLines(feature.metric)}</div>
      </div>
      <div>
        <div class="diagnosis-pill">${escapeHtml(feature.pill || "")}</div>
        <p class="meaning">${escapeHtml(feature.text || "")}</p>
        <div class="chip-row">${chips}</div>
      </div>
    </div>
    <div class="symptom-grid">${symptoms}</div>
    ${renderNote(card.note, true)}`;
}

function renderFlow(card) {
  const steps = (card.steps || []).slice(0, 5).map((step) => `
    <div class="flow-row ${step.accent ? "accent" : ""}">
      <div class="flow-step">${escapeHtml(step.step || "")}</div>
      <div>
        <p class="flow-title">${escapeHtml(step.title || "")}</p>
        <p class="flow-copy">${escapeHtml(step.body || "")}</p>
      </div>
    </div>`).join("");
  return `${renderHeading(card)}
    <div class="flow-panel">${steps}</div>
    ${renderNote(card.note, true)}`;
}

function renderCase(card) {
  const rows = (card.rows || []).slice(0, 5).map((row) => `
    <div class="run-row ${row.accent ? "accent" : ""}">
      <div class="run-key">${escapeHtml(row.key || "")}</div>
      <div>
        <p class="run-result">${escapeHtml(row.result || "")}</p>
        <p class="run-copy">${escapeHtml(row.copy || "")}</p>
      </div>
    </div>`).join("");
  return `${renderHeading(card)}
    <div class="run-case">
      <div class="label">${escapeHtml(card.caseLabel || "旧帖")}</div>
      <div class="run-case-title">${escapeHtml(card.caseTitle || "")}</div>
    </div>
    <div class="run-panel">${rows}</div>`;
}

function renderRewrite(card) {
  const headline = card.headlineBox || {};
  const directions = (card.directions || []).slice(0, 2).map((direction) => `
    <article class="direction-card ${direction.accent ? "accent" : ""}">
      <div class="label">${escapeHtml(direction.label || "")}</div>
      ${direction.title ? `<div class="direction-title">${renderLines(direction.title)}</div>` : ""}
      ${direction.body ? `<p>${escapeHtml(direction.body)}</p>` : ""}
      ${renderPlainList(direction.items)}
    </article>`).join("");
  const actions = (card.actions || []).slice(0, 2).map((action) => `
    <article class="action-box ${action.accent ? "accent" : ""}">
      <div class="label">${escapeHtml(action.label || "")}</div>
      <p>${escapeHtml(action.body || "")}</p>
    </article>`).join("");
  return `${renderHeading(card)}
    <div class="rewrite-panel">
      <div class="label">${escapeHtml(headline.label || "")}</div>
      <div class="rewrite-title">${renderLines(headline.title)}</div>
    </div>
    <div class="direction-grid">${directions}</div>
    <div class="action-strip">${actions}</div>
    ${renderClosing(card.closing, card.searchPhrase)}`;
}

function renderGeneric(card) {
  const sections = (card.sections || []).slice(0, 4).map((section) => `
    <article class="input-card ${section.accent ? "accent" : ""}">
      <div class="label">${escapeHtml(section.label || "")}</div>
      <h2 class="card-title">${renderLines(section.title)}</h2>
      ${section.body ? `<p class="card-copy">${escapeHtml(section.body)}</p>` : ""}
      ${renderDotList(section.items, "list")}
    </article>`).join("");
  return `${renderHeading(card)}<div class="input-grid">${sections}</div>${renderNote(card.note)}`;
}

function renderFooter(card, index, brandData) {
  const series = card.footer || brandData.series;
  const pageNumber = String(index + 1).padStart(2, "0");
  return `<div class="footer">
    <div>${escapeHtml(brandData.author)}</div>
    <div class="rule"></div>
    <div>${escapeHtml(series)} / ${pageNumber}</div>
  </div>`;
}

function renderNote(note, compact = false) {
  if (!note) return "";
  return `<div class="note ${compact ? "compact" : ""}">
    ${note.strong ? `<strong>${escapeHtml(note.strong)}</strong>` : ""}
    ${escapeHtml(note.text || "")}
  </div>`;
}

function renderClosing(closing, searchPhrase) {
  if (!closing && !searchPhrase) return "";
  return `<div class="closing-box final-target">
    ${closing?.strong ? `<strong>${escapeHtml(closing.strong)}</strong>` : ""}
    ${escapeHtml(closing?.text || "")}
    ${searchPhrase ? `<div class="resource-link"><span>搜索</span><b>${escapeHtml(searchPhrase)}</b></div>` : ""}
  </div>`;
}

function renderDotList(items, className) {
  if (!items?.length) return "";
  return `<ul class="${className}">${items.map((item) => `<li><span class="dot"></span>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function renderPlainList(items) {
  if (!items?.length) return "";
  return `<ul class="rewrite-list">${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function renderLines(value) {
  if (Array.isArray(value)) return value.map((line) => escapeHtml(line)).join("<br>");
  return escapeHtml(value || "");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(value) {
  return String(value).replace(/[^a-z0-9_-]/gi, "");
}

function css() {
  return `
:root {
  --paper: #fcfbf8;
  --ink: #17171b;
  --muted: #85838c;
  --accent: #347fc4;
  --accent-soft: #ddeffd;
  --accent-pale: #f5fafe;
  --line: rgba(23, 23, 27, 0.1);
  --shadow: rgba(30, 24, 20, 0.12);
}
* { box-sizing: border-box; }
html, body {
  margin: 0;
  min-height: 100%;
  background:
    radial-gradient(circle at top, rgba(255,255,255,.5), transparent 42%),
    linear-gradient(180deg, #d8d0c4 0%, #cfc5b8 100%);
  color: var(--ink);
  font-family: "Hiragino Sans GB", "PingFang SC", "Noto Sans SC", sans-serif;
  -webkit-font-smoothing: antialiased;
}
body { padding: 56px 0 108px; }
.canvas { display: grid; justify-items: center; gap: 48px; }
.card {
  position: relative;
  width: 1080px;
  height: 1530px;
  overflow: hidden;
  border-radius: 22px;
  padding: 94px 98px 88px;
  background:
    radial-gradient(circle at top left, rgba(255,255,255,.78), transparent 32%),
    radial-gradient(circle at bottom right, rgba(107,90,72,.06), transparent 34%),
    var(--paper);
  border: 1px solid rgba(30,24,20,.07);
  box-shadow: 0 28px 68px var(--shadow), 0 4px 18px rgba(30,24,20,.05);
}
.card::after {
  content: "";
  position: absolute;
  inset: 18px;
  border: 1px solid rgba(255,255,255,.48);
  border-radius: 16px;
  pointer-events: none;
}
.content, .hero { position: relative; z-index: 1; margin-top: 54px; }
.hero { margin-top: 58px; }
h1 {
  margin: 0;
  max-width: 810px;
  font-family: "Songti SC", "STSong", "Noto Serif SC", serif;
  font-size: 88px;
  line-height: 1.04;
  font-weight: 700;
}
.cover h1 { max-width: 780px; font-size: 112px; line-height: .96; }
.subtitle {
  margin: 30px 0 0;
  max-width: 800px;
  font-size: 30px;
  line-height: 1.55;
  color: var(--muted);
}
.cover .subtitle { margin-top: 34px; font-size: 31px; }
.label, .mini-label {
  font-size: 18px;
  letter-spacing: .18em;
  color: var(--muted);
}
.highlight-panel, .symptom-feature, .run-case, .rewrite-panel, .closing-box {
  border: 1px solid rgba(52,127,196,.42);
  background:
    radial-gradient(circle at 18% 18%, rgba(255,255,255,.76), transparent 34%),
    linear-gradient(180deg, var(--accent-soft), var(--accent-pale));
  box-shadow: inset 0 1px 0 rgba(255,255,255,.72), 0 22px 48px rgba(107,90,72,.1);
}
.highlight-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 22px;
  margin-top: 82px;
  padding: 36px;
  min-height: 370px;
  border-radius: 34px;
}
.panel-block, .mini-card, .input-card, .symptom-card, .flow-panel, .direction-card, .action-box, .note, .run-panel {
  border: 1px solid rgba(30,24,20,.08);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.66), 0 16px 34px rgba(107,90,72,.05);
}
.panel-block {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 298px;
  padding: 28px;
  border-radius: 24px;
  background: rgba(255,255,255,.46);
}
.panel-title, .card-title, .metric, .flow-title, .run-result, .run-case-title, .rewrite-title, .direction-title {
  font-family: "Songti SC", "STSong", "Noto Serif SC", serif;
  font-weight: 700;
}
.panel-title { margin: 22px 0 0; font-size: 50px; line-height: 1.08; }
.panel-list, .list { margin: 0; padding: 0; list-style: none; display: grid; }
.panel-list { gap: 14px; margin-top: 26px; }
.panel-list li, .list li { display: flex; align-items: center; gap: 12px; font-size: 27px; line-height: 1.35; color: rgba(23,23,27,.86); }
.dot { width: 12px; height: 12px; border-radius: 999px; background: var(--accent); flex: 0 0 auto; }
.mini-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 42px; }
.mini-card {
  min-height: 170px;
  padding: 22px;
  border-radius: 24px;
  background: rgba(255,255,255,.5);
}
.mini-card.accent, .input-card.accent, .direction-card.accent, .action-box.accent {
  border-color: rgba(52,127,196,.38);
  background: linear-gradient(180deg, rgba(221,239,253,.62), rgba(245,250,254,.62));
}
.mini-value {
  margin-top: 16px;
  font-family: "Songti SC", "STSong", "Noto Serif SC", serif;
  font-size: 38px;
  line-height: 1.12;
}
.input-grid, .direction-grid, .action-strip {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 22px;
}
.input-grid { margin-top: 78px; }
.direction-grid { margin-top: 18px; gap: 16px; }
.action-strip { margin-top: 18px; gap: 16px; }
.input-card {
  min-height: 520px;
  padding: 34px;
  border-radius: 30px;
  background: linear-gradient(180deg, rgba(255,255,255,.64), rgba(255,255,255,.28)), rgba(255,255,255,.34);
}
.card-title { margin: 26px 0 0; font-size: 58px; line-height: 1.08; }
.card-copy { margin: 24px 0 0; font-size: 27px; line-height: 1.55; color: rgba(23,23,27,.72); }
.list { gap: 18px; margin-top: 36px; }
.list li { align-items: flex-start; gap: 14px; font-size: 28px; line-height: 1.38; }
.list .dot { margin-top: 13px; }
.note {
  margin-top: 44px;
  padding: 30px 34px;
  border-radius: 26px;
  background: rgba(255,255,255,.42);
  font-size: 30px;
  line-height: 1.48;
  color: rgba(23,23,27,.8);
}
.note strong, .closing-box strong { font-family: "Songti SC", "STSong", "Noto Serif SC", serif; font-size: 36px; font-weight: 700; }
.note.compact { margin-top: 28px; padding: 22px 30px; font-size: 27px; line-height: 1.4; }
.note.compact strong { font-size: 32px; }
.symptom-feature {
  display: grid;
  grid-template-columns: .92fr 1fr;
  gap: 32px;
  margin-top: 58px;
  min-height: 322px;
  padding: 36px;
  border-radius: 34px;
}
.metric { margin-top: 24px; font-size: 74px; line-height: 1; letter-spacing: -.04em; }
.diagnosis-pill {
  display: inline-flex;
  padding: 18px 22px 16px;
  border-radius: 18px;
  border: 1px solid rgba(52,127,196,.38);
  background: rgba(255,255,255,.5);
  font-family: "Songti SC", "STSong", "Noto Serif SC", serif;
  font-size: 43px;
  line-height: 1;
}
.meaning { margin: 28px 0 0; font-size: 31px; line-height: 1.5; color: rgba(23,23,27,.75); }
.chip-row { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 20px; }
.chip { padding: 10px 15px; border-radius: 999px; background: rgba(52,127,196,.16); color: rgba(23,23,27,.76); font-size: 23px; }
.symptom-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-top: 22px; }
.symptom-card { min-height: 212px; padding: 28px; border-radius: 28px; background: rgba(255,255,255,.42); }
.symptom-card .metric { margin: 0; font-size: 48px; line-height: 1.1; }
.symptom-card p { margin: 18px 0 0; font-size: 26px; line-height: 1.45; color: rgba(23,23,27,.72); }
.flow-panel {
  display: grid;
  gap: 12px;
  margin-top: 64px;
  padding: 28px;
  border-radius: 34px;
  background: rgba(255,255,255,.38);
}
.flow-row {
  display: grid;
  grid-template-columns: 112px 1fr;
  gap: 24px;
  align-items: center;
  min-height: 98px;
  padding: 18px 22px;
  border-radius: 22px;
  background: rgba(255,255,255,.45);
  border: 1px solid rgba(30,24,20,.06);
}
.flow-row.accent, .run-row.accent {
  background: linear-gradient(180deg, rgba(221,239,253,.68), rgba(245,250,254,.68));
  border-color: rgba(52,127,196,.34);
}
.flow-step, .run-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 52px;
  border-radius: 999px;
  background: rgba(23,23,27,.06);
  color: rgba(23,23,27,.64);
  font-size: 23px;
}
.flow-title { margin: 0; font-size: 41px; line-height: 1.12; }
.flow-copy { margin: 8px 0 0; font-size: 25px; line-height: 1.42; color: rgba(23,23,27,.68); }
.run-case {
  margin-top: 48px;
  padding: 28px 32px;
  border-radius: 28px;
}
.run-case-title { margin-top: 14px; font-size: 43px; line-height: 1.15; }
.run-panel {
  display: grid;
  gap: 10px;
  margin-top: 18px;
  padding: 20px;
  border-radius: 30px;
  background: rgba(255,255,255,.34);
}
.run-row {
  display: grid;
  grid-template-columns: 138px 1fr;
  gap: 20px;
  align-items: center;
  min-height: 96px;
  padding: 16px 18px;
  border-radius: 22px;
  border: 1px solid rgba(30,24,20,.06);
  background: rgba(255,255,255,.46);
}
.run-result { margin: 0; font-size: 34px; line-height: 1.12; }
.run-copy { margin: 7px 0 0; font-size: 23px; line-height: 1.35; color: rgba(23,23,27,.68); }
.rewrite-panel { margin-top: 48px; padding: 30px 34px; border-radius: 34px; }
.rewrite-title { margin-top: 18px; font-size: 46px; line-height: 1.12; }
.direction-card {
  min-height: 234px;
  padding: 24px;
  border-radius: 26px;
  background: rgba(255,255,255,.42);
}
.direction-title { margin-top: 16px; font-size: 38px; line-height: 1.1; }
.direction-card p { margin: 14px 0 0; font-size: 24px; line-height: 1.35; color: rgba(23,23,27,.72); }
.rewrite-list { display: grid; gap: 10px; margin: 18px 0 0; padding: 0; list-style: none; }
.rewrite-list li { padding: 11px 14px; border-radius: 16px; background: rgba(255,255,255,.46); font-size: 23px; line-height: 1.25; }
.action-box {
  min-height: 138px;
  padding: 22px;
  border-radius: 24px;
  border: 1px solid rgba(30,24,20,.08);
  background: rgba(255,255,255,.42);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.66), 0 14px 28px rgba(107,90,72,.05);
}
.action-box p { margin: 14px 0 0; font-size: 24px; line-height: 1.35; color: rgba(23,23,27,.72); }
.closing-box {
  margin-top: 28px;
  padding: 24px 30px;
  border-radius: 30px;
  font-size: 28px;
  line-height: 1.42;
}
.resource-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-top: 18px;
  padding: 16px 18px;
  border-radius: 20px;
  border: 1px solid rgba(52,127,196,.28);
  background: rgba(255,255,255,.46);
}
.resource-link span { color: rgba(23,23,27,.58); font-size: 22px; letter-spacing: .16em; }
.resource-link b { color: rgba(23,23,27,.86); font-size: 28px; font-weight: 700; letter-spacing: -.01em; }
.footer {
  position: absolute;
  left: 98px;
  right: 98px;
  bottom: 72px;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 28px;
  color: var(--muted);
  font-size: 20px;
}
.rule { flex: 1; height: 1px; background: rgba(107,90,72,.25); }
`;
}
