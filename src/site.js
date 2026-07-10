document.documentElement.classList.add("js");

const storageKey = "pickup-line-lab:saved:v1";
let toastTimer;

function readSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeSaved(saved) {
  try {
    localStorage.setItem(storageKey, JSON.stringify([...saved]));
    return true;
  } catch {
    return false;
  }
}

const savedLines = readSaved();

function showToast(message) {
  const toast = document.querySelector("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.append(helper);
    helper.select();
    const copied = document.execCommand("copy");
    helper.remove();
    return copied;
  }
}

function parseLineData() {
  const element = document.querySelector("#line-data");
  if (!element) return [];
  try {
    const parsed = JSON.parse(element.textContent);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const allLines = parseLineData();
const linesById = new Map(allLines.map((line) => [line.id, line]));

function lineFromButton(button) {
  const id = button.dataset.lineId;
  if (linesById.has(id)) return linesById.get(id);
  const card = button.closest("[data-line]");
  if (!card) return null;
  return {
    id,
    text: card.querySelector(".line-quote")?.textContent?.replace(/^“|”$/g, "") || ""
  };
}

function shareUrlFor(line) {
  const libraryLink = document.querySelector("[data-library-url]")?.dataset.libraryUrl;
  if (libraryLink) return new URL(`${libraryLink}#line-${line.id}`, window.location.href).href;
  const url = new URL(window.location.href);
  url.hash = `line-${line.id}`;
  return url.href;
}

function updateSaveButtons() {
  document.querySelectorAll('[data-action="save"]').forEach((button) => {
    const isSaved = savedLines.has(button.dataset.lineId);
    button.setAttribute("aria-pressed", String(isSaved));
    button.querySelector("[data-save-label]")?.replaceChildren(isSaved ? "Saved" : "Save");
  });
}

async function handleAction(button) {
  const line = lineFromButton(button);
  if (!line) return;

  switch (button.dataset.action) {
    case "copy": {
      const copied = await copyText(line.text);
      showToast(copied ? "Line copied." : "Couldn’t copy automatically.");
      break;
    }
    case "save": {
      if (savedLines.has(line.id)) {
        savedLines.delete(line.id);
        showToast("Removed from saved lines.");
      } else {
        savedLines.add(line.id);
        showToast("Saved on this device.");
      }
      if (!writeSaved(savedLines)) showToast("Browser storage is unavailable.");
      updateSaveButtons();
      applyFilters();
      break;
    }
    case "share": {
      const shareData = {
        title: "Pickup Line Lab",
        text: line.text,
        url: shareUrlFor(line)
      };
      const copyShareText = async () => {
        const copied = await copyText(`${line.text}\n${shareData.url}`);
        showToast(copied ? "Line and link copied." : "Sharing was unavailable.");
      };
      if (navigator.share) {
        try {
          await navigator.share(shareData);
        } catch (error) {
          if (error?.name !== "AbortError") await copyShareText();
        }
      } else {
        await copyShareText();
      }
      break;
    }
  }
}

document.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action]");
  if (actionButton) handleAction(actionButton);
});

const navToggle = document.querySelector("#nav-toggle");
const siteNav = document.querySelector("#site-nav");

navToggle?.addEventListener("click", () => {
  const isOpen = siteNav?.classList.toggle("open") || false;
  navToggle.setAttribute("aria-expanded", String(isOpen));
  navToggle.textContent = isOpen ? "Close" : "Menu";
});

siteNav?.addEventListener("click", (event) => {
  if (!event.target.closest("a") || !navToggle) return;
  siteNav.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
  navToggle.textContent = "Menu";
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && siteNav?.classList.contains("open")) {
    siteNav.classList.remove("open");
    navToggle?.setAttribute("aria-expanded", "false");
    if (navToggle) navToggle.textContent = "Menu";
    navToggle?.focus();
  }
});

const randomizer = document.querySelector("#randomizer");
let currentRandomId = randomizer?.dataset.currentLine || "";

function titleCase(value) {
  return value.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function renderRandom(line) {
  if (!randomizer || !line) return;
  currentRandomId = line.id;
  randomizer.dataset.currentLine = line.id;
  randomizer.querySelector("[data-random-quote]").textContent = `“${line.text}”`;
  randomizer.querySelector("[data-random-note]").textContent = line.note;
  randomizer.querySelector("[data-random-followup]").textContent = line.followup;
  const chips = randomizer.querySelector("[data-random-chips]");
  if (chips) {
    chips.replaceChildren();
    [line.category, ...line.situations].forEach((label, index) => {
      const chip = document.createElement("span");
      chip.className = index === 0 ? `chip category-${line.category}` : "chip";
      chip.textContent = titleCase(label);
      chips.append(chip);
    });
  }
  randomizer.querySelectorAll("[data-action]").forEach((button) => {
    button.dataset.lineId = line.id;
  });
  updateSaveButtons();
}

function randomCandidates() {
  const category = document.querySelector("#random-category")?.value || "all";
  const situation = document.querySelector("#random-situation")?.value || "all";
  return allLines.filter((line) => {
    return (category === "all" || line.category === category)
      && (situation === "all" || line.situations.includes(situation));
  });
}

function chooseRandom() {
  let candidates = randomCandidates();
  if (candidates.length > 1) candidates = candidates.filter((line) => line.id !== currentRandomId);
  if (!candidates.length) {
    showToast("No lines match those filters yet.");
    return;
  }
  renderRandom(candidates[Math.floor(Math.random() * candidates.length)]);
}

document.querySelector("#new-random")?.addEventListener("click", chooseRandom);
document.querySelector("#random-category")?.addEventListener("change", chooseRandom);
document.querySelector("#random-situation")?.addEventListener("change", chooseRandom);

const searchInput = document.querySelector("#line-search");
const categoryFilter = document.querySelector("#category-filter");
const situationFilter = document.querySelector("#situation-filter");
const savedFilter = document.querySelector("#saved-filter");
const resultsCount = document.querySelector("#results-count");
const emptyState = document.querySelector("#empty-state");
const lineCards = [...document.querySelectorAll("[data-line]")];

function applyFilters() {
  if (!lineCards.length) return;
  const query = searchInput?.value.trim().toLocaleLowerCase() || "";
  const category = categoryFilter?.value || "all";
  const situation = situationFilter?.value || "all";
  const savedOnly = savedFilter?.checked || false;
  let visible = 0;

  lineCards.forEach((card) => {
    const searchText = card.dataset.search || "";
    const matchesQuery = !query || searchText.includes(query);
    const matchesCategory = category === "all" || card.dataset.category === category;
    const situations = (card.dataset.situations || "").split(" ");
    const matchesSituation = situation === "all" || situations.includes(situation);
    const matchesSaved = !savedOnly || savedLines.has(card.dataset.lineId);
    const show = matchesQuery && matchesCategory && matchesSituation && matchesSaved;
    card.hidden = !show;
    if (show) visible += 1;
  });

  if (resultsCount) resultsCount.textContent = `${visible} ${visible === 1 ? "line" : "lines"} shown`;
  emptyState?.classList.toggle("visible", visible === 0);
}

[searchInput, categoryFilter, situationFilter, savedFilter].forEach((control) => {
  control?.addEventListener(control === searchInput ? "input" : "change", applyFilters);
});

document.querySelector("#clear-filters")?.addEventListener("click", () => {
  if (searchInput) searchInput.value = "";
  if (categoryFilter) categoryFilter.value = "all";
  if (situationFilter) situationFilter.value = "all";
  if (savedFilter) savedFilter.checked = false;
  applyFilters();
  searchInput?.focus();
});

updateSaveButtons();
applyFilters();

if (window.location.hash.startsWith("#line-")) {
  const target = document.querySelector(window.location.hash);
  window.setTimeout(() => target?.scrollIntoView({ block: "center" }), 150);
}
