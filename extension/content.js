(() => {
  "use strict";

  if (window.__gtaSpoilerShieldLoaded) return;
  window.__gtaSpoilerShieldLoaded = true;

  const STORAGE_KEY = "gtaShieldEnabled";
  const IGNORED_KEY = "gtaShieldIgnoredSites";
  const KEYWORDS_KEY = "gtaShieldCustomKeywords";

  const BLOCKED_CLASS = "gta-shield-blocked";
  const TELEGRAM_BLUR_CLASS = "gta-shield-telegram-blur";
  const REVEALED_ATTR = "data-gta-shield-revealed";
  const OVERLAY_CLASS = "gta-shield-reveal-overlay";

  // Match both Latin and Cyrillic spellings, including common separators.
  const GTA_RULES = [
    /grand[\s._-]*theft[\s._-]*auto[\s._-]*(?:6|vi|six|шесть|ви)/i,
    /(?:^|[^a-z0-9])g[\s._-]*t[\s._-]*a[\s._-]*(?:6|vi|six)(?:$|[^a-z0-9])/i,
    /(?:^|[^a-z0-9])gta[\s._-]*(?:6|vi|six)(?:$|[^a-z0-9])/i,
    /г[\s._-]*т[\s._-]*а[\s._-]*(?:6|vi|ви|six|шесть)(?:$|[^а-яёa-z0-9])/i,
    /(?:^|[^а-яёa-z0-9])гта[\s._-]*(?:6|vi|ви|six|шесть)(?:$|[^а-яёa-z0-9])/i,
    /(?:^|[^a-z0-9])(?:gta|гта|гta)(?:6|vi|ви|six|шесть)(?:$|[^a-z0-9а-яё])/i,
    /\bgtavi\b/i,
    /\bgta6\b/i,
    /гтави/i,
    /гта6/i
  ];

  // Rockstar Games rules (English + Russian inflections, separators, obfuscation,
  // while guarding against over-broad matches like unrelated "роки"/Rocky).
  const ROCKSTAR_RULES = [
    // Rockstar Games / Rockstar North / Rockstar standalone
    /(?:^|[^a-z0-9а-яё])r[\s._-]*o[\s._-]*c[\s._-]*k[\s._-]*s[\s._-]*t[\s._-]*a[\s._-]*r(?:\s*[\s._-]*g[\s._-]*a[\s._-]*m[\s._-]*e[\s._-]*s|\s*[\s._-]*n[\s._-]*o[\s._-]*r[\s._-]*t[\s._-]*h)?(?:$|[^a-z0-9а-яё])/i,
    // R* / R *
    /(?:^|[^a-z0-9а-яё])r[\s._-]*\*+(?:$|[^a-z0-9а-яё])/i,
    // RSG (Rockstar Games abbreviation)
    /(?:^|[^a-z0-9а-яё])r[\s._-]*s[\s._-]*g(?:$|[^a-z0-9а-яё])/i,
    // Russian: Рокстар / Рокстар Геймс / Рокстаровцы / Рокстаровский... / Рокстаров
    /(?:^|[^a-z0-9а-яё])p[\s._-]*o[\s._-]*k[\s._-]*c[\s._-]*t[\s._-]*a[\s._-]*p(?:\s*[\s._-]*г[\s._-]*e[\s._-]*и[\s._-]*м[\s._-]*c|[\s._-]*o[\s._-]*b[\s._-]*ц[\s._-]*ы|[\s._-]*o[\s._-]*b[\s._-]*c[\s._-]*k[\s._-]*и[\s._-]*и|[\s._-]*o[\s._-]*b[\s._-]*c[\s._-]*k[\s._-]*a[\s._-]*я|[\s._-]*o[\s._-]*b[\s._-]*c[\s._-]*k[\s._-]*o[\s._-]*e|[\s._-]*o[\s._-]*b[\s._-]*c[\s._-]*k[\s._-]*и[\s._-]*e|[\s._-]*o[\s._-]*b)?(?:$|[^a-z0-9а-яё])/i,
    // Russian short form "Роки" / "Рокки": only when paired with gaming/GTA/Rockstar context
    /(?:^|[^a-z0-9а-яё])p[\s._-]*o[\s._-]*k+[\s._-]*и(?:$|[^a-z0-9а-яё])(?=.*(?:gta|гта|grand\s*theft|rockstar|рокстар|игр|трейлер|релиз|анонс|мисс|сюжет|персонаж|lucia|люсия|jason|джейсон|vice|вайс))/i
  ];

  const RULES = [...GTA_RULES, ...ROCKSTAR_RULES];

  const CARD_SELECTORS = [
    // Search engines
    "#search .MjjYud",
    "#rso .MjjYud",
    "#b_results .b_algo",
    "#web .result",
    "[data-testid='result']",
    ".serp-item",
    ".search-result",
    ".searchResult",
    // Common news/feed cards
    "ytd-rich-item-renderer",
    "ytd-video-renderer",
    "ytd-compact-video-renderer",
    "ytd-grid-video-renderer",
    "yt-lockup-view-model",
    "shreddit-post",
    "[data-testid='post-container']",
    ".feed_row",
    ".wall_post",
    // Twitch
    '[data-a-target="preview-card"]',
    '[data-a-target="video-card"]',
    '[data-a-target="live-channel-card"]'
  ];

  const TEXT_SELECTORS = [
    "h1", "h2", "h3", "h4",
    "a",
    "[aria-label]",
    "[title]",
    "[data-a-target='preview-card-title']",
    "[data-a-target='preview-card-game-link']",
    "[data-a-target='preview-card-channel-link']",
    "[data-a-target='video-card-title']",
    "[data-a-target='live-channel-card-title']",
    "#video-title",
    "#video-title-link"
  ].join(",");

  const YOUTUBE_CARD_SELECTORS = [
    "ytd-rich-item-renderer",
    "ytd-video-renderer",
    "ytd-compact-video-renderer",
    "ytd-grid-video-renderer",
    "ytd-playlist-video-renderer",
    "ytd-reel-item-renderer",
    "ytm-rich-item-renderer",
    "yt-lockup-view-model"
  ].join(",");

  const YOUTUBE_FORBIDDEN_CONTAINERS =
    "ytd-app, ytd-page-manager, ytd-browse, ytd-rich-grid-renderer, " +
    "ytd-two-column-browse-results-renderer, #primary, #page-manager";

  const SEARCH_FORBIDDEN_CONTAINERS =
    "#search, #rso, #center_col, #rcnt, #b_results, #web, main, [role='main'], " +
    "[role='navigation'], header, footer, nav";

  const EYE_SVG = `
    <svg class="gta-shield-eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    </svg>
  `;

  const style = document.createElement("style");
  style.textContent = `
    .${BLOCKED_CLASS} {
      position: relative !important;
      user-select: none !important;
    }
    .${BLOCKED_CLASS} > :not(.${OVERLAY_CLASS}) {
      filter: blur(18px) !important;
      transition: filter 0.12s ease !important;
    }
    .${TELEGRAM_BLUR_CLASS} {
      position: relative !important;
      filter: blur(14px) !important;
      user-select: none !important;
      transition: filter 0.12s ease !important;
    }
    .${OVERLAY_CLASS} {
      position: absolute !important;
      inset: 0 !important;
      z-index: 2147483646 !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 10px !important;
      padding: 14px !important;
      background: rgba(10, 10, 12, 0.72) !important;
      backdrop-filter: blur(4px) !important;
      opacity: 0 !important;
      pointer-events: none !important;
      transition: opacity 0.14s ease !important;
      text-align: center !important;
      font-family: Arial, sans-serif !important;
    }
    .${BLOCKED_CLASS}:hover > .${OVERLAY_CLASS},
    .${BLOCKED_CLASS}:focus-within > .${OVERLAY_CLASS} {
      opacity: 1 !important;
      pointer-events: auto !important;
    }
    .gta-shield-eye-wrap {
      width: 44px !important;
      height: 44px !important;
      border-radius: 999px !important;
      background: rgba(200, 255, 61, 0.16) !important;
      border: 1.5px solid #c8ff3d !important;
      color: #c8ff3d !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5) !important;
    }
    .gta-shield-eye-icon {
      width: 22px !important;
      height: 22px !important;
      display: block !important;
    }
    .gta-shield-warning-title {
      color: #ffffff !important;
      font-size: 15px !important;
      font-weight: 800 !important;
      line-height: 1.25 !important;
      letter-spacing: 0.2px !important;
      max-width: 340px !important;
      text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85) !important;
    }
    .gta-shield-warning-sub {
      color: #d4d4d8 !important;
      font-size: 11px !important;
      line-height: 1.35 !important;
      max-width: 320px !important;
    }
    .gta-shield-confirm-btn {
      margin-top: 2px !important;
      padding: 7px 14px !important;
      border-radius: 7px !important;
      border: 0 !important;
      background: #c8ff3d !important;
      color: #111111 !important;
      font-size: 12px !important;
      font-weight: 700 !important;
      cursor: pointer !important;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45) !important;
    }
    .gta-shield-confirm-btn:hover {
      filter: brightness(1.06) !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);

  let enabled = true;
  let ignoredSites = [];
  let customKeywords = [];
  let observer = null;
  let scanTimer = null;
  let pendingRoot = null;

  function safeMatches(el, selector) {
    if (!(el instanceof Element)) return false;
    try {
      return el.matches(selector);
    } catch (_) {
      return false;
    }
  }

  function safeClosest(el, selector) {
    if (!(el instanceof Element)) return null;
    try {
      return el.closest(selector);
    } catch (_) {
      return null;
    }
  }

  function safeRect(el) {
    if (!(el instanceof Element) || typeof el.getBoundingClientRect !== "function") return null;
    try {
      return el.getBoundingClientRect();
    } catch (_) {
      return null;
    }
  }

  function normalize(text) {
    return String(text || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\u200B-\u200D\uFEFF\u00AD\u2060-\u206F]/g, "")
      .replace(/[аА]/g, "a")
      .replace(/[еЕёЁ]/g, "e")
      .replace(/[оО]/g, "o")
      .replace(/[рР]/g, "p")
      .replace(/[сС]/g, "c")
      .replace(/[хХ]/g, "x")
      .replace(/[уУ]/g, "y")
      .replace(/[кК]/g, "k")
      .replace(/[мМ]/g, "m")
      .replace(/[тТ]/g, "t")
      .replace(/[вВ]/g, "b")
      .replace(/[нН]/g, "h")
      .replace(/[іІ]/g, "i")
      .replace(/[јЈ]/g, "j")
      .replace(/[0]/g, "o")
      .replace(/\s+/g, " ")
      .trim();
  }

  function containsCustomKeyword(raw, normalized) {
    if (!Array.isArray(customKeywords) || customKeywords.length === 0) return false;
    for (const kw of customKeywords) {
      const cleanRaw = String(kw || "").normalize("NFKC").toLowerCase().trim();
      if (!cleanRaw) continue;
      if (raw.includes(cleanRaw)) return true;

      const cleanNorm = normalize(cleanRaw);
      if (cleanNorm && normalized.includes(cleanNorm)) return true;
    }
    return false;
  }

  function containsSpoiler(text) {
    if (!text) return false;
    const raw = String(text).normalize("NFKC").toLowerCase();
    if (raw.length > 12000) return false;
    const normalized = normalize(raw);
    if (RULES.some(rule => rule.test(raw) || rule.test(normalized))) {
      return true;
    }
    return containsCustomKeyword(raw, normalized);
  }

  function hostIs(host) {
    const current = location.hostname.toLowerCase().replace(/^www\./, "");
    const target = String(host || "").toLowerCase().replace(/^www\./, "");
    if (!target) return false;
    return current === target || current.endsWith("." + target);
  }

  function isIgnoredSite() {
    return ignoredSites.some(site => hostIs(site));
  }

  function isEffectivelyActive() {
    return enabled && !isIgnoredSite();
  }

  function isYouTube() {
    return hostIs("youtube.com") || location.hostname === "youtu.be";
  }

  function isTwitch() {
    return hostIs("twitch.tv");
  }

  function isTelegram() {
    return hostIs("telegram.org") || hostIs("t.me");
  }

  function isSearchPage() {
    const h = location.hostname.toLowerCase();
    const p = location.pathname.toLowerCase();
    return (
      h.includes("google.") && (p.startsWith("/search") || location.search.includes("q="))
    ) || (
      h.includes("bing.") && p.startsWith("/search")
    ) || (
      h.includes("yandex.") && p.startsWith("/search")
    ) || (
      h.includes("duckduckgo.")
    );
  }

  function isRevealed(element) {
    return element instanceof Element && element.getAttribute(REVEALED_ATTR) === "1";
  }

  function isBlocked(element) {
    return Boolean(
      safeClosest(element, "." + BLOCKED_CLASS) ||
      safeClosest(element, "." + TELEGRAM_BLUR_CLASS)
    );
  }

  function isOversizedPageContainer(element) {
    if (!(element instanceof Element)) return true;
    if (element === document.body || element === document.documentElement) return true;
    if (safeMatches(element, "html, body, main, #page-manager, ytd-app, ytd-page-manager")) return true;

    const r = safeRect(element);
    if (r && r.width > window.innerWidth * 0.78 && r.height > window.innerHeight * 0.78) {
      return true;
    }
    return false;
  }

  function revealElement(element) {
    if (!(element instanceof Element)) return;
    element.setAttribute(REVEALED_ATTR, "1");
    element.classList.remove(BLOCKED_CLASS);
    element.classList.remove(TELEGRAM_BLUR_CLASS);
    element.querySelectorAll(":scope > ." + OVERLAY_CLASS).forEach(ov => ov.remove());
  }

  function attachRevealOverlay(element) {
    if (!(element instanceof Element)) return;
    if (element.querySelector(":scope > ." + OVERLAY_CLASS)) return;

    const overlay = document.createElement("div");
    overlay.className = OVERLAY_CLASS;

    const eyeWrap = document.createElement("div");
    eyeWrap.className = "gta-shield-eye-wrap";
    eyeWrap.innerHTML = EYE_SVG;

    const title = document.createElement("div");
    title.className = "gta-shield-warning-title";
    title.textContent = "ВОЗМОЖНЫЙ СПОЙЛЕР БУДЕТ РАСКРЫТ";

    const sub = document.createElement("div");
    sub.className = "gta-shield-warning-sub";
    sub.textContent = "После подтверждения размытие с этого блока снимется и вы увидите исходный материал.";

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.className = "gta-shield-confirm-btn";
    confirmBtn.textContent = "Показать на свой страх и риск";

    // Prevent clicks inside overlay from opening underlying links before confirmation.
    overlay.addEventListener("click", e => {
      if (e.target !== confirmBtn && !confirmBtn.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    });

    confirmBtn.addEventListener("click", e => {
      e.preventDefault();
      e.stopPropagation();
      revealElement(element);
    });

    overlay.appendChild(eyeWrap);
    overlay.appendChild(title);
    overlay.appendChild(sub);
    overlay.appendChild(confirmBtn);
    element.appendChild(overlay);
  }

  function block(element, reason) {
    if (!(element instanceof Element)) return;
    if (isRevealed(element)) return;
    if (isOversizedPageContainer(element)) return;
    if (element.classList.contains(BLOCKED_CLASS) || isBlocked(element)) return;
    element.classList.add(BLOCKED_CLASS);
    attachRevealOverlay(element);
    console.info("[Spoiler Shield] Hidden:", reason || "matching content", element);
  }

  function elementText(element) {
    if (!(element instanceof Element)) return "";
    return [
      element.innerText || element.textContent || "",
      element.getAttribute("aria-label") || "",
      element.getAttribute("title") || "",
      element.getAttribute("alt") || ""
    ].join(" ");
  }

  function findClosestKnownCard(element) {
    return safeClosest(element, CARD_SELECTORS.join(","));
  }

  function isSearchOrInteractiveUI(element) {
    if (!(element instanceof Element)) return true;
    if (safeClosest(element, "." + OVERLAY_CLASS)) return true;

    if (safeMatches(
      element,
      "input, textarea, select, option, button, [contenteditable='true'], " +
      "[role='textbox'], [role='combobox'], [role='searchbox']"
    )) return true;

    if (safeClosest(
      element,
      "form, [role='search'], search, " +
      "input, textarea, select, [contenteditable='true'], " +
      "[role='textbox'], [role='combobox'], [role='searchbox']"
    )) return true;

    if (element.querySelector(
      "input, textarea, [role='searchbox'], [role='combobox'], [contenteditable='true']"
    )) return true;

    return false;
  }

  function findSearchResultTarget(element) {
    if (!(element instanceof Element) || isSearchOrInteractiveUI(element)) return null;
    if (safeMatches(element, SEARCH_FORBIDDEN_CONTAINERS)) return null;

    let candidate = safeClosest(
      element,
      "li, tr, [role='listitem'], [data-snc], [data-snf], [class*='snippet'], [class*='sitelink']"
    ) || element;

    if (safeMatches(candidate, SEARCH_FORBIDDEN_CONTAINERS)) {
      candidate = element;
    }

    for (let step = 0; step < 2 && candidate && candidate.parentElement; step++) {
      const parent = candidate.parentElement;
      if (parent === document.body || parent === document.documentElement) break;
      if (safeMatches(parent, SEARCH_FORBIDDEN_CONTAINERS)) break;
      if (isSearchOrInteractiveUI(parent)) break;

      const r = safeRect(parent);
      if (r && (r.height > 260 || r.width > window.innerWidth * 0.72)) break;

      const linkCount = parent.querySelectorAll("a[href]").length;
      if (linkCount > 3) break;

      candidate = parent;
    }

    return candidate && !safeMatches(candidate, SEARCH_FORBIDDEN_CONTAINERS) ? candidate : null;
  }

  function findSmallGenericCard(element) {
    if (isSearchOrInteractiveUI(element)) return null;
    if (isSearchPage()) return findSearchResultTarget(element);

    let current = element;
    for (let depth = 0; depth < 5 && current && current.parentElement; depth++) {
      const parent = current.parentElement;
      if (parent === document.body || parent === document.documentElement) break;
      if (safeMatches(parent, "main, nav, header, footer, aside, form, [role='search'], search")) break;

      if (isSearchOrInteractiveUI(parent)) break;

      const text = (parent.innerText || "").trim();
      const hasLink = Boolean(parent.querySelector("a[href]"));
      const hasMedia = Boolean(parent.querySelector("img, video"));
      const hasHeading = Boolean(parent.querySelector("h1,h2,h3,h4"));

      if (text.length >= 25 && text.length <= 3500 &&
          (hasLink || hasMedia || hasHeading)) {
        current = parent;
        if (safeMatches(parent, "article, li, [role='listitem'], [class*='result'], [class*='card'], [class*='item']")) {
          return parent;
        }
      } else {
        break;
      }
    }
    return current && current !== document.body ? current : element;
  }

  function findGenericCard(element) {
    if (isSearchPage()) return findSearchResultTarget(element);
    return findClosestKnownCard(element) || findSmallGenericCard(element);
  }

  function inspectYouTube(element) {
    if (!(element instanceof Element) || isBlocked(element) || isRevealed(element)) return;
    if (safeMatches(element, YOUTUBE_FORBIDDEN_CONTAINERS)) return;

    const isCard = safeMatches(element, YOUTUBE_CARD_SELECTORS);
    const card = isCard ? element : safeClosest(element, YOUTUBE_CARD_SELECTORS);

    if (isCard) {
      const titles = element.querySelectorAll("#video-title, #video-title-link, a#thumbnail, h3 a, [aria-label], [title]");
      for (const node of titles) {
        if (containsSpoiler(elementText(node))) {
          block(element, "YouTube video card");
          return;
        }
      }
      return;
    }

    if (!card || safeMatches(card, YOUTUBE_FORBIDDEN_CONTAINERS) || isRevealed(card)) return;
    if (!containsSpoiler(elementText(element))) return;
    block(card, "YouTube title");
  }

  function twitchCategoryLinkMatches(link) {
    if (!(link instanceof HTMLAnchorElement)) return false;
    const href = (link.getAttribute("href") || "").toLowerCase();
    const categoryUrl = /\/directory\/category\/[^/?#]*(grand-theft-auto-vi|gta-6|gta-vi|gta6)/i.test(href);
    return categoryUrl || containsSpoiler(elementText(link));
  }

  function inspectTwitchCard(card) {
    if (!(card instanceof Element) || isBlocked(card) || isRevealed(card)) return;

    let match = containsSpoiler(elementText(card));

    if (!match) {
      card.querySelectorAll("a[href]").forEach(link => {
        if (twitchCategoryLinkMatches(link)) match = true;
      });
    }

    if (match) block(card, "Twitch stream/category card");
  }

  function inspectTwitch(root) {
    const path = location.pathname.toLowerCase();
    if (/\/directory\/category\/(grand-theft-auto-vi|gta-6|gta-vi|gta6)(\/|$)/i.test(path)) {
      const directory = document.querySelector('[data-a-target="directory-page"]') ||
                        document.querySelector("main");
      if (directory) block(directory, "Twitch GTA VI category page");
      return;
    }

    const cards = new Set();
    const selectors = [
      '[data-a-target="preview-card"]',
      '[data-a-target="video-card"]',
      '[data-a-target="live-channel-card"]',
      "article"
    ].join(",");

    if (root instanceof Element) {
      if (safeMatches(root, selectors)) cards.add(root);
      root.querySelectorAll(selectors).forEach(card => cards.add(card));
      root.querySelectorAll(
        '[data-a-target*="title"], [data-a-target*="game-link"], a[href*="/directory/category/"]'
      ).forEach(node => {
        const card = safeClosest(
          node,
          '[data-a-target="preview-card"], [data-a-target="video-card"], [data-a-target="live-channel-card"], article'
        );
        if (card) cards.add(card);
        else if (containsSpoiler(elementText(node))) block(node, "Twitch title/category");
      });
    } else {
      document.querySelectorAll(selectors).forEach(card => cards.add(card));
    }

    cards.forEach(inspectTwitchCard);
  }

  // -------------------------
  // TELEGRAM WEB (ISOLATED MODULE)
  // -------------------------
  const TelegramShield = (() => {
    const FORBIDDEN_TAGS = new Set([
      "HTML", "BODY", "MAIN", "ASIDE", "NAV", "HEADER", "FOOTER"
    ]);

    const FORBIDDEN_IDS_OR_CLASSES =
      "#Main, #LeftColumn, #LeftColumn-main, #MiddleColumn, #RightColumn, " +
      ".messages-layout, .Transition, .Transition_slide, .full-height, " +
      ".chat-list, .chatlist, .ChatList, .MessageList, .bubbles";

    const CHAT_ROW_SELECTORS = [
      "#LeftColumn-main .ListItem",
      "#LeftColumn .ListItem",
      ".chatlist-chat",
      "a.chatlist-chat",
      "[data-testid='chat-list-item']"
    ].join(",");

    const PREVIEW_SELECTORS = [
      ".subtitle",
      ".dialog-subtitle-span",
      ".last-message-text",
      ".user-last-message",
      ".last-message",
      "[class*='subtitle']",
      "[class*='last-message']"
    ].join(",");

    const MESSAGE_SELECTORS = [
      "#MiddleColumn .Message",
      "#MiddleColumn [data-message-id]",
      "#MiddleColumn .message-list-item",
      "#MiddleColumn .bubble",
      ".bubbles .bubble",
      "[data-testid='message']"
    ].join(",");

    const MESSAGE_TEXT_SELECTORS = [
      "#MiddleColumn .text-content",
      "#MiddleColumn .translatable-message",
      "#MiddleColumn .message-content",
      "#MiddleColumn .bubble-content",
      "#MiddleColumn .text"
    ].join(",");

    function isSafeElement(el) {
      if (!(el instanceof Element)) return false;
      if (FORBIDDEN_TAGS.has(el.tagName)) return false;
      if (el === document.body || el === document.documentElement) return false;
      if (safeMatches(el, FORBIDDEN_IDS_OR_CLASSES)) return false;
      if (isSearchOrInteractiveUI(el)) return false;

      const r = safeRect(el);
      if (r && (r.width > window.innerWidth * 0.7 || r.height > window.innerHeight * 0.7)) {
        return false;
      }

      return true;
    }

    function blurTelegram(el, reason) {
      if (!isSafeElement(el) || isBlocked(el) || isRevealed(el)) return;
      if (el.classList.contains(TELEGRAM_BLUR_CLASS)) return;
      el.classList.add(TELEGRAM_BLUR_CLASS);
      console.info("[Spoiler Shield] Hidden:", reason, el);
    }

    function isNonPreviewElement(node) {
      return Boolean(
        safeClosest(
          node,
          "img, video, svg, .Avatar, .avatar, .user-avatar, " +
          ".title, .peer-title, .dialog-title, h3, " +
          ".LastMessageMeta, .time, .message-time, [class*='time'], .Badge, .badge, .unread"
        )
      );
    }

    function inspectChatRow(row) {
      if (!(row instanceof Element)) return;
      if (safeClosest(row, "#MiddleColumn")) return;

      const previews = Array.from(row.querySelectorAll(PREVIEW_SELECTORS)).filter(node => {
        if (!(node instanceof Element)) return false;
        if (isNonPreviewElement(node)) return false;
        return true;
      });

      let matched = false;
      for (const preview of previews) {
        if (containsSpoiler(elementText(preview))) {
          blurTelegram(preview, "Telegram chat preview");
          matched = true;
        }
      }

      if (!matched && containsSpoiler(elementText(row))) {
        const rowRect = safeRect(row);
        const rowMidY = rowRect ? rowRect.top + rowRect.height * 0.5 : null;

        const leafPreviews = Array.from(row.querySelectorAll("span, p, div")).filter(el => {
          if (!(el instanceof Element)) return false;
          if (el.children.length > 3) return false;
          if (isNonPreviewElement(el)) return false;
          const t = (el.innerText || "").trim();
          if (!t || t.length > 260) return false;
          if (rowMidY !== null) {
            const r = safeRect(el);
            if (r && r.top < rowMidY - 6) return false;
          }
          return true;
        });

        for (const node of leafPreviews) {
          if (containsSpoiler(elementText(node))) {
            blurTelegram(node, "Telegram chat preview text");
          }
        }
      }
    }

    function inspectMessage(msg) {
      if (!(msg instanceof Element)) return;
      if (safeClosest(msg, "#LeftColumn, #LeftColumn-main")) return;
      if (!containsSpoiler(elementText(msg))) return;

      const card = safeClosest(msg, ".Message, [data-message-id], .message-list-item, .bubble, [data-testid='message']");
      blurTelegram(card || msg, "Telegram message");
    }

    function inspect(root = document) {
      if (!root) return;

      const rows = new Set();
      if (root instanceof Element && safeMatches(root, CHAT_ROW_SELECTORS)) {
        rows.add(root);
      }
      if (root.querySelectorAll) {
        root.querySelectorAll(CHAT_ROW_SELECTORS).forEach(r => rows.add(r));
      }
      rows.forEach(inspectChatRow);

      const messages = new Set();
      if (root instanceof Element && safeMatches(root, MESSAGE_SELECTORS)) {
        messages.add(root);
      }
      if (root.querySelectorAll) {
        root.querySelectorAll(MESSAGE_SELECTORS).forEach(m => messages.add(m));
      }
      messages.forEach(inspectMessage);

      if (root.querySelectorAll) {
        root.querySelectorAll(MESSAGE_TEXT_SELECTORS).forEach(node => {
          if (isBlocked(node) || isRevealed(node)) return;
          if (safeClosest(node, "#LeftColumn, #LeftColumn-main")) return;
          if (!containsSpoiler(elementText(node))) return;
          const card = safeClosest(node, ".Message, [data-message-id], .message-list-item, .bubble, [data-testid='message']");
          blurTelegram(card || node, "Telegram message text");
        });
      }
    }

    function clearAll() {
      document.querySelectorAll("." + OVERLAY_CLASS).forEach(ov => ov.remove());
      document
        .querySelectorAll("." + BLOCKED_CLASS + ", ." + TELEGRAM_BLUR_CLASS)
        .forEach(el => {
          el.classList.remove(BLOCKED_CLASS);
          el.classList.remove(TELEGRAM_BLUR_CLASS);
        });
    }

    return { inspect, clearAll };
  })();

  function inspectGeneric(element) {
    if (!(element instanceof Element) || isBlocked(element) || isRevealed(element)) return;
    if (element === document.body || element === document.documentElement) return;

    if (isSearchOrInteractiveUI(element)) return;

    const text = elementText(element);
    if (!containsSpoiler(text)) return;

    const card = findGenericCard(element);
    if (!card || isSearchOrInteractiveUI(card) || isRevealed(card)) return;

    block(card, "search/page result row");
  }

  function scan(root = document) {
    if (!isEffectivelyActive()) return;

    try {
      if (isTwitch()) {
        inspectTwitch(root);
        return;
      }

      if (isTelegram()) {
        TelegramShield.inspect(root);
        return;
      }

      if (root instanceof Element) {
        if (isYouTube()) inspectYouTube(root);
        else inspectGeneric(root);
      }

      if (!root.querySelectorAll) return;

      root.querySelectorAll(TEXT_SELECTORS).forEach(element => {
        if (isYouTube()) inspectYouTube(element);
        else inspectGeneric(element);
      });

      if (!isSearchPage()) {
        root.querySelectorAll(CARD_SELECTORS.join(",")).forEach(element => {
          if (isYouTube()) inspectYouTube(element);
          else inspectGeneric(element);
        });
      }
    } catch (err) {
      console.warn("[Spoiler Shield] Scan warning:", err);
    }
  }

  function mergeScanRoot(currentRoot, nextRoot) {
    if (!currentRoot || currentRoot === document || currentRoot === document.documentElement) {
      return currentRoot || nextRoot || document;
    }
    if (!nextRoot || nextRoot === document || nextRoot === document.documentElement) {
      return document;
    }
    if (currentRoot.contains(nextRoot)) return currentRoot;
    if (nextRoot.contains(currentRoot)) return nextRoot;
    return document;
  }

  function queueScan(root) {
    if (!isEffectivelyActive()) return;
    pendingRoot = mergeScanRoot(pendingRoot, root);
    if (scanTimer !== null) return;

    scanTimer = setTimeout(() => {
      const target = pendingRoot || document;
      pendingRoot = null;
      scanTimer = null;
      scan(target);
    }, 25);
  }

  function shouldIgnoreMutation(mutation) {
    const target = mutation.target instanceof Element
      ? mutation.target
      : (mutation.target && mutation.target.parentElement) || null;
    if (!target) return false;
    if (safeClosest(target, "." + OVERLAY_CLASS)) return true;
    if (
      mutation.type === "attributes" &&
      mutation.attributeName === "class" &&
      (target.classList.contains(BLOCKED_CLASS) ||
       target.classList.contains(TELEGRAM_BLUR_CLASS))
    ) {
      return true;
    }
    return false;
  }

  function startObserver() {
    if (observer) observer.disconnect();

    observer = new MutationObserver(mutations => {
      if (!isEffectivelyActive()) return;
      let shouldScan = false;
      let rootForBatch = null;

      for (const mutation of mutations) {
        if (shouldIgnoreMutation(mutation)) continue;

        if (mutation.type === "childList" && mutation.addedNodes.length) {
          shouldScan = true;
          const mTarget = mutation.target instanceof Element ? mutation.target : document;
          rootForBatch = mergeScanRoot(rootForBatch, mTarget);
        } else if (mutation.type === "characterData") {
          shouldScan = true;
          const pTarget = (mutation.target && mutation.target.parentElement) || document;
          rootForBatch = mergeScanRoot(rootForBatch, pTarget);
        } else if (mutation.type === "attributes") {
          shouldScan = true;
          const aTarget = mutation.target instanceof Element ? mutation.target : document;
          rootForBatch = mergeScanRoot(rootForBatch, aTarget);
        }
      }

      if (shouldScan) queueScan(rootForBatch);
    });

    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["aria-label", "title", "href", "alt"]
    });
  }

  function stopAndClear() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (scanTimer !== null) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }
    pendingRoot = null;
    TelegramShield.clearAll();
  }

  function applyState() {
    if (!isEffectivelyActive()) {
      stopAndClear();
      return;
    }

    scan(document);
    startObserver();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    let changed = false;
    if (changes[STORAGE_KEY]) {
      enabled = Boolean(changes[STORAGE_KEY].newValue);
      changed = true;
    }
    if (changes[IGNORED_KEY]) {
      ignoredSites = Array.isArray(changes[IGNORED_KEY].newValue)
        ? changes[IGNORED_KEY].newValue
        : [];
      changed = true;
    }
    if (changes[KEYWORDS_KEY]) {
      customKeywords = Array.isArray(changes[KEYWORDS_KEY].newValue)
        ? changes[KEYWORDS_KEY].newValue
        : [];
      changed = true;
    }
    if (changed) {
      applyState();
    }
  });

  chrome.storage.local.get([STORAGE_KEY, IGNORED_KEY, KEYWORDS_KEY], result => {
    enabled = result[STORAGE_KEY] !== false;
    ignoredSites = Array.isArray(result[IGNORED_KEY]) ? result[IGNORED_KEY] : [];
    customKeywords = Array.isArray(result[KEYWORDS_KEY]) ? result[KEYWORDS_KEY] : [];
    applyState();
  });
})();