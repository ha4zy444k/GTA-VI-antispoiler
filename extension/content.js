(() => {
  "use strict";

  if (window.__gtaSpoilerShieldLoaded) return;
  window.__gtaSpoilerShieldLoaded = true;

  const STORAGE_KEY = "gtaShieldEnabled";
  const BLOCKED_CLASS = "gta-shield-blocked";
  const TELEGRAM_BLUR_CLASS = "gta-shield-telegram-blur";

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
    "ytm-rich-item-renderer"
  ].join(",");

  const YOUTUBE_FORBIDDEN_CONTAINERS =
    "ytd-app, ytd-page-manager, ytd-browse, ytd-rich-grid-renderer, " +
    "ytd-two-column-browse-results-renderer, #primary, #page-manager";

  const SEARCH_FORBIDDEN_CONTAINERS =
    "#search, #rso, #center_col, #rcnt, #b_results, #web, main, [role='main'], " +
    "[role='navigation'], header, footer, nav";

  const style = document.createElement("style");
  style.textContent = `
    .${BLOCKED_CLASS} {
      filter: blur(18px) !important;
      pointer-events: none !important;
      user-select: none !important;
      transition: filter 0.05s ease !important;
    }
    .${TELEGRAM_BLUR_CLASS} {
      filter: blur(14px) !important;
      user-select: none !important;
      transition: filter 0.05s ease !important;
    }
  `;
  (document.head || document.documentElement).appendChild(style);

  let enabled = true;
  let observer = null;
  let scanTimer = null;
  let pendingRoot = null;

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

  function containsSpoiler(text) {
    if (!text) return false;
    const raw = String(text).normalize("NFKC").toLowerCase();
    const normalized = normalize(raw);
    if (raw.length > 12000) return false;
    return RULES.some(rule => rule.test(raw) || rule.test(normalized));
  }

  function hostIs(host) {
    const current = location.hostname.toLowerCase();
    return current === host || current.endsWith("." + host);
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

  function isBlocked(element) {
    return Boolean(
      element.closest("." + BLOCKED_CLASS) ||
      element.closest("." + TELEGRAM_BLUR_CLASS)
    );
  }

  function isOversizedPageContainer(element) {
    if (!(element instanceof Element)) return true;
    if (element === document.body || element === document.documentElement) return true;
    if (element.matches("html, body, main, #page-manager, ytd-app, ytd-page-manager")) return true;

    const r = element.getBoundingClientRect ? element.getBoundingClientRect() : null;
    if (r && r.width > window.innerWidth * 0.78 && r.height > window.innerHeight * 0.78) {
      return true;
    }
    return false;
  }

  function block(element, reason) {
    if (!(element instanceof Element)) return;
    if (isOversizedPageContainer(element)) return;
    if (element.classList.contains(BLOCKED_CLASS) || isBlocked(element)) return;
    element.classList.add(BLOCKED_CLASS);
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
    return element.closest(CARD_SELECTORS.join(","));
  }

  function isSearchOrInteractiveUI(element) {
    if (!(element instanceof Element)) return true;

    if (element.matches(
      "input, textarea, select, option, button, [contenteditable='true'], " +
      "[role='textbox'], [role='combobox'], [role='searchbox']"
    )) return true;

    if (element.closest(
      "form, [role='search'], search, " +
      "input, textarea, select, [contenteditable='true'], " +
      "[role='textbox'], [role='combobox'], [role='searchbox']"
    )) return true;

    if (element.querySelector(
      "input, textarea, [role='searchbox'], [role='combobox'], [contenteditable='true']"
    )) return true;

    return false;
  }

  // In search results, target only the specific row/item/snippet containing the spoiler
  // so sibling results or clean rows stay untouched.
  function findSearchResultTarget(element) {
    if (!(element instanceof Element) || isSearchOrInteractiveUI(element)) return null;
    if (element.matches(SEARCH_FORBIDDEN_CONTAINERS)) return null;

    // Prefer a compact row/snippet/sub-item inside a result rather than a giant wrapper.
    let candidate = element.closest(
      "li, tr, [role='listitem'], [data-snc], [data-snf], [class*='snippet'], [class*='sitelink']"
    ) || element;

    if (candidate.matches(SEARCH_FORBIDDEN_CONTAINERS)) {
      candidate = element;
    }

    // Walk up at most 2 compact levels only if the parent still holds a single result line/block
    // and is not a whole results column.
    for (let step = 0; step < 2 && candidate && candidate.parentElement; step++) {
      const parent = candidate.parentElement;
      if (parent === document.body || parent === document.documentElement) break;
      if (parent.matches(SEARCH_FORBIDDEN_CONTAINERS)) break;
      if (isSearchOrInteractiveUI(parent)) break;

      const r = parent.getBoundingClientRect ? parent.getBoundingClientRect() : null;
      if (r && (r.height > 260 || r.width > window.innerWidth * 0.72)) break;

      // Avoid wrapping multiple distinct heading/result links into one blur box.
      const linkCount = parent.querySelectorAll("a[href]").length;
      if (linkCount > 3) break;

      candidate = parent;
    }

    return candidate && !candidate.matches(SEARCH_FORBIDDEN_CONTAINERS) ? candidate : null;
  }

  function findSmallGenericCard(element) {
    if (isSearchOrInteractiveUI(element)) return null;
    if (isSearchPage()) return findSearchResultTarget(element);

    let current = element;
    for (let depth = 0; depth < 5 && current && current.parentElement; depth++) {
      const parent = current.parentElement;
      if (parent === document.body || parent === document.documentElement) break;
      if (parent.matches("main, nav, header, footer, aside, form, [role='search'], search")) break;

      if (isSearchOrInteractiveUI(parent)) break;

      const text = (parent.innerText || "").trim();
      const hasLink = Boolean(parent.querySelector("a[href]"));
      const hasMedia = Boolean(parent.querySelector("img, video"));
      const hasHeading = Boolean(parent.querySelector("h1,h2,h3,h4"));

      if (text.length >= 25 && text.length <= 3500 &&
          (hasLink || hasMedia || hasHeading)) {
        current = parent;
        if (parent.matches("article, li, [role='listitem'], [class*='result'], [class*='card'], [class*='item']")) {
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

  // YouTube: inspect title/link-level text and blur ONLY its video card;
  // never blur page/grid/shelf containers if no specific card is found.
  function inspectYouTube(element) {
    if (!(element instanceof Element) || isBlocked(element)) return;
    if (element.matches(YOUTUBE_FORBIDDEN_CONTAINERS)) return;

    const card = element.matches(YOUTUBE_CARD_SELECTORS)
      ? element
      : element.closest(YOUTUBE_CARD_SELECTORS);

    if (element.matches(YOUTUBE_CARD_SELECTORS)) {
      const titles = element.querySelectorAll("#video-title, #video-title-link, a#thumbnail, [aria-label], [title]");
      for (const node of titles) {
        if (containsSpoiler(elementText(node))) {
          block(element, "YouTube video card");
          return;
        }
      }
      return;
    }

    if (!card) return;
    if (!containsSpoiler(elementText(element))) return;
    block(card, "YouTube title");
  }

  // Twitch: check title, category, channel labels and card text.
  function twitchCategoryLinkMatches(link) {
    if (!(link instanceof HTMLAnchorElement)) return false;
    const href = (link.getAttribute("href") || "").toLowerCase();
    const categoryUrl = /\/directory\/category\/[^/?#]*(grand-theft-auto-vi|gta-6|gta-vi|gta6)/i.test(href);
    return categoryUrl || containsSpoiler(elementText(link));
  }

  function inspectTwitchCard(card) {
    if (!(card instanceof Element) || isBlocked(card)) return;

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
      if (root.matches(selectors)) cards.add(root);
      root.querySelectorAll(selectors).forEach(card => cards.add(card));
      root.querySelectorAll(
        '[data-a-target*="title"], [data-a-target*="game-link"], a[href*="/directory/category/"]'
      ).forEach(node => {
        const card = node.closest(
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
      if (el.matches(FORBIDDEN_IDS_OR_CLASSES)) return false;
      if (isSearchOrInteractiveUI(el)) return false;

      const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (r && (r.width > window.innerWidth * 0.7 || r.height > window.innerHeight * 0.7)) {
        return false;
      }

      return true;
    }

    function blurTelegram(el, reason) {
      if (!isSafeElement(el) || isBlocked(el)) return;
      if (el.classList.contains(TELEGRAM_BLUR_CLASS)) return;
      el.classList.add(TELEGRAM_BLUR_CLASS);
      console.info("[Spoiler Shield] Hidden:", reason, el);
    }

    function isNonPreviewElement(node) {
      return Boolean(
        node.closest(
          "img, video, svg, .Avatar, .avatar, .user-avatar, " +
          ".title, .peer-title, .dialog-title, h3, " +
          ".LastMessageMeta, .time, .message-time, [class*='time'], .Badge, .badge, .unread"
        )
      );
    }

    function inspectChatRow(row) {
      if (!(row instanceof Element)) return;
      if (row.closest("#MiddleColumn")) return;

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
        const rowRect = row.getBoundingClientRect ? row.getBoundingClientRect() : null;
        const rowMidY = rowRect ? rowRect.top + rowRect.height * 0.5 : null;

        const leafPreviews = Array.from(row.querySelectorAll("span, p, div")).filter(el => {
          if (!(el instanceof Element)) return false;
          if (el.children.length > 3) return false;
          if (isNonPreviewElement(el)) return false;
          const t = (el.innerText || "").trim();
          if (!t || t.length > 260) return false;
          if (rowMidY !== null && el.getBoundingClientRect) {
            const r = el.getBoundingClientRect();
            if (r.top < rowMidY - 6) return false;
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
      if (msg.closest("#LeftColumn, #LeftColumn-main")) return;
      if (!containsSpoiler(elementText(msg))) return;

      const card = msg.closest(".Message, [data-message-id], .message-list-item, .bubble, [data-testid='message']");
      blurTelegram(card || msg, "Telegram message");
    }

    function inspect(root = document) {
      if (!root) return;

      const rows = new Set();
      if (root instanceof Element && root.matches(CHAT_ROW_SELECTORS)) {
        rows.add(root);
      }
      if (root.querySelectorAll) {
        root.querySelectorAll(CHAT_ROW_SELECTORS).forEach(r => rows.add(r));
      }
      rows.forEach(inspectChatRow);

      const messages = new Set();
      if (root instanceof Element && root.matches(MESSAGE_SELECTORS)) {
        messages.add(root);
      }
      if (root.querySelectorAll) {
        root.querySelectorAll(MESSAGE_SELECTORS).forEach(m => messages.add(m));
      }
      messages.forEach(inspectMessage);

      if (root.querySelectorAll) {
        root.querySelectorAll(MESSAGE_TEXT_SELECTORS).forEach(node => {
          if (isBlocked(node)) return;
          if (node.closest("#LeftColumn, #LeftColumn-main")) return;
          if (!containsSpoiler(elementText(node))) return;
          const card = node.closest(".Message, [data-message-id], .message-list-item, .bubble, [data-testid='message']");
          blurTelegram(card || node, "Telegram message text");
        });
      }
    }

    function clearAll() {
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
    if (!(element instanceof Element) || isBlocked(element)) return;
    if (element === document.body || element === document.documentElement) return;

    if (isSearchOrInteractiveUI(element)) return;

    const text = elementText(element);
    if (!containsSpoiler(text)) return;

    const card = findGenericCard(element);
    if (!card || isSearchOrInteractiveUI(card)) return;

    block(card, "search/page result row");
  }

  function scan(root = document) {
    if (!enabled) return;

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
    if (!enabled) return;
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
      if (!enabled) return;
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

  function setEnabled(value) {
    enabled = Boolean(value);

    if (!enabled) {
      if (observer) observer.disconnect();
      if (scanTimer !== null) {
        clearTimeout(scanTimer);
        scanTimer = null;
      }
      pendingRoot = null;
      TelegramShield.clearAll();
      return;
    }

    scan(document);
    startObserver();
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes[STORAGE_KEY]) {
      setEnabled(changes[STORAGE_KEY].newValue);
    }
  });

  chrome.storage.local.get(STORAGE_KEY, result => {
    setEnabled(result[STORAGE_KEY] !== false);
  });
})();