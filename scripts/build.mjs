import { mkdir, readFile, rm, writeFile, copyFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = path.join(projectRoot, "_site");
const [config, lines, guides, resources] = await Promise.all([
  readJson("site.config.json"),
  readJson("data/lines.json"),
  readJson("data/guides.json"),
  readJson("data/resources.json")
]);

const categories = ["funny", "cute", "cheesy", "clever", "nerdy", "bold"];
const situations = ["dating-apps", "texting", "in-person"];

const categoryMeta = {
  funny: {
    title: "Funny Pickup Lines",
    description: "Funny pickup lines that are self-aware, easy to answer, and designed to begin an actual conversation.",
    intro: "The best funny opener lets both people in on the joke. These lines lean on self-awareness, gentle absurdity, and questions that make replying easy.",
    use: "Use these when a profile already shows a sense of humor or the conversation feels playful. Keep the joke light and move into a real question after the laugh.",
    tips: ["Let the joke be on the situation—not on them.", "Dry delivery usually beats trying too hard.", "Follow the laugh with genuine curiosity."]
  },
  cute: {
    title: "Cute Pickup Lines",
    description: "Warm, cute pickup lines for sincere flirting without overwhelming a new connection.",
    intro: "Cute works when it feels observant rather than intense. This collection favors warmth, specific curiosity, and compliments that leave room to breathe.",
    use: "Choose one when the exchange already feels kind or when something in their profile suggests a thoughtful question. Save the sweetest lines for established rapport.",
    tips: ["Compliment an energy or detail you genuinely noticed.", "Avoid promises and destiny language with strangers.", "Give them something comfortable to answer."]
  },
  cheesy: {
    title: "Cheesy Pickup Lines",
    description: "Cheesy pickup lines, unapologetic puns, and delightfully corny openers with useful follow-ups.",
    intro: "Cheese is a feature, not a bug. These lines work because they admit exactly what they are: playful little groan machines that can break the ice.",
    use: "Commit to the pun, smile, and do not demand applause. A cheesy line lands best with someone whose profile or messages already celebrate silly humor.",
    tips: ["Own the corniness instead of apologizing repeatedly.", "Use one pun, not an entire routine.", "Pivot to the suggested follow-up quickly."]
  },
  clever: {
    title: "Clever Pickup Lines",
    description: "Clever pickup lines and thoughtful prompts built around attention, curiosity, and playful specificity.",
    intro: "Clever does not have to mean complicated. These openers notice details, offer an interesting choice, or ask a question that feels better than small talk.",
    use: "Use these when you have something real to build on—a prompt, a shared interest, or a moment in the room. Specificity matters more than showing off.",
    tips: ["Adapt the prompt to a real profile detail.", "Ask a question you would enjoy answering too.", "Do not turn cleverness into a test."]
  },
  nerdy: {
    title: "Nerdy Pickup Lines",
    description: "Nerdy pickup lines for developers, readers, gamers, science fans, and enthusiastic hobbyists.",
    intro: "A niche reference can do useful work: it signals what you enjoy and gives the other person an easy way to reveal whether they enjoy it too.",
    use: "Pick a reference that actually belongs to you or to something they shared. The point is connection, not proving who knows more.",
    tips: ["Choose a reference they are likely to recognize.", "Never quiz someone on their fandom credentials.", "Translate the pun into a normal question next."]
  },
  bold: {
    title: "Bold, Respectful Pickup Lines",
    description: "Direct and bold pickup lines that make interest clear while preserving comfort, choice, and an easy no.",
    intro: "Bold flirting is not pressure. It is honest interest paired with enough space for the other person to choose what happens next.",
    use: "Use these after you see reciprocal energy: questions back, warm body language, or an ongoing conversation. Directness works only when you listen just as clearly.",
    tips: ["Ask rather than assume.", "Make invitations specific and low pressure.", "Accept hesitation or no without negotiation."]
  }
};

const situationMeta = {
  "dating-apps": {
    title: "Pickup Lines for Dating Apps",
    description: "Dating-app pickup lines that reference real profile details and make it easy to start a genuine conversation.",
    intro: "A match already establishes possible interest; your opener should establish attention. Start with something they chose to share and give them a reply more interesting than ‘hey.’",
    guidance: ["Mention a prompt, place, pet, or hobby from their profile.", "Avoid comments that could have been sent to every match.", "If the exchange becomes reciprocal, suggest a small next step clearly."]
  },
  texting: {
    title: "Pickup Lines for Texting",
    description: "Playful pickup lines for texting, reconnecting, and adding warmth to a conversation already in progress.",
    intro: "Text has history. Use it. The strongest line connects to a joke, story, or rhythm you already share instead of arriving like a forwarded slogan.",
    guidance: ["Build on the last real topic instead of changing tone abruptly.", "Match the warmth and length of the conversation loosely.", "One thoughtful message is better than several nudges."]
  },
  "in-person": {
    title: "Pickup Lines for In-Person Flirting",
    description: "Low-pressure, situational pickup lines for meeting someone in person with confidence and respect.",
    intro: "In person, the delivery and exit matter as much as the words. Keep physical space, begin with the shared setting, and notice whether the conversation is being returned.",
    guidance: ["Do not interrupt headphones, work, or a private conversation.", "Keep the first interaction brief and easy to leave.", "Warm reciprocity means continue; closed energy means move on."]
  }
};

await rm(outputRoot, { recursive: true, force: true });
await mkdir(path.join(outputRoot, "assets"), { recursive: true });
await Promise.all([
  copyFile(path.join(projectRoot, "src/site.css"), path.join(outputRoot, "assets/site.css")),
  copyFile(path.join(projectRoot, "src/site.js"), path.join(outputRoot, "assets/site.js")),
  copyFile(path.join(projectRoot, "src/og-card.png"), path.join(outputRoot, "assets/og-card.png"))
]);

const pages = [];

await emit("", homePage());
await emit("pickup-lines/", libraryPage());

for (const category of categories) {
  await emit(`pickup-lines/${category}/`, categoryPage(category));
}

for (const situation of situations) {
  await emit(`situations/${situation}/`, situationPage(situation));
}

await emit("guides/", guidesIndexPage());
for (const guide of guides) {
  await emit(`guides/${guide.slug}/`, guidePage(guide));
}

await emit("resources/", resourcesPage());
await emit("about/", aboutPage());
await emit("editorial-policy/", editorialPage());
await emit("submit/", submitPage());
await emit("privacy/", privacyPage());
await emit("404.html", notFoundPage(), { sitemap: false });

await writeFile(path.join(outputRoot, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${config.baseUrl}/sitemap.xml\n`, "utf8");
await writeFile(path.join(outputRoot, "sitemap.xml"), sitemapXml(), "utf8");
await writeFile(path.join(outputRoot, ".nojekyll"), "", "utf8");

for (const optional of ["CNAME"]) {
  try {
    await access(path.join(projectRoot, optional));
    await copyFile(path.join(projectRoot, optional), path.join(outputRoot, optional));
  } catch {
    // The custom domain is intentionally configured only when the owner provides it.
  }
}

console.log(`Built ${pages.length + 1} HTML pages with ${lines.length} reviewed lines.`);

async function readJson(relativePath) {
  return JSON.parse(await readFile(path.join(projectRoot, relativePath), "utf8"));
}

async function emit(route, page, { sitemap = true } = {}) {
  const outputPath = route.endsWith(".html")
    ? path.join(outputRoot, route)
    : path.join(outputRoot, route, "index.html");
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, page, "utf8");
  if (sitemap) pages.push(route);
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function slugToTitle(value) {
  return value.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function href(currentRoute, target) {
  const currentDirectory = currentRoute.endsWith(".html") ? path.posix.dirname(currentRoute) : currentRoute;
  const relative = path.posix.relative(currentDirectory || ".", target || ".") || ".";
  if (target.endsWith(".html") || path.posix.extname(target)) return relative;
  return relative.endsWith("/") ? relative : `${relative}/`;
}

function absoluteUrl(route = "") {
  return route ? `${config.baseUrl}/${route}` : `${config.baseUrl}/`;
}

function jsonLd(data) {
  return JSON.stringify(data).replaceAll("<", "\\u003c");
}

function documentTemplate({ route, title, description, content, nav = "", type = "website", schema, robots = "index, follow" }) {
  const fullTitle = route === "" ? `${config.name} — ${config.tagline}` : `${title} | ${config.name}`;
  const canonical = absoluteUrl(route);
  const css = href(route, "assets/site.css");
  const js = href(route, "assets/site.js");
  const home = href(route, "");
  const ogImage = `${config.baseUrl}/assets/og-card.png`;
  return `<!doctype html>
<html lang="${config.language}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="${escapeHtml(robots)}">
  <meta name="theme-color" content="#f6f1e7">
  <meta name="color-scheme" content="light">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="stylesheet" href="${escapeHtml(css)}">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="${escapeHtml(config.name)}">
  <meta property="og:locale" content="${escapeHtml(config.locale)}">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Pickup Line Lab — Say something better than hey.">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(ogImage)}">
  <script type="application/ld+json">${jsonLd(schema)}</script>
  <script>document.documentElement.classList.add('js')</script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  ${header(route, nav)}
  <main id="main-content">${content}</main>
  ${footer(route)}
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <span hidden data-library-url="${escapeHtml(href(route, "pickup-lines/"))}"></span>
  <script src="${escapeHtml(js)}" defer></script>
</body>
</html>`;
}

function header(route, current) {
  const navItems = [
    ["library", "pickup-lines/", "Library"],
    ["funny", "pickup-lines/funny/", "Funny"],
    ["guides", "guides/", "Guides"],
    ["resources", "resources/", "Resources"]
  ];
  return `<header class="site-header">
    <div class="site-shell header-inner">
      <a class="brand" href="${escapeHtml(href(route, ""))}" aria-label="Pickup Line Lab home">
        <span class="brand-mark" aria-hidden="true">“</span>
        <span class="brand-name">Pickup Line Lab</span>
      </a>
      <button class="nav-toggle" id="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav class="site-nav" id="site-nav" aria-label="Primary navigation">
        ${navItems.map(([key, target, label]) => `<a href="${escapeHtml(href(route, target))}"${current === key ? ' aria-current="page"' : ""}>${label}</a>`).join("")}
        <a class="nav-cta" href="${escapeHtml(config.swiperinoCampaignUrl)}" data-swiperino-link="header">Try Swiperino <span aria-hidden="true">↗</span></a>
      </nav>
    </div>
  </header>`;
}

function footer(route) {
  return `<footer class="site-footer">
    <div class="site-shell">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="brand" href="${escapeHtml(href(route, ""))}"><span class="brand-mark" aria-hidden="true">“</span><span>Pickup Line Lab</span></a>
          <p>Playful openers, thoughtful follow-ups, and one standing rule: interest should always feel mutual.</p>
          <p class="footer-parent">A project from <a href="${escapeHtml(config.swiperinoUrl)}" data-swiperino-link="footer">Swiperino</a>.</p>
        </div>
        <div class="footer-column">
          <h2>Browse</h2>
          <ul>
            <li><a href="${escapeHtml(href(route, "pickup-lines/"))}">All lines</a></li>
            <li><a href="${escapeHtml(href(route, "situations/dating-apps/"))}">Dating apps</a></li>
            <li><a href="${escapeHtml(href(route, "situations/texting/"))}">Texting</a></li>
            <li><a href="${escapeHtml(href(route, "situations/in-person/"))}">In person</a></li>
          </ul>
        </div>
        <div class="footer-column">
          <h2>Learn</h2>
          <ul>
            <li><a href="${escapeHtml(href(route, "guides/"))}">Guides</a></li>
            <li><a href="${escapeHtml(href(route, "resources/"))}">Resources</a></li>
            <li><a href="${escapeHtml(href(route, "editorial-policy/"))}">Editorial policy</a></li>
            <li><a href="${escapeHtml(href(route, "submit/"))}">Submit a line</a></li>
          </ul>
        </div>
        <div class="footer-column">
          <h2>Project</h2>
          <ul>
            <li><a href="${escapeHtml(href(route, "about/"))}">About</a></li>
            <li><a href="${escapeHtml(href(route, "privacy/"))}">Privacy & disclaimer</a></li>
            <li><a href="${escapeHtml(config.repositoryUrl)}">Source on GitHub</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 Pickup Line Lab.</span>
        <span>A Swiperino resource. Not affiliated with or endorsed by any dating platform.</span>
      </div>
    </div>
  </footer>`;
}

function breadcrumb(route, items) {
  return `<nav class="breadcrumb" aria-label="Breadcrumb"><ol>${items.map((item, index) => {
    const isLast = index === items.length - 1;
    return `<li>${isLast ? `<span aria-current="page">${escapeHtml(item.label)}</span>` : `<a href="${escapeHtml(href(route, item.route))}">${escapeHtml(item.label)}</a>`}</li>`;
  }).join("")}</ol></nav>`;
}

function breadcrumbSchema(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(index < items.length - 1 ? { item: absoluteUrl(item.route) } : {})
    }))
  };
}

function lineCard(line) {
  const situationsText = line.situations.map(slugToTitle);
  const search = `${line.text} ${line.note} ${line.followup} ${line.category} ${situationsText.join(" ")}`.toLocaleLowerCase();
  return `<article class="line-card" id="line-${escapeHtml(line.id)}" data-line data-line-id="${escapeHtml(line.id)}" data-category="${escapeHtml(line.category)}" data-situations="${escapeHtml(line.situations.join(" "))}" data-search="${escapeHtml(search)}">
    <div class="line-card-header">
      <span class="chip category-${escapeHtml(line.category)}">${escapeHtml(slugToTitle(line.category))}</span>
      ${line.situations.map((situation) => `<span class="chip">${escapeHtml(slugToTitle(situation))}</span>`).join("")}
    </div>
    <h2 class="line-quote">“${escapeHtml(line.text)}”</h2>
    <p class="line-note">${escapeHtml(line.note)}</p>
    <p class="followup"><strong>Try next</strong>${escapeHtml(line.followup)}</p>
    <div class="rating-row">
      ${rating("Boldness", line.boldness)}
      ${rating("Cringe", line.cringe)}
    </div>
    <div class="card-actions" aria-label="Actions for this line">
      <button class="icon-button" type="button" data-action="copy" data-line-id="${escapeHtml(line.id)}">Copy</button>
      <button class="icon-button" type="button" data-action="save" data-line-id="${escapeHtml(line.id)}" aria-pressed="false"><span data-save-label>Save</span></button>
      <button class="icon-button" type="button" data-action="share" data-line-id="${escapeHtml(line.id)}">Share</button>
    </div>
  </article>`;
}

function rating(label, value) {
  const dots = Array.from({ length: 5 }, (_, index) => `<span class="${index < value ? "on" : ""}">${index < value ? "●" : "○"}</span>`).join("");
  return `<span aria-label="${escapeHtml(label)} ${value} out of 5">${escapeHtml(label)} <span class="rating-dots" aria-hidden="true">${dots}</span></span>`;
}

function lineDataScript() {
  return `<script type="application/json" id="line-data">${JSON.stringify(lines).replaceAll("<", "\\u003c")}</script>`;
}

function homePage() {
  const route = "";
  const first = lines.find((line) => line.id === "funny-02") || lines[0];
  const categoryCards = categories.map((category) => {
    const meta = categoryMeta[category];
    const count = lines.filter((line) => line.category === category).length;
    return `<article class="category-card"><div class="card-count">${count} reviewed lines</div><h3>${escapeHtml(meta.title)}</h3><p>${escapeHtml(meta.intro)}</p><a class="card-link" href="${escapeHtml(href(route, `pickup-lines/${category}/`))}">Browse ${escapeHtml(category)} lines →</a></article>`;
  }).join("");
  const situationCards = situations.map((situation) => {
    const meta = situationMeta[situation];
    const count = lines.filter((line) => line.situations.includes(situation)).length;
    return `<article class="situation-card"><div class="card-count">${count} options</div><h3>${escapeHtml(meta.title)}</h3><p>${escapeHtml(meta.intro)}</p><a class="card-link" href="${escapeHtml(href(route, `situations/${situation}/`))}">Find a fit →</a></article>`;
  }).join("");
  const guideCards = guides.map((guide) => guideCard(route, guide)).join("");
  const content = `<div class="site-shell">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow">100 lines · human reviewed</p>
        <h1 id="hero-title">Say something better than <em>hey.</em></h1>
        <p>Find a line that fits your voice, the moment, and the person—not a script you have to perform.</p>
        <div class="button-row">
          <a class="button primary" href="${escapeHtml(href(route, "pickup-lines/"))}">Browse all lines</a>
          <a class="button" href="${escapeHtml(href(route, "guides/how-to-use-a-pickup-line/"))}">Read the field guide</a>
        </div>
      </div>
      <div class="lab-card" id="randomizer" data-current-line="${escapeHtml(first.id)}" aria-label="Random pickup line generator">
        <div class="lab-label"><span>Line generator</span><span class="status-dot">Respectful mode on</span></div>
        <div class="line-card-header" data-random-chips>
          <span class="chip category-${escapeHtml(first.category)}">${escapeHtml(slugToTitle(first.category))}</span>
          ${first.situations.map((situation) => `<span class="chip">${escapeHtml(slugToTitle(situation))}</span>`).join("")}
        </div>
        <blockquote class="random-quote" data-random-quote>“${escapeHtml(first.text)}”</blockquote>
        <p class="random-note" data-random-note>${escapeHtml(first.note)}</p>
        <p class="random-followup"><strong>Try next: </strong><span data-random-followup>${escapeHtml(first.followup)}</span></p>
        <div class="random-controls">
          <div class="field"><label for="random-category">Vibe</label><select id="random-category"><option value="all">Any vibe</option>${categories.map((category) => `<option value="${category}">${slugToTitle(category)}</option>`).join("")}</select></div>
          <div class="field"><label for="random-situation">Situation</label><select id="random-situation"><option value="all">Anywhere appropriate</option>${situations.map((situation) => `<option value="${situation}">${slugToTitle(situation)}</option>`).join("")}</select></div>
        </div>
        <div class="card-actions">
          <button class="button soft" type="button" id="new-random">Another line</button>
          <button class="icon-button" type="button" data-action="copy" data-line-id="${escapeHtml(first.id)}">Copy</button>
          <button class="icon-button" type="button" data-action="save" data-line-id="${escapeHtml(first.id)}" aria-pressed="false"><span data-save-label>Save</span></button>
          <button class="icon-button" type="button" data-action="share" data-line-id="${escapeHtml(first.id)}">Share</button>
        </div>
      </div>
    </section>
    <div class="stats-strip" aria-label="Library statistics"><div class="stat"><strong>100</strong><span>reviewed openers</span></div><div class="stat"><strong>6</strong><span>distinct vibes</span></div><div class="stat"><strong>1</strong><span>rule: read the room</span></div></div>
    <section class="section" aria-labelledby="vibe-title"><div class="section-header"><div><p class="kicker">Choose your energy</p><h2 id="vibe-title">A line for every kind of brave.</h2><p>From quietly clever to unapologetically cheesy, each category includes a suggested follow-up so the conversation has somewhere to go.</p></div><a class="button" href="${escapeHtml(href(route, "pickup-lines/"))}">Open the full library</a></div><div class="category-grid">${categoryCards}</div></section>
    <section class="section tight" aria-labelledby="moment-title"><div class="section-header"><div><p class="kicker">Match the moment</p><h2 id="moment-title">Context beats cleverness.</h2><p>The same sentence can feel charming in one setting and intrusive in another. Start where you actually are.</p></div></div><div class="situation-grid">${situationCards}</div></section>
    <section class="section" aria-labelledby="swiperino-title"><div class="swiperino-band"><div><p class="kicker">From opener to conversation</p><h2 id="swiperino-title">Meet Swiperino, the toolkit behind the Lab.</h2></div><div><p>Pickup Line Lab helps you find the words. Swiperino brings smarter swiping, automatic first messages, and AI-assisted chat tools together in one place.</p><a class="button swiperino-button" href="${escapeHtml(config.swiperinoCampaignUrl)}" data-swiperino-link="home">Explore Swiperino <span aria-hidden="true">↗</span></a></div></div></section>
    <section class="section"><div class="editorial-band"><div><p class="kicker">The house rule</p><h2>Interest is an invitation, never an obligation.</h2></div><div><p>Every line is screened for pressure, assumptions, and objectification. We keep the ones that create room for a real answer—and pair them with practical notes about timing and tone.</p><div class="button-row"><a class="button primary" href="${escapeHtml(href(route, "editorial-policy/"))}">How we review</a><a class="button" href="${escapeHtml(href(route, "resources/"))}">Safety & dating resources</a></div></div></div></section>
    <section class="section" aria-labelledby="guides-title"><div class="section-header"><div><p class="kicker">Beyond the opener</p><h2 id="guides-title">The line is only sentence one.</h2><p>Short, practical guides for delivery, follow-ups, and knowing when straightforward conversation is the better choice.</p></div><a class="button" href="${escapeHtml(href(route, "guides/"))}">All guides</a></div><div class="guide-grid">${guideCards}</div></section>
    ${lineDataScript()}
  </div>`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${config.baseUrl}/#website`, url: `${config.baseUrl}/`, name: config.name, description: config.description, inLanguage: config.language, publisher: { "@id": `${config.baseUrl}/#organization` } },
      { "@type": "Organization", "@id": `${config.baseUrl}/#organization`, name: config.name, url: `${config.baseUrl}/`, description: "A Swiperino editorial project about respectful, playful conversation.", parentOrganization: { "@type": "Organization", name: "Swiperino", url: config.swiperinoUrl } }
    ]
  };
  return documentTemplate({ route, title: config.name, description: config.description, content, schema });
}

function libraryPage() {
  const route = "pickup-lines/";
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Pickup line library", route }];
  const content = `<div class="site-shell">
    <header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">The complete collection</p><h1>100 pickup lines—with a plan for sentence two.</h1><p class="page-intro">Search by word, filter by vibe or situation, and save favorites on this device. Every line remains visible as plain HTML without JavaScript.</p><span class="page-note">Reviewed ${friendlyDate(config.reviewedDate)}</span></header>
    <section class="section tight" aria-label="Pickup line library">
      <div class="filter-panel" aria-label="Filter pickup lines">
        <div class="field"><label for="line-search">Search lines</label><input id="line-search" type="search" placeholder="Try coffee, books, smile…" autocomplete="off"></div>
        <div class="field"><label for="category-filter">Vibe</label><select id="category-filter"><option value="all">All vibes</option>${categories.map((category) => `<option value="${category}">${slugToTitle(category)}</option>`).join("")}</select></div>
        <div class="field"><label for="situation-filter">Situation</label><select id="situation-filter"><option value="all">All situations</option>${situations.map((situation) => `<option value="${situation}">${slugToTitle(situation)}</option>`).join("")}</select></div>
        <label class="saved-control" for="saved-filter"><input id="saved-filter" type="checkbox"> Saved only</label>
      </div>
      <div class="results-bar"><span id="results-count">${lines.length} lines shown</span><button class="clear-filters" id="clear-filters" type="button">Clear filters</button></div>
      <div class="line-grid">${lines.map(lineCard).join("")}</div>
      <div class="empty-state" id="empty-state"><h2>No lines found</h2><p>Try a broader search or clear one of the filters.</p></div>
    </section>
    <section class="section"><div class="callout-band"><div><p class="kicker">A useful reminder</p><h2>A good line notices; it doesn’t presume.</h2></div><div><p>Adapt a line to something real, ask one connected question, and pay attention to whether the energy is returned.</p><a class="button primary" href="${escapeHtml(href(route, "guides/how-to-use-a-pickup-line/"))}">Read the five-minute guide</a></div></div></section>
    ${lineDataScript()}
  </div>`;
  const schema = collectionSchema(route, "Pickup Line Library", config.description, lines, breadcrumbs);
  return documentTemplate({ route, title: "100 Pickup Lines for Better Openers", description: "Browse 100 funny, cute, cheesy, clever, nerdy, and bold pickup lines with context, ratings, and follow-up ideas.", content, nav: "library", schema });
}

function categoryPage(category) {
  const route = `pickup-lines/${category}/`;
  const meta = categoryMeta[category];
  const selected = lines.filter((line) => line.category === category);
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Pickup lines", route: "pickup-lines/" }, { label: meta.title, route }];
  const content = `<div class="site-shell">
    <header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">${selected.length} reviewed options</p><h1>${escapeHtml(meta.title)} that give you something to say next.</h1><p class="page-intro">${escapeHtml(meta.intro)}</p><span class="page-note">Follow-ups included</span></header>
    <section class="section tight"><div class="content-pair"><div><h2>When this vibe works</h2><p class="lead">${escapeHtml(meta.use)}</p></div><aside><h2>Quick field notes</h2><ul>${meta.tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join("")}</ul></aside></div></section>
    <section class="section tight" aria-label="${escapeHtml(meta.title)}"><div class="line-grid">${selected.map(lineCard).join("")}</div></section>
    <section class="section"><div class="callout-band"><div><p class="kicker">Try another angle</p><h2>Need a different energy?</h2></div><div><p>The full library lets you compare all six vibes and filter for dating apps, texting, or in-person conversation.</p><a class="button primary" href="${escapeHtml(href(route, "pickup-lines/"))}">Browse all 100 lines</a></div></div></section>
    ${lineDataScript()}
  </div>`;
  return documentTemplate({ route, title: meta.title, description: meta.description, content, nav: category === "funny" ? "funny" : "library", schema: collectionSchema(route, meta.title, meta.description, selected, breadcrumbs) });
}

function situationPage(situation) {
  const route = `situations/${situation}/`;
  const meta = situationMeta[situation];
  const selected = lines.filter((line) => line.situations.includes(situation));
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Pickup lines", route: "pickup-lines/" }, { label: slugToTitle(situation), route }];
  const content = `<div class="site-shell">
    <header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">Match the moment</p><h1>${escapeHtml(meta.title)}</h1><p class="page-intro">${escapeHtml(meta.intro)}</p><span class="page-note">${selected.length} context-checked lines</span></header>
    <section class="section tight"><div class="content-pair"><div><h2>Before you send—or say—it</h2><p class="lead">The words matter, but so do timing, space, and reciprocity. Choose one line that feels like you, then listen to the answer.</p></div><aside><h2>Context checklist</h2><ul>${meta.guidance.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></aside></div></section>
    <section class="section tight" aria-label="${escapeHtml(meta.title)}"><div class="line-grid">${selected.map(lineCard).join("")}</div></section>
    ${lineDataScript()}
  </div>`;
  return documentTemplate({ route, title: meta.title, description: meta.description, content, nav: "library", schema: collectionSchema(route, meta.title, meta.description, selected, breadcrumbs) });
}

function collectionSchema(route, name, description, selectedLines, breadcrumbs) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${absoluteUrl(route)}#page`, url: absoluteUrl(route), name, description, isPartOf: { "@id": `${config.baseUrl}/#website` }, dateModified: config.reviewedDate, mainEntity: { "@type": "ItemList", numberOfItems: selectedLines.length, itemListElement: selectedLines.map((line, index) => ({ "@type": "ListItem", position: index + 1, name: line.text, url: `${absoluteUrl(route)}#line-${line.id}` })) } },
      breadcrumbSchema(breadcrumbs)
    ]
  };
}

function guidesIndexPage() {
  const route = "guides/";
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Guides", route }];
  const content = `<div class="site-shell">
    <header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">The field guides</p><h1>Better conversation starts after the opener.</h1><p class="page-intro">Practical, pressure-free guidance for choosing a line, reading the moment, and making the next sentence count.</p></header>
    <section class="section tight"><div class="guide-grid">${guides.map((guide) => guideCard(route, guide)).join("")}</div></section>
    <section class="section"><div class="editorial-band"><div><p class="kicker">Our approach</p><h2>Curiosity over scripts.</h2></div><div><p>No phrase guarantees chemistry. These guides focus on attention, reciprocity, clear invitations, and graceful exits—the parts that actually make an interaction feel good.</p><a class="button primary" href="${escapeHtml(href(route, "editorial-policy/"))}">Read our editorial policy</a></div></div></section>
  </div>`;
  const schema = { "@context": "https://schema.org", "@graph": [{ "@type": "CollectionPage", url: absoluteUrl(route), name: "Pickup Line Lab Guides", description: "Practical guides to pickup lines, conversation starters, and follow-ups.", hasPart: guides.map((guide) => ({ "@type": "Article", headline: guide.title, url: absoluteUrl(`guides/${guide.slug}/`) })) }, breadcrumbSchema(breadcrumbs)] };
  return documentTemplate({ route, title: "Guides to Better Openers and Follow-Ups", description: "Practical guides to using pickup lines, choosing conversation starters, and knowing what to say after someone replies.", content, nav: "guides", schema });
}

function guideCard(route, guide) {
  return `<article class="guide-card"><div class="guide-meta">${escapeHtml(guide.readingTime)} · Field guide</div><h3>${escapeHtml(guide.title)}</h3><p>${escapeHtml(guide.dek)}</p><a class="card-link" href="${escapeHtml(href(route, `guides/${guide.slug}/`))}">Read the guide →</a></article>`;
}

function guidePage(guide) {
  const route = `guides/${guide.slug}/`;
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Guides", route: "guides/" }, { label: guide.title, route }];
  const sectionIds = guide.sections.map((section) => ({ ...section, id: slugify(section.heading) }));
  const content = `<div class="site-shell">
    <article>
      <header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">Field guide · ${escapeHtml(guide.readingTime)}</p><h1>${escapeHtml(guide.title)}</h1><p class="page-intro">${escapeHtml(guide.dek)}</p><div class="article-byline"><span>By ${escapeHtml(config.author)}</span><span>Published ${friendlyDate(guide.datePublished)}</span><span>Reviewed ${friendlyDate(guide.dateModified)}</span></div></header>
      <div class="guide-layout section tight">
        <div class="article-body">${sectionIds.map((section) => `<section aria-labelledby="${section.id}"><h2 id="${section.id}">${escapeHtml(section.heading)}</h2>${section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}${section.bullets?.length ? `<ul>${section.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join("")}</ul>` : ""}</section>`).join("")}</div>
        <aside class="guide-aside"><h2>In this guide</h2><ol class="toc">${sectionIds.map((section) => `<li><a href="#${section.id}">${escapeHtml(section.heading)}</a></li>`).join("")}</ol><hr><p><strong>Remember:</strong> A warm response invites another question. A closed response is your cue to move on kindly.</p></aside>
      </div>
    </article>
    <section class="section"><div class="callout-band"><div><p class="kicker">Put it into practice</p><h2>Find a line that sounds like you.</h2></div><div><p>Filter the full collection by vibe and situation, then adapt the wording to the person and moment.</p><a class="button primary" href="${escapeHtml(href(route, "pickup-lines/"))}">Explore the library</a></div></div></section>
  </div>`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", "@id": `${absoluteUrl(route)}#article`, mainEntityOfPage: absoluteUrl(route), headline: guide.title, description: guide.description, datePublished: guide.datePublished, dateModified: guide.dateModified, author: { "@type": "Organization", name: config.author }, publisher: { "@type": "Organization", name: config.name, url: `${config.baseUrl}/` }, inLanguage: config.language },
      breadcrumbSchema(breadcrumbs)
    ]
  };
  return documentTemplate({ route, title: guide.title, description: guide.description, content, nav: "guides", type: "article", schema });
}

function resourcesPage() {
  const route = "resources/";
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Dating resources", route }];
  const groups = [...new Set(resources.map((resource) => resource.group))];
  const sections = groups.map((group) => {
    const items = resources.filter((resource) => resource.group === group);
    return `<section class="resource-section" aria-labelledby="${slugify(group)}"><h2 id="${slugify(group)}">${escapeHtml(group)}</h2><div class="resource-grid">${items.map((resource) => `<article class="resource-card"><div class="resource-kind">${escapeHtml(resource.kind)}</div><h3><a href="${escapeHtml(resource.url)}">${escapeHtml(resource.title)}</a></h3><p>${escapeHtml(resource.description)}</p><div class="review-stamp">Link reviewed ${friendlyDate(config.reviewedDate)}</div></article>`).join("")}</div></section>`;
  }).join("");
  const content = `<div class="site-shell">
    <header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">Curated, not crowded</p><h1>Useful links for safer, better dating.</h1><p class="page-intro">Twenty-four hand-reviewed resources for consent, safety, profiles, conversation, date ideas, and inclusive relationships. Each annotation explains why the link is here.</p><div class="notice"><strong>Start with safety.</strong> Meet in public, keep control of your travel, tell someone your plan, and trust discomfort even when you cannot explain it yet.</div></header>
    <div class="section tight">${sections}</div>
    <section class="section"><div class="editorial-band"><div><p class="kicker">Know a better resource?</p><h2>Help keep the shelf useful.</h2></div><div><p>We favor primary sources, established nonprofits, public agencies, and tools with a clear purpose. Broken links and stronger replacements are welcome.</p><a class="button primary" href="${escapeHtml(href(route, "submit/"))}">Suggest an update</a></div></div></section>
  </div>`;
  const schema = { "@context": "https://schema.org", "@graph": [{ "@type": "CollectionPage", url: absoluteUrl(route), name: "Dating Resources", description: "An annotated directory of safety, consent, profile, conversation, and date-planning resources.", dateModified: config.reviewedDate, mainEntity: { "@type": "ItemList", numberOfItems: resources.length, itemListElement: resources.map((resource, index) => ({ "@type": "ListItem", position: index + 1, name: resource.title, url: resource.url })) } }, breadcrumbSchema(breadcrumbs)] };
  return documentTemplate({ route, title: "Dating Safety, Conversation, and Profile Resources", description: "An annotated directory of 24 resources for consent, online dating safety, profiles, better conversations, inclusive dating, and first-date ideas.", content, nav: "resources", schema });
}

function aboutPage() {
  const route = "about/";
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "About", route }];
  const content = `<div class="site-shell"><header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">About the project</p><h1>A small lab for better first sentences.</h1><p class="page-intro">Pickup Line Lab is an editorial project from <a href="${escapeHtml(config.swiperinoUrl)}" data-swiperino-link="about">Swiperino</a>, built around a simple idea: flirting can be playful and still leave people comfortable, respected, and free to choose.</p></header>
    <section class="section tight"><div class="principles-grid"><article class="value-card"><h3>Useful</h3><p>Every line includes context and a follow-up, because a list without guidance is only half a tool.</p></article><article class="value-card"><h3>Original</h3><p>We research common formats and recurring classics, then write and review the collection as its own work.</p></article><article class="value-card"><h3>Respectful</h3><p>We reject pressure, insults, objectification, stereotypes, and anything that treats persistence as romance.</p></article></div>
      <div class="prose"><h2>Why build this?</h2><p>Most pickup-line pages stop at volume. They collect hundreds of phrases without saying where a line fits, how bold it feels, or what a person might say after getting a reply. We wanted a smaller collection with a clearer point of view.</p><p>The result is part library, part generator, and part field guide. It is designed for adults using dating apps, texting someone they already know, or starting an in-person conversation where social interaction is welcome.</p><h2>Part of Swiperino</h2><p>Pickup Line Lab is the free editorial companion to Swiperino. The Lab focuses on practical openers and respectful guidance; <a href="${escapeHtml(config.swiperinoCampaignUrl)}" data-swiperino-link="about-body">Swiperino</a> offers tools for smarter swiping, first messages, and continuing the conversation.</p><h2>What this site is not</h2><p>This is not a dating platform, matchmaking service, or promise of results. No line can create attraction, and nobody owes a reply. Neither Pickup Line Lab nor Swiperino is affiliated with or endorsed by Tinder, Bumble, Hinge, Match Group, or any other dating service.</p><h2>How to participate</h2><p>You can suggest a line, flag a concern, recommend a resource, or propose an edit through the project’s public submission process. Useful corrections are credited in release notes when requested.</p><div class="button-row"><a class="button primary" href="${escapeHtml(href(route, "submit/"))}">Submit feedback</a><a class="button" href="${escapeHtml(href(route, "editorial-policy/"))}">Read the full policy</a></div></div>
    </section></div>`;
  const schema = { "@context": "https://schema.org", "@graph": [{ "@type": "AboutPage", url: absoluteUrl(route), name: "About Pickup Line Lab", description: "About Pickup Line Lab, a Swiperino editorial project.", mainEntity: { "@type": "Organization", name: config.name, url: `${config.baseUrl}/`, parentOrganization: { "@type": "Organization", name: "Swiperino", url: config.swiperinoUrl } } }, breadcrumbSchema(breadcrumbs)] };
  return documentTemplate({ route, title: "About", description: "About Pickup Line Lab, a Swiperino editorial project for playful, context-aware, and respectful conversation openers.", content, schema });
}

function editorialPage() {
  const route = "editorial-policy/";
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Editorial policy", route }];
  const content = `<div class="site-shell"><header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">Editorial policy</p><h1>How a line earns a place in the lab.</h1><p class="page-intro">Our collection is deliberately smaller than most. Each entry is reviewed for originality, context, clarity, usefulness, and respect.</p><span class="page-note">Policy reviewed ${friendlyDate(config.reviewedDate)}</span></header>
    <section class="section tight"><div class="content-pair"><div class="prose"><h2>Our five-stage review</h2><ol><li><strong>Research:</strong> We study common line structures, recurring classics, dating questions, and the language people use to describe different flirting styles.</li><li><strong>Drafting:</strong> Lines and supporting notes are written for this collection. Familiar public-domain-style joke formats are used sparingly and given original framing or follow-up guidance.</li><li><strong>Duplication check:</strong> Near-identical entries are removed. We do not copy another publication’s introduction, annotations, ordering, or complete compilation.</li><li><strong>Respect review:</strong> We reject pressure, sexual comments to strangers, objectification, insults disguised as flirting, gender or identity stereotypes, and persistence after disinterest.</li><li><strong>Usefulness edit:</strong> Every accepted line receives a context label, boldness and cringe ratings, an editorial note, and a possible second sentence.</li></ol><h2>What the ratings mean</h2><p><strong>Boldness</strong> estimates how directly the line signals romantic interest or asks for a next step. One is gentle conversation; five is unmistakably flirty or direct.</p><p><strong>Cringe</strong> estimates how knowingly corny or theatrical the line feels. It is not a quality score. A five-cringe pun can be the perfect choice for someone who loves puns.</p><h2>Sources and originality</h2><p>Public pages may be used to understand categories, repeated classics, and gaps in existing coverage. We do not scrape search results, dating profiles, private conversations, or entire published lists for republication. If a line is clearly attributable to a living creator or copyrighted work, it is omitted unless permission or an appropriate quotation basis exists.</p><h2>Safety and scope</h2><p>The site is written for adults. It does not provide medical, legal, or crisis advice. Resource annotations are editorial summaries, not endorsements, and outbound services have their own privacy and commercial practices.</p><h2>Updates and corrections</h2><p>Lines and links are reviewed periodically and whenever a credible issue is reported. Material corrections update the visible review date. Broken links may be replaced with a stronger primary source.</p></div><aside><h2>Quick standard</h2><ul><li>Is it easy to answer?</li><li>Does it leave room for no?</li><li>Does it avoid assumptions?</li><li>Is the follow-up useful?</li><li>Would we be comfortable receiving it?</li></ul><a class="button primary" href="${escapeHtml(href(route, "submit/"))}">Report a concern</a></aside></div></section></div>`;
  const schema = { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", url: absoluteUrl(route), name: "Pickup Line Lab Editorial Policy", description: "The sourcing, review, safety, and correction standards used by Pickup Line Lab.", dateModified: config.reviewedDate }, breadcrumbSchema(breadcrumbs)] };
  return documentTemplate({ route, title: "Editorial Policy", description: "How Pickup Line Lab researches, writes, checks, rates, reviews, and updates every pickup line and dating resource.", content, schema });
}

function submitPage() {
  const route = "submit/";
  const issueUrl = `${config.repositoryUrl}/issues/new?template=submit-a-line.yml`;
  const generalIssueUrl = `${config.repositoryUrl}/issues/new`;
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Submit or contact", route }];
  const content = `<div class="site-shell"><header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">Community notebook</p><h1>Bring us your best line—or your sharpest edit.</h1><p class="page-intro">Suggest an original opener, flag an issue, recommend a resource, or tell us where the guidance could be clearer.</p></header>
    <section class="section tight"><div class="content-pair"><div class="prose"><h2>Submit a line</h2><p>Submissions use a short public GitHub form so the static site does not collect personal information or depend on a third-party form processor. A free GitHub account is required.</p><div class="button-row"><a class="button primary" href="${escapeHtml(issueUrl)}">Open the line submission form</a><a class="button" href="${escapeHtml(generalIssueUrl)}">Send general feedback</a></div><h2>What to include</h2><ul><li>The exact line in your own words.</li><li>The vibe and situation where you think it fits.</li><li>A possible follow-up question.</li><li>Whether you wrote it or where you first encountered it.</li></ul><h2>What happens next</h2><p>Submissions are checked against the same editorial standard as the existing library. Sending a line does not guarantee publication. We may make small edits for clarity, remove identifying details, or decline material that is copied, pressuring, explicit, discriminatory, or difficult to use respectfully.</p><h2>Privacy reminder</h2><p>GitHub issues are public. Do not submit names, screenshots of private conversations, contact information, dating profiles, or anything another person would expect to remain private.</p></div><aside><h2>Good submissions are</h2><ul><li>Original or clearly sourced</li><li>Easy to understand</li><li>Possible to answer</li><li>Respectful in context</li><li>Paired with a next sentence</li></ul></aside></div></section></div>`;
  const schema = { "@context": "https://schema.org", "@graph": [{ "@type": "ContactPage", url: absoluteUrl(route), name: "Submit to Pickup Line Lab", description: "Submit an original pickup line, correction, resource, or other feedback." }, breadcrumbSchema(breadcrumbs)] };
  return documentTemplate({ route, title: "Submit a Line or Contact Us", description: "Suggest an original pickup line, report a concern, recommend a dating resource, or send editorial feedback to Pickup Line Lab.", content, schema });
}

function privacyPage() {
  const route = "privacy/";
  const breadcrumbs = [{ label: "Home", route: "" }, { label: "Privacy & disclaimer", route }];
  const content = `<div class="site-shell"><header class="page-hero">${breadcrumb(route, breadcrumbs)}<p class="eyebrow">Privacy & disclaimer</p><h1>A small site with a small data footprint.</h1><p class="page-intro">Pickup Line Lab is a static website. It does not require an account, run advertising, or send your saved lines to a server.</p><span class="page-note">Effective ${friendlyDate(config.reviewedDate)}</span></header>
    <section class="section tight"><div class="prose"><h2>Information stored on your device</h2><p>When you use the Save button, the identifiers of your selected lines are stored in your browser’s local storage under <code>pickup-line-lab:saved:v1</code>. This information stays on that browser and device. You can remove individual saved lines with the same button or clear the site’s storage through your browser settings.</p><h2>Analytics and cookies</h2><p>This version does not include analytics, advertising pixels, accounts, or site-created cookies. GitHub Pages and your network provider may process ordinary request information needed to deliver the website. GitHub’s own terms and privacy statement apply to its hosting infrastructure.</p><h2>Submissions and outbound links</h2><p>Submission and contact links open GitHub, where GitHub’s privacy practices apply. Issues are public by default. Links to Swiperino and other outbound resources lead to separately operated sites that may use analytics, cookies, accounts, or commercial services of their own. A link is not an endorsement of every claim or practice on the destination site.</p><h2>Editorial disclaimer</h2><p>The site provides general entertainment and communication guidance for adults. It does not provide legal, medical, mental-health, crisis, or safety guarantees. People and situations differ; use your judgment, meet in public when appropriate, protect personal information, and seek qualified help when needed.</p><h2>Trademark notice</h2><p>Pickup Line Lab is a Swiperino project. Neither Pickup Line Lab nor Swiperino is affiliated with, sponsored by, or endorsed by Tinder, Bumble, Hinge, Match Group, or any other dating platform. Third-party names belong to their respective owners and are used only when needed to identify an external resource or context.</p><h2>Changes and questions</h2><p>Material changes will update the effective date on this page. Questions, deletion requests concerning a public submission, and correction reports can be opened through the project’s contact page.</p><a class="button primary" href="${escapeHtml(href(route, "submit/"))}">Contact the editors</a></div></section></div>`;
  const schema = { "@context": "https://schema.org", "@graph": [{ "@type": "WebPage", url: absoluteUrl(route), name: "Privacy and Disclaimer", description: "Privacy practices, local storage information, third-party link notice, and editorial disclaimer.", dateModified: config.reviewedDate }, breadcrumbSchema(breadcrumbs)] };
  return documentTemplate({ route, title: "Privacy & Disclaimer", description: "Pickup Line Lab privacy practices, browser storage details, outbound-link notice, editorial disclaimer, and trademark notice.", content, schema });
}

function notFoundPage() {
  const route = "404.html";
  const content = `<div class="site-shell not-found"><div class="not-found-inner"><span class="not-found-code">404</span><p class="eyebrow">That line went nowhere</p><h1>Let’s try a better opener.</h1><p>The page may have moved, but the full library is still waiting.</p><div class="button-row" style="justify-content:center"><a class="button primary" href="${escapeHtml(href(route, ""))}">Go home</a><a class="button" href="${escapeHtml(href(route, "pickup-lines/"))}">Browse all lines</a></div></div></div>`;
  const schema = { "@context": "https://schema.org", "@type": "WebPage", name: "Page not found", url: absoluteUrl(route) };
  return documentTemplate({ route, title: "Page Not Found", description: "The requested Pickup Line Lab page could not be found. Return home or browse the complete line library.", content, robots: "noindex, follow", schema });
}

function friendlyDate(value) {
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${value}T00:00:00Z`));
}

function slugify(value) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function sitemapXml() {
  const entries = pages.map((route) => `  <url>\n    <loc>${escapeXml(absoluteUrl(route))}</loc>\n    <lastmod>${config.reviewedDate}</lastmod>\n  </url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

function escapeXml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");
}
