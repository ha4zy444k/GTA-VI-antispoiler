const ENABLED_KEY = "gtaShieldEnabled";
const IGNORED_KEY = "gtaShieldIgnoredSites";
const KEYWORDS_KEY = "gtaShieldCustomKeywords";
const REPO_URL = "https://github.com/ha4zy444k/GTA-VI-antispoiler";

const toggle = document.getElementById("toggle");
const status = document.getElementById("status");
const description = document.getElementById("description");

const siteInput = document.getElementById("siteInput");
const addSiteBtn = document.getElementById("addSite");
const addCurrentBtn = document.getElementById("addCurrent");
const siteListEl = document.getElementById("siteList");

const keywordInput = document.getElementById("keywordInput");
const addKeywordBtn = document.getElementById("addKeyword");
const keywordListEl = document.getElementById("keywordList");

const openRepoBtn = document.getElementById("openRepo");

function normalizeDomain(raw) {
  let val = String(raw || "").trim().toLowerCase();
  if (!val) return "";
  val = val.replace(/^[a-z]+:\/\//i, "");
  val = val.split("/")[0].split("?")[0].split("#")[0];
  val = val.replace(/:\d+$/, "");
  val = val.replace(/^www\./, "").trim();
  if (!val || !val.includes(".")) return "";
  return val;
}

function normalizeKeyword(raw) {
  return String(raw || "")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim();
}

function renderStatus(enabled) {
  status.textContent = enabled ? "Защита активна" : "Защита отключена";
  description.textContent = enabled
    ? "GTA VI, Rockstar и свои слова размываются."
    : "Контент больше не проверяется.";
  toggle.textContent = enabled ? "Отключить защиту" : "Включить защиту";
  toggle.classList.toggle("off", !enabled);
}

function renderList(container, items, storageKey, emptyText, onRemove) {
  container.innerHTML = "";
  if (!Array.isArray(items) || items.length === 0) {
    const hint = document.createElement("div");
    hint.className = "empty-hint";
    hint.textContent = emptyText;
    container.appendChild(hint);
    return;
  }

  for (const item of items) {
    const row = document.createElement("div");
    row.className = "site-item";

    const label = document.createElement("span");
    label.textContent = item;

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn-del";
    delBtn.title = "Удалить";
    delBtn.textContent = "×";
    delBtn.addEventListener("click", async () => {
      const data = await chrome.storage.local.get(storageKey);
      const current = Array.isArray(data[storageKey]) ? data[storageKey] : [];
      const next = current.filter(x => x !== item);
      await chrome.storage.local.set({ [storageKey]: next });
      onRemove(next);
    });

    row.appendChild(label);
    row.appendChild(delBtn);
    container.appendChild(row);
  }
}

async function addDomainValue(rawValue) {
  const domain = normalizeDomain(rawValue);
  if (!domain) return;

  const data = await chrome.storage.local.get(IGNORED_KEY);
  const current = Array.isArray(data[IGNORED_KEY]) ? data[IGNORED_KEY] : [];
  if (!current.includes(domain)) {
    const next = [...current, domain];
    await chrome.storage.local.set({ [IGNORED_KEY]: next });
    renderList(siteListEl, next, IGNORED_KEY, "Список пуст", updated => renderList(siteListEl, updated, IGNORED_KEY, "Список пуст", arguments.callee));
  }
  siteInput.value = "";
}

async function addKeywordValue(rawValue) {
  const kw = normalizeKeyword(rawValue);
  if (!kw || kw.length < 2) return;

  const data = await chrome.storage.local.get(KEYWORDS_KEY);
  const current = Array.isArray(data[KEYWORDS_KEY]) ? data[KEYWORDS_KEY] : [];
  const exists = current.some(x => x.toLowerCase() === kw.toLowerCase());
  if (!exists) {
    const next = [...current, kw];
    await chrome.storage.local.set({ [KEYWORDS_KEY]: next });
    renderList(keywordListEl, next, KEYWORDS_KEY, "Нет своих слов", updated => renderList(keywordListEl, updated, KEYWORDS_KEY, "Нет своих слов", arguments.callee));
  }
  keywordInput.value = "";
}

function syncLists(sites, keywords) {
  renderList(siteListEl, sites, IGNORED_KEY, "Список пуст", nextSites => {
    syncLists(nextSites, keywords);
  });
  renderList(keywordListEl, keywords, KEYWORDS_KEY, "Нет своих слов", nextKeywords => {
    syncLists(sites, nextKeywords);
  });
}

chrome.storage.local.get([ENABLED_KEY, IGNORED_KEY, KEYWORDS_KEY], result => {
  renderStatus(result[ENABLED_KEY] !== false);
  const sites = Array.isArray(result[IGNORED_KEY]) ? result[IGNORED_KEY] : [];
  const keywords = Array.isArray(result[KEYWORDS_KEY]) ? result[KEYWORDS_KEY] : [];
  syncLists(sites, keywords);
});

toggle.addEventListener("click", async () => {
  const result = await chrome.storage.local.get(ENABLED_KEY);
  const next = result[ENABLED_KEY] === false;
  await chrome.storage.local.set({ [ENABLED_KEY]: next });
  renderStatus(next);
});

addSiteBtn.addEventListener("click", async () => {
  await addDomainValue(siteInput.value);
  const data = await chrome.storage.local.get([IGNORED_KEY, KEYWORDS_KEY]);
  syncLists(
    Array.isArray(data[IGNORED_KEY]) ? data[IGNORED_KEY] : [],
    Array.isArray(data[KEYWORDS_KEY]) ? data[KEYWORDS_KEY] : []
  );
});

siteInput.addEventListener("keydown", async e => {
  if (e.key === "Enter") {
    e.preventDefault();
    await addDomainValue(siteInput.value);
    const data = await chrome.storage.local.get([IGNORED_KEY, KEYWORDS_KEY]);
    syncLists(
      Array.isArray(data[IGNORED_KEY]) ? data[IGNORED_KEY] : [],
      Array.isArray(data[KEYWORDS_KEY]) ? data[KEYWORDS_KEY] : []
    );
  }
});

addCurrentBtn.addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url) {
      const parsed = new URL(tab.url);
      await addDomainValue(parsed.hostname);
      const data = await chrome.storage.local.get([IGNORED_KEY, KEYWORDS_KEY]);
      syncLists(
        Array.isArray(data[IGNORED_KEY]) ? data[IGNORED_KEY] : [],
        Array.isArray(data[KEYWORDS_KEY]) ? data[KEYWORDS_KEY] : []
      );
    }
  } catch (_) {
    // Ignore non-http(s) tabs such as chrome://
  }
});

addKeywordBtn.addEventListener("click", async () => {
  await addKeywordValue(keywordInput.value);
  const data = await chrome.storage.local.get([IGNORED_KEY, KEYWORDS_KEY]);
  syncLists(
    Array.isArray(data[IGNORED_KEY]) ? data[IGNORED_KEY] : [],
    Array.isArray(data[KEYWORDS_KEY]) ? data[KEYWORDS_KEY] : []
  );
});

keywordInput.addEventListener("keydown", async e => {
  if (e.key === "Enter") {
    e.preventDefault();
    await addKeywordValue(keywordInput.value);
    const data = await chrome.storage.local.get([IGNORED_KEY, KEYWORDS_KEY]);
    syncLists(
      Array.isArray(data[IGNORED_KEY]) ? data[IGNORED_KEY] : [],
      Array.isArray(data[KEYWORDS_KEY]) ? data[KEYWORDS_KEY] : []
    );
  }
});

openRepoBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: REPO_URL });
});