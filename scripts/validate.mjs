import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "_site");
const [config, lines, guides, resources] = await Promise.all([
  readJson("site.config.json"),
  readJson("data/lines.json"),
  readJson("data/guides.json"),
  readJson("data/resources.json")
]);

const failures = [];
const notes = [];

check(config.swiperinoUrl === "https://swiperino.com/", "Swiperino must use its clean canonical homepage URL.");
check(/^https:\/\/swiperino\.com\/\?utm_source=tinderpickuplines\.com&utm_medium=referral&utm_campaign=pickup_line_lab$/.test(config.swiperinoCampaignUrl), "Swiperino campaign URL must retain the expected attribution parameters.");

check(lines.length === 100, `Expected 100 lines; found ${lines.length}.`);
check(new Set(lines.map((line) => line.id)).size === lines.length, "Pickup-line IDs must be unique.");

const allowedCategories = new Set(["funny", "cute", "cheesy", "clever", "nerdy", "bold"]);
const allowedSituations = new Set(["dating-apps", "texting", "in-person"]);

for (const line of lines) {
  check(/^[a-z]+-\d{2}$/.test(line.id), `Line ${line.id} has an invalid stable ID.`);
  check(typeof line.text === "string" && line.text.length >= 24, `Line ${line.id} needs substantive text.`);
  check(allowedCategories.has(line.category), `Line ${line.id} has an invalid category.`);
  check(Array.isArray(line.situations) && line.situations.length > 0, `Line ${line.id} needs at least one situation.`);
  check(line.situations.every((situation) => allowedSituations.has(situation)), `Line ${line.id} has an invalid situation.`);
  check(Number.isInteger(line.boldness) && line.boldness >= 1 && line.boldness <= 5, `Line ${line.id} has an invalid boldness rating.`);
  check(Number.isInteger(line.cringe) && line.cringe >= 1 && line.cringe <= 5, `Line ${line.id} has an invalid cringe rating.`);
  check(typeof line.note === "string" && line.note.length >= 30, `Line ${line.id} needs an editorial note.`);
  check(typeof line.followup === "string" && line.followup.length >= 12, `Line ${line.id} needs a follow-up.`);
}

for (const category of allowedCategories) {
  check(lines.filter((line) => line.category === category).length >= 15, `Category ${category} needs at least 15 lines.`);
}

for (const situation of allowedSituations) {
  check(lines.filter((line) => line.situations.includes(situation)).length >= 30, `Situation ${situation} needs at least 30 lines.`);
}

check(guides.length === 3, `Expected exactly three launch guides; found ${guides.length}.`);
for (const guide of guides) {
  check(guide.sections?.length >= 5, `Guide ${guide.slug} needs at least five meaningful sections.`);
  const wordCount = guide.sections.flatMap((section) => [...section.paragraphs, ...(section.bullets || [])]).join(" ").split(/\s+/).length;
  check(wordCount >= 500, `Guide ${guide.slug} is too thin at ${wordCount} words.`);
}

check(resources.length >= 20, `Expected at least 20 annotated resources; found ${resources.length}.`);
check(new Set(resources.map((resource) => resource.group)).size >= 5, "Resources need at least five useful groups.");
check(new Set(resources.map((resource) => resource.url)).size === resources.length, "Resource URLs must be unique.");
for (const resource of resources) {
  check(/^https:\/\//.test(resource.url), `Resource ${resource.title} must use HTTPS.`);
  check(resource.description.length >= 60, `Resource ${resource.title} needs a useful annotation.`);
}

const requiredFiles = [
  "index.html",
  "pickup-lines/index.html",
  ...[...allowedCategories].map((category) => `pickup-lines/${category}/index.html`),
  ...[...allowedSituations].map((situation) => `situations/${situation}/index.html`),
  "guides/index.html",
  ...guides.map((guide) => `guides/${guide.slug}/index.html`),
  "resources/index.html",
  "about/index.html",
  "editorial-policy/index.html",
  "submit/index.html",
  "privacy/index.html",
  "404.html",
  "assets/site.css",
  "assets/site.js",
  "assets/og-card.png",
  "sitemap.xml",
  "robots.txt",
  ".nojekyll"
];

for (const file of requiredFiles) {
  try {
    await access(path.join(output, file));
  } catch {
    failures.push(`Missing required build artifact: ${file}`);
  }
}

const htmlFiles = (await walk(output)).filter((file) => file.endsWith(".html"));
check(htmlFiles.length === 21, `Expected 21 generated HTML pages; found ${htmlFiles.length}.`);

const canonicals = new Set();
for (const file of htmlFiles) {
  const relativeFile = path.relative(output, file);
  const html = await readFile(file, "utf8");
  check(/^<!doctype html>/i.test(html), `${relativeFile} needs an HTML5 doctype.`);
  check(/<html lang="en">/.test(html), `${relativeFile} needs a language declaration.`);
  check((html.match(/<h1(?:\s|>)/g) || []).length === 1, `${relativeFile} must have exactly one h1.`);
  check(/<meta name="viewport"/.test(html), `${relativeFile} needs responsive viewport metadata.`);
  check(/<meta name="description" content=".{40,180}">/.test(html), `${relativeFile} needs a useful meta description.`);
  check(/<meta property="og:title"/.test(html) && /<meta name="twitter:card"/.test(html), `${relativeFile} needs social metadata.`);
  check(/<a class="skip-link" href="#main-content">/.test(html), `${relativeFile} needs a skip link.`);
  check(/<main id="main-content">/.test(html), `${relativeFile} needs a main landmark.`);
  check(/aria-label="Primary navigation"/.test(html), `${relativeFile} needs labeled primary navigation.`);

  const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
  check(Boolean(canonical), `${relativeFile} needs a canonical URL.`);
  if (canonical) {
    check(canonical.startsWith(config.baseUrl), `${relativeFile} canonical URL must use the configured base URL.`);
    check(!canonicals.has(canonical), `${relativeFile} duplicates canonical ${canonical}.`);
    canonicals.add(canonical);
  }

  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(match[1]);
    } catch (error) {
      failures.push(`${relativeFile} contains invalid JSON-LD: ${error.message}`);
    }
  }

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = match[1];
    if (/^(?:https?:|data:|mailto:|tel:|#)/.test(url)) continue;
    const pathOnly = url.split(/[?#]/)[0];
    if (!pathOnly) continue;
    let resolved = path.resolve(path.dirname(file), pathOnly);
    if (pathOnly.endsWith("/")) resolved = path.join(resolved, "index.html");
    try {
      await access(resolved);
    } catch {
      failures.push(`${relativeFile} links to missing local target ${url}.`);
    }
  }
}

const libraryHtml = await readFile(path.join(output, "pickup-lines/index.html"), "utf8");
for (const line of lines) {
  check(libraryHtml.includes(`id="line-${line.id}"`), `Library HTML is missing ${line.id}.`);
}
check((libraryHtml.match(/data-line data-line-id=/g) || []).length === 100, "The crawlable library must render exactly 100 line cards.");

const homeHtml = await readFile(path.join(output, "index.html"), "utf8");
check((homeHtml.match(/data-swiperino-link=/g) || []).length >= 3, "Home page must include header, feature, and footer links to Swiperino.");
check(homeHtml.includes("https://swiperino.com/"), "Home page must include a clean Swiperino backlink.");
check(homeHtml.includes("utm_source=tinderpickuplines.com&amp;utm_medium=referral&amp;utm_campaign=pickup_line_lab"), "Home page must include the attributed Swiperino campaign link.");
check(homeHtml.includes(`<link rel="canonical" href="${config.baseUrl}/">`), "Home page canonical must remain on Pickup Line Lab.");

for (const category of allowedCategories) {
  const html = await readFile(path.join(output, `pickup-lines/${category}/index.html`), "utf8");
  const expected = lines.filter((line) => line.category === category).length;
  check((html.match(/data-line data-line-id=/g) || []).length === expected, `${category} page must render its ${expected} lines.`);
}

const notFound = await readFile(path.join(output, "404.html"), "utf8");
check(notFound.includes('content="noindex, follow"'), "404 page must be noindex.");

const css = await readFile(path.join(output, "assets/site.css"), "utf8");
check(css.includes(":focus-visible"), "Styles must include visible keyboard focus.");
check(css.includes("prefers-reduced-motion"), "Styles must respect reduced-motion preferences.");
check(css.includes("@media (max-width: 680px)"), "Styles must include a small-screen layout.");

const js = await readFile(path.join(output, "assets/site.js"), "utf8");
for (const feature of ["randomCandidates", "applyFilters", "copyText", "navigator.share", "localStorage"]) {
  check(js.includes(feature), `Client script is missing expected feature: ${feature}.`);
}

const sitemap = await readFile(path.join(output, "sitemap.xml"), "utf8");
check((sitemap.match(/<url>/g) || []).length === 20, "Sitemap must contain the 20 indexable pages.");
check(!sitemap.includes("404.html"), "Sitemap must not include the 404 page.");

const robots = await readFile(path.join(output, "robots.txt"), "utf8");
check(robots.includes(`Sitemap: ${config.baseUrl}/sitemap.xml`), "robots.txt must reference the canonical sitemap.");

if (process.argv.includes("--external")) {
  const results = await Promise.all(resources.map(checkExternalResource));
  const failed = results.filter((result) => !result.ok);
  for (const result of failed) failures.push(`External link failed (${result.status}): ${result.url}`);
  notes.push(`Checked ${results.length} external resource links.`);
}

if (failures.length) {
  console.error(`Validation failed with ${failures.length} issue${failures.length === 1 ? "" : "s"}:`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exit(1);
}

console.log(`Validation passed: ${htmlFiles.length} pages, ${lines.length} lines, ${guides.length} guides, ${resources.length} resources.`);
notes.forEach((note) => console.log(note));

function check(condition, message) {
  if (!condition) failures.push(message);
}

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(root, relativePath), "utf8"));
}

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map((entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(target) : [target];
  }));
  return files.flat();
}

async function checkExternalResource(resource) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(resource.url, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": "PickupLineLab-LinkCheck/1.0 (+https://github.com/trev222/tinderpickuplines)" }
    });
    return { url: resource.url, status: response.status, ok: response.status < 400 || response.status === 403 || response.status === 429 };
  } catch (error) {
    return { url: resource.url, status: error.name || "network error", ok: false };
  } finally {
    clearTimeout(timeout);
  }
}
