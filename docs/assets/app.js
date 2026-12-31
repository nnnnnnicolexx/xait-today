(() => {
  "use strict";

  const THEMES = new Set([
    "theme-terminal",
    "theme-cyberpunk",
    "theme-swiss",
    "theme-editorial",
    "theme-consulting",
    "theme-minimal",
    "theme-paper"
  ]);
  const THEME_KEY = "xait-today-theme";
  const SIDEBAR_KEY = "xait-today-sidebar";
  const LANGUAGE_KEY = "xait-today-language";
  const ORIGINAL_KEY = "xait-today-original-content";
  let language = "zh";
  let originalContent = false;
  let languageData = { ui: Object.create(null), content: Object.create(null) };
  const PREVIOUS_THEME_KEY = String.fromCharCode(
    110, 105, 99, 111, 108, 101, 45, 98, 114, 105, 101, 102, 105, 110, 103,
    45, 116, 104, 101, 109, 101
  );
  const PREVIOUS_SIDEBAR_KEY = "xait-sidebar-collapsed";
  const PREVIOUS_THEMES = new Map([
    ["light", "theme-editorial"],
    ["theme-midnight", "theme-minimal"],
    ["theme-hud", "theme-swiss"]
  ]);

  const safeRead = (key) => {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  };

  const safeWrite = (key, value) => {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // Storage can be disabled without affecting reading or navigation.
    }
  };

  const safeRemove = (key) => {
    try {
      window.localStorage.removeItem(key);
    } catch (_) {
      // A failed cleanup does not affect the migrated preference.
    }
  };

  const normalizeTheme = (theme) => {
    const migrated = PREVIOUS_THEMES.get(theme) || theme;
    return THEMES.has(migrated) ? migrated : "theme-terminal";
  };

  const ownEntry = (catalog, source) => Object.prototype.hasOwnProperty.call(catalog, source) ? catalog[source] : null;
  const catalogEntry = (catalog, source) => ownEntry(catalog, source) || ownEntry(catalog, source.trim());
  const uiText = (source) => {
    const entry = ownEntry(languageData.ui, source);
    return entry && typeof entry[language] === "string" ? entry[language] : source;
  };
  const sidebarLabel = () => {
    const sidebar = document.getElementById("sidebar");
    const toggle = document.getElementById("sidebar-toggle") || document.getElementById("sidebarToggle");
    if (!sidebar || !toggle) return;
    const label = uiText(sidebar.classList.contains("collapsed") ? "展开历史栏" : "收起历史栏");
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("title", label);
  };

  const applyTheme = (theme) => {
    const selected = normalizeTheme(theme);
    document.body.classList.remove(...THEMES);
    document.body.classList.add(selected);
    document.querySelectorAll(".theme-btn").forEach((button) => {
      const active = button.dataset.theme === selected;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    safeWrite(THEME_KEY, selected);
  };

  document.querySelectorAll(".theme-btn").forEach((button) => {
    button.addEventListener("click", () => applyTheme(button.dataset.theme));
  });

  let savedTheme = safeRead(THEME_KEY);
  if (savedTheme === null) {
    const previousTheme = safeRead(PREVIOUS_THEME_KEY);
    if (previousTheme !== null) {
      savedTheme = normalizeTheme(previousTheme);
      safeWrite(THEME_KEY, savedTheme);
      safeRemove(PREVIOUS_THEME_KEY);
    }
  }
  applyTheme(savedTheme);

  let savedSidebar = safeRead(SIDEBAR_KEY);
  if (savedSidebar === null) {
    const previousSidebar = safeRead(PREVIOUS_SIDEBAR_KEY);
    if (previousSidebar === "1" || previousSidebar === "0") {
      savedSidebar = previousSidebar === "1" ? "collapsed" : "expanded";
      safeWrite(SIDEBAR_KEY, savedSidebar);
      safeRemove(PREVIOUS_SIDEBAR_KEY);
    }
  }
  const compactViewport = window.matchMedia("(max-width: 840px)");
  const sidebar = document.getElementById("sidebar");
  const sidebarToggle = document.getElementById("sidebar-toggle");
  const backdrop = document.querySelector(".sidebar-backdrop");
  const settings = document.querySelector(".settings-drawer");
  const main = document.getElementById("main-content");

  const applySidebar = (collapsed) => {
    if (!sidebar || !sidebarToggle) return;
    const overlay = compactViewport.matches && !collapsed;
    sidebar.classList.toggle("collapsed", collapsed);
    sidebar.inert = collapsed;
    sidebar.setAttribute("aria-hidden", String(collapsed));
    document.body.classList.toggle("sidebar-collapsed", collapsed);
    document.body.classList.toggle("drawer-open", overlay);
    if (backdrop) backdrop.hidden = !overlay;
    if (main) main.inert = overlay;
    sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
    sidebarLabel();
  };
  const setViewport = () => {
    if (compactViewport.matches && sidebar && sidebar.contains(document.activeElement)) sidebarToggle.focus();
    if (settings) settings.open = !compactViewport.matches;
    applySidebar(compactViewport.matches || savedSidebar === "collapsed");
  };
  setViewport();
  compactViewport.addEventListener("change", setViewport);
  const closeDrawer = () => {
    applySidebar(true);
    sidebarToggle.focus({ preventScroll: true });
  };
  if (sidebarToggle && sidebar) sidebarToggle.addEventListener("click", () => {
    const collapse = !sidebar.classList.contains("collapsed");
    if (!compactViewport.matches) {
      savedSidebar = collapse ? "collapsed" : "expanded";
      safeWrite(SIDEBAR_KEY, savedSidebar);
    }
    applySidebar(collapse);
    sidebarToggle.focus({ preventScroll: true });
  });
  if (backdrop) backdrop.addEventListener("click", closeDrawer);

  // Scope dismissal to reader disclosures. A library form may contain unsaved work.
  const openPanels = () => Array.from(document.querySelectorAll(
    ".collection-details[open], .brief-rules[open], .settings-drawer[open]"
  )).filter((panel) => panel !== settings || compactViewport.matches);
  document.addEventListener("click", (event) => {
    openPanels().forEach((panel) => {
      if (!panel.contains(event.target)) panel.open = false;
    });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.defaultPrevented || document.querySelector("dialog[open]")) return;
    if (document.body.classList.contains("drawer-open")) {
      closeDrawer();
      return;
    }
    const panel = event.target.closest(".brief-event details[open]") || openPanels()[0];
    if (panel) {
      panel.open = false;
      panel.querySelector("summary").focus();
    }
  });

  const monthTabs = document.querySelector(".month-tabs");
  if (monthTabs) {
    const archive = document.querySelector(".archive-list");
    const selectMonth = (selected) => {
      monthTabs.querySelectorAll("button").forEach((button) => {
        button.setAttribute("aria-pressed", String(button === selected));
        document.getElementById(button.getAttribute("aria-controls")).hidden = button !== selected;
      });
      const current = archive.querySelector(".archive-month:not([hidden]) .active");
      archive.scrollTop = current ? Math.max(0, current.offsetTop - archive.clientHeight / 2) : 0;
    };
    monthTabs.hidden = false;
    monthTabs.querySelectorAll("button").forEach((button) => {
      button.addEventListener("click", () => selectMonth(button));
    });
    selectMonth(monthTabs.querySelector('[aria-pressed="true"]'));
  }

  const chapters = Array.from(document.querySelectorAll(".module-nav a"));
  const highlightChapter = () => {
    const selected = chapters.find((link) => link.hash === location.hash) || chapters[0];
    chapters.forEach((link) => {
      if (link === selected) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };
  chapters.forEach((link) => link.addEventListener("click", () => {
    if (compactViewport.matches) applySidebar(true);
    document.getElementById(link.hash.slice(1)).focus({ preventScroll: true });
  }));
  highlightChapter();
  window.addEventListener("hashchange", highlightChapter);

  // Translation is an inert, build-time catalog. Only original text nodes and
  // descriptive attributes are changed: links, numbers, code and source data stay intact.
  const payload = document.getElementById("xait-language-data");
  if (!payload || payload.tagName !== "TEMPLATE") return;
  try {
    const parsed = JSON.parse(payload.content.textContent);
    if (!parsed || parsed.schemaVersion !== 1 || !parsed.ui || !parsed.content) return;
    const cleanMap = (candidate) => {
      const result = Object.create(null);
      Object.entries(candidate).forEach(([source, entry]) => {
        if (entry && typeof entry === "object") {
          const translated = Object.create(null);
          ["zh", "en"].forEach((locale) => {
            if (typeof entry[locale] === "string" && entry[locale]) translated[locale] = entry[locale];
          });
          if (Object.keys(translated).length) result[source] = translated;
        }
      });
      return result;
    };
    languageData = { ui: cleanMap(parsed.ui), content: cleanMap(parsed.content) };
  } catch (_) {
    // A malformed or absent catalog never prevents access to the original briefing.
    return;
  }

  const ignoredSelector = "script, style, template, code, pre, [data-no-i18n], #language-status";
  const metadataSelector = [
    ".tagline", ".issue-header", ".site-footer", ".sidebar", ".collection-status",
    ".brief-meta", ".brief-reason", ".brief-policy", ".brief-empty", ".brief-related-source",
    ".brief-related summary", ".link-meta", "#x-ai-signals .link-item", ".x-signal-disclaimer",
    ".ph-ranking-meta", ".ph-ranking-note", ".ph-ranking-rank", ".ph-ranking-points", ".ph-ranking-insights",
    ".wechat-meta", ".wechat-state", ".wechat-overview", ".social-meta", ".social-heat",
    ".social-status", ".social-origin", ".social-overview", ".social-origin-details summary",
    "#source-health", ".social-empty", ".settings-summary", ".source-heading", ".module-heading",
    ".data-table th", ".theme-switcher", ".original-content-toggle", ".translation-notice"
  ].join(",");
  const textRecords = [];
  const walker = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  let textNode;
  while ((textNode = walker.nextNode())) {
    const parent = textNode.parentElement;
    if (!parent || parent.closest(ignoredSelector) || !textNode.nodeValue.trim()) continue;
    textRecords.push({ node: textNode, original: textNode.nodeValue, metadata: parent.tagName === "TITLE" || Boolean(parent.closest(metadataSelector)), heat: Boolean(parent.closest(".social-heat")) });
  }
  const attributeRecords = [];
  document.querySelectorAll("[title], [aria-label], [data-label], meta[name='description'], meta[property='og:title'], meta[property='og:description']").forEach((element) => {
    if (element.closest("script, style, template, code, pre, [data-save-project]") || element.id === "sidebar-toggle" || element.id === "sidebarToggle") return;
    const attributes = element.tagName === "META" ? ["content"] : ["title", "aria-label", "data-label"];
    attributes.forEach((attribute) => {
      if (element.hasAttribute(attribute)) attributeRecords.push({ element, attribute, original: element.getAttribute(attribute) });
    });
  });

  const translateMetadata = (source, heat = false) => {
    if (language !== "en") return source;
    const exact = ownEntry(languageData.ui, source);
    if (exact && exact.en) return exact.en;
    if (!/[\u3400-\u9fff]/u.test(source)) return source;
    let result = source;
    // These anchored formats describe UI metadata, never news prose or identifiers.
    const replacements = [
      [/^已采集，(\d+) 条链接未通过安全检查$/, (_, count) =>
        uiText("已采集，{count} 条链接未通过安全检查").replace("{count}", count)],
      [/^▲([\d,]+) · ([\d,]+)评$/, (_, score, count) =>
        uiText(count === "1" ? "▲{score} · 1评" : "▲{score} · {count}评").replace("{score}", score).replace("{count}", count)],
      [/^xAIT 今日( · \d{4}-\d{2}-\d{2})?$/, (_, suffix = "") => `xAIT Today${suffix}`],
      [/^本期第 (\d+) 位$/, (_, rank) => `Issue rank #${rank}`],
      [/^今日 (\d+) 篇$/, (_, count) => `${count} article${count === "1" ? "" : "s"} today`],
      [/^相关报道（(\d+)）$/, (_, count) => `Related coverage (${count})`],
      [/^（北京时间） · (模型|产品|研究|教程|行业|开源|综合)$/, (_, category) => ` UTC+08:00 · ${uiText(category)}`],
      [/^采集于 ([^·]+?)(?: · (今日|最近))?$/, (_, date, badge) => `Collected on ${date}${badge ? ` · ${uiText(badge)}` : ""}`],
      [/^沿用 ([\d-]+)$/, (_, date) => `Previous snapshot from ${date}`],
      [/^公开快照生成于 (.+)$/, (_, date) => `Public snapshot generated at ${date}`],
      [/^(.+)每日推文$/, (_, name) => `${name} daily posts`],
      [/^今日日报未检出，展示来源最近一期（([\d-]+)）$/, (_, date) => `No daily issue found today; showing the latest source issue (${date})`],
      [/^(.+) 至 (.+)（北京时间；含起点，不含终点）$/, (_, start, end) => `${start} to ${end} (China Standard Time, UTC+08:00; start inclusive, end exclusive)`],
      [/^入选依据：AI 相关；来源记录时间在本期窗口内；采集成功。(?: 已按相同公开链接、明确原文链接或事件标识合并 (\d+) 条记录。)?$/, (_, count) => `Selection basis: AI-related; source-recorded publication time is within this issue's window; successfully collected.${count ? ` ${count} records merged using the same public URL, explicit original URL or event identifier.` : ""}`],
      [/^仅跟踪 APPSO、数字生命卡兹克、智东西、花叔；仅公开列表元数据，不使用后台阅读量。采集于 (.+)；相对时间以该采集时刻为准。$/, (_, timestamp) => `Tracks only APPSO, 数字生命卡兹克, 智东西 and 花叔; public-list metadata only, with no private readership metrics. Collected at ${timestamp}; relative times refer to that collection time.`],
      [/^仅跟踪 APPSO、数字生命卡兹克、智东西、花叔；按发布时间列出，不使用无法公开核验的后台阅读量。采集于 (.+)。$/, (_, date) => `Tracks only APPSO, 数字生命卡兹克, 智东西 and 花叔; listed by publication time, without private readership metrics that cannot be publicly verified. Collected on ${date}.`]
    ];
    for (const [pattern, replacement] of replacements) {
      if (pattern.test(result)) return result.replace(pattern, replacement);
    }
    // Metadata may concatenate several independently translatable labels.
    // Exact dictionary phrases are replaced longest-first to prevent partial matches.
    const phrases = Object.entries(languageData.ui)
      .filter(([text, entry]) => /[\u3400-\u9fff]/u.test(text) && text.length >= 4 && entry.en && entry.en !== text)
      .sort(([left], [right]) => right.length - left.length);
    phrases.forEach(([text, entry]) => { result = result.split(text).join(entry.en); });
    result = result
      // Some issue taglines join a weekly report and a dated ranking notice.
      .replace(/热门场景榜（(\d{4}-\d{2}-\d{2})）未展示(，?)/g, (_, date, separator) =>
        uiText("热门场景榜（{date}）未展示").replace("{date}", date) + (separator ? ". " : ""))
      .replace(/。/g, ". ").trimEnd()
      .replace(/成功 (\d+)/g, "Success $1")
      .replace(/部分可用 (\d+)/g, "Partial $1")
      .replace(/无新增 (\d+)/g, "No new items $1")
      .replace(/不可用 (\d+)/g, "Unavailable $1")
      .replace(/沿用旧快照 (\d+)/g, "Previous snapshot $1")
      .replace(/未运行 (\d+)/g, "Not run $1")
      .replace(/今日日报未检出，展示来源最近一期（([\d-]+)）/g, (_, date) => `No daily issue found today; showing the latest source issue (${date})`)
      .replace(/(^| · )(昨天|前天|刚刚)(?=$| · )/g, (_, separator, label) => separator + uiText(label))
      .replace(/(Shown at collection: )(昨天|前天|刚刚)/g, (_, prefix, label) => prefix + uiText(label))
      .replace(/：正常(?= · |$)/g, ": Available")
      .replace(/(\d+)\s*小时前/g, (_, count) => `${count} hour${count === "1" ? "" : "s"} ago`)
      .replace(/(\d+)\s*分钟前/g, (_, count) => `${count} minute${count === "1" ? "" : "s"} ago`)
      .replace(/(\d+)\s*天前/g, (_, count) => `${count} day${count === "1" ? "" : "s"} ago`)
      .replace(/(\d+) 条/g, "$1 items")
      .replace(/（北京时间）/g, " (China Standard Time, UTC+08:00)")
      .replace(/（快照）/g, " (snapshot)")
      .replace(/（未注明核验方式）/g, " (verification method not specified)")
      .replace(/相关度 (?=[\d.,])/g, "Relevance ")
      .replace(/采集 (?=\d{4}-)/g, "Collected at ")
      .replace(/发布 (?=\d{4}-)/g, "Published ")
      .replace(/条(?=\s*·|$)/g, "items");
    if (heat) {
      result = result
        .replace(/([\d.,]+)万(?=热度|观看|赞|评论|积分)/g, "$1 ×10k ")
        .replace(/([\d.,]+)亿(?=热度|观看|赞|评论|积分)/g, "$1 ×100m ")
        .replace(/([\d.,]+)(?=热度|观看|赞|评论|积分)/g, "$1 ")
        .replace(/热度/g, "engagement")
        .replace(/观看/g, "views")
        .replace(/赞/g, "likes")
        .replace(/评论/g, "comments")
        .replace(/积分/g, "points");
    } else {
      result = result.replace(/(\d+) 评论(?=$| · )/g, (_, count) => count + (count === "1" ? " comment" : " comments"));
    }
    return result;
  };

  const translationFor = (original, metadata, heat = false) => {
    const source = original.trim();
    const ui = catalogEntry(languageData.ui, original);
    const content = catalogEntry(languageData.content, original);
    let translated = source;
    if (ui) translated = ui[language] || source;
    else if (content && !originalContent) translated = content[language] ? content[language].trim() : source;
    else if (metadata) translated = translateMetadata(source, heat);
    return original.slice(0, original.indexOf(source)) + translated + original.slice(original.indexOf(source) + source.length);
  };

  const protectedNames = new Set(["APPSO", "数字生命卡兹克", "智东西", "花叔", "Hacker News", "GitHub", "Reddit", "YouTube", "Techmeme", "Bluesky", "StockTwits", "Product Hunt", "Y Combinator", "arXiv", "aihot"]);
  const requiresTranslation = (source) => {
    const text = source.trim();
    if (protectedNames.has(text) || /^https?:\/\//.test(text) || /^[\w.-]+\/[\w.-]+$/.test(text) || /^\$[A-Za-z0-9._-]+\s+https?:\/\/\S+$/.test(text)) return false;
    if (language === "en") return /[\u3400-\u9fff]/u.test(text);
    return !/[\u3400-\u9fff]/u.test(text) && (text.match(/[A-Za-z]{2,}/g) || []).length > 1 && text.length > 12;
  };
  const untranslatedIn = (element) => textRecords.some((record) => {
    if (record.metadata || !element.contains(record.node) || !requiresTranslation(record.original)) return false;
    if (catalogEntry(languageData.ui, record.original)) return false;
    const entry = catalogEntry(languageData.content, record.original);
    return !entry || !entry[language];
  });
  // One marker per source keeps short rows readable. Keep the live count at item level.
  const fallbackRecords = [];
  document.querySelectorAll(".today-brief, .module-source, .legacy-group .section, .signal-side > .section").forEach((element) => {
    const items = element.querySelectorAll(
      ".brief-event, .wechat-copy, .social-copy, .link-item, .ph-ranking-item, .data-table tbody tr td:last-child"
    );
    const heading = element.querySelector(".source-heading, .brief-heading");
    if (!heading) return;
    const badge = document.createElement("span");
    badge.className = "translation-unavailable";
    badge.hidden = true;
    heading.appendChild(badge);
    fallbackRecords.push({ items: items.length ? Array.from(items) : [element], badge });
  });

  const updateLanguage = (selected, updateUrl = false) => {
    language = selected === "en" ? "en" : "zh";
    document.documentElement.lang = language === "en" ? "en" : "zh-CN";
    textRecords.forEach((record) => { record.node.nodeValue = translationFor(record.original, record.metadata, record.heat); });
    attributeRecords.forEach((record) => { record.element.setAttribute(record.attribute, translationFor(record.original, true)); });
    document.querySelectorAll(".language-btn").forEach((button) => {
      const active = button.dataset.language === language;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const originalToggle = document.getElementById("original-content-toggle");
    if (originalToggle) {
      originalToggle.setAttribute("aria-pressed", String(originalContent));
      originalToggle.textContent = uiText(originalContent ? "返回译文" : "查看原文");
      originalToggle.setAttribute("title", uiText("仅切换新闻内容，界面语言保持不变"));
    }
    let missing = 0;
    fallbackRecords.forEach(({ items, badge }) => {
      const count = originalContent ? 0 : items.filter(untranslatedIn).length;
      badge.hidden = count === 0;
      badge.textContent = uiText("保留原文");
      badge.title = uiText("部分内容保留原文 · 暂无译文");
      missing += count;
    });
    const notice = document.getElementById("translation-notice");
    if (notice) notice.textContent = uiText(originalContent ? "当前显示新闻原文；界面语言保持不变，来源链接始终保留。" : "译文由 AI 辅助预生成，仅供阅读参考；原文及来源链接始终保留。");
    const status = document.getElementById("language-status");
    if (status) status.textContent = language === "en" ? `English selected.${originalContent ? " Original news content is shown." : missing ? ` ${missing} items or sections retain their original text where a translation is unavailable.` : ""}` : `已切换为中文。${originalContent ? "当前显示新闻原文。" : missing ? `${missing} 条内容或栏目暂无译文，保留原文。` : ""}`;
    sidebarLabel();
    safeWrite(LANGUAGE_KEY, language);
    safeWrite(ORIGINAL_KEY, originalContent ? "1" : "0");
    document.dispatchEvent(new CustomEvent("xait:languagechange", { detail: { language } }));
    if (updateUrl) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", language);
        window.history.replaceState(null, "", url);
      } catch (_) {
        // File previews and restricted browsers may not permit history updates.
      }
    }
  };

  document.querySelectorAll(".language-btn").forEach((button) => {
    button.addEventListener("click", () => updateLanguage(button.dataset.language, true));
  });
  const originalToggle = document.getElementById("original-content-toggle");
  if (originalToggle) originalToggle.addEventListener("click", () => {
    originalContent = !originalContent;
    updateLanguage(language);
  });
  let requestedLanguage = null;
  try { requestedLanguage = new URL(window.location.href).searchParams.get("lang"); } catch (_) { /* Keep the saved preference. */ }
  originalContent = safeRead(ORIGINAL_KEY) === "1";
  const initialLanguage = requestedLanguage === "zh" || requestedLanguage === "en" ? requestedLanguage : safeRead(LANGUAGE_KEY);
  updateLanguage(initialLanguage);
  const legacySidebarToggle = document.getElementById("sidebarToggle");
  if (legacySidebarToggle) legacySidebarToggle.addEventListener("click", () => {
    // Legacy local archives own their inline toggle; relabel after that handler
    // without attaching a second collapse/expand action.
    Promise.resolve().then(sidebarLabel);
  });
})();

// Public-shell caching is independent of private account storage and i18n.
(() => {
  "use strict";
  const offlineNotice = () => {
    const element = document.getElementById("public-offline-notice");
    if (!element) return;
    element.hidden = navigator.onLine;
    const date = document.querySelector(".issue-date");
    const shown = date ? date.textContent : "";
    element.textContent = document.documentElement.lang === "en"
      ? "Offline. Cached briefing date: " + shown + ". Project changes stay local until synchronization."
      : "当前离线，缓存简报日期：" + shown + "。项目更改仅保存在本机，联网后再同步。";
  };
  offlineNotice();
  window.addEventListener("online", offlineNotice);
  window.addEventListener("offline", offlineNotice);
  document.addEventListener("xait:languagechange", offlineNotice);
  try {
    const node = document.getElementById("xait-records-config");
    if (!node || !node.content) return;
    const config = JSON.parse(node.content.textContent);
    if (!config.enabled || !window.isSecureContext || !navigator.serviceWorker) return;
    const home = document.querySelector(".sidebar-brand");
    if (!home) return;
    const root = new URL(home.href);
    const configured = new URL(config.redirectUrl);
    if (configured.protocol !== "https:" || configured.href !== root.href || configured.origin !== location.origin) return;
    navigator.serviceWorker.register(new URL("sw.js", root).href, {scope: root.pathname}).catch(() => {});
  } catch (_) {
    // An unconfigured optional capability never blocks the daily reader.
  }
})();

// Phones keep native pinch and pan. Desktop webviews can deliver trackpad
// pinches as Ctrl+wheel (Chromium) or relative gesture scales (WebKit).
(() => {
  "use strict";
  const reader = document.getElementById("briefing-view");
  const sidebar = document.getElementById("sidebar");
  if (!reader || !sidebar || !CSS.supports("zoom", "1") || !CSS.supports("selector(:has(*))")) return;

  const bar = document.createElement("div");
  bar.className = "reader-zoom";
  bar.setAttribute("role", "group");
  const button = (parent, text) => {
    const el = document.createElement("button");
    el.type = "button";
    el.textContent = text;
    parent.append(el);
    return el;
  };
  const minus = button(bar, "−");
  const percent = button(bar, "100%");
  const plus = button(bar, "+");
  sidebar.append(bar);
  const reset = button(document.body, "");
  reset.className = "zoom-reset";
  reset.hidden = true;

  const min = 0.6, max = 3;
  let scale = 1, target = 1, gestureStart = null;
  let frame = 0, x, y;
  const label = () => {
    const en = document.documentElement.lang === "en";
    const value = Math.round(scale * 100) + "%";
    bar.setAttribute("aria-label", en ? "Reading zoom" : "阅读缩放");
    percent.textContent = value;
    reset.textContent = "↺ " + value;
    for (const [el, name] of [[minus, en ? "Zoom out" : "缩小"], [plus, en ? "Zoom in" : "放大"],
      [percent, en ? "Reset zoom" : "恢复原始大小"], [reset, en ? "Reset zoom" : "恢复原始大小"]]) {
      const text = el === minus || el === plus ? name : value + " · " + name;
      el.title = text;
      el.setAttribute("aria-label", text);
    }
  };
  label();
  document.addEventListener("xait:languagechange", label);

  // A phone's layout viewport can grow when the manual controls enlarge
  // the document. Keep the reset action inside the visible viewport.
  const viewport = window.visualViewport;
  const positionReset = () => {
    if (!viewport || reset.hidden) return;
    const dx = Math.min(0, viewport.width + viewport.offsetLeft - innerWidth);
    const dy = Math.min(0, viewport.height + viewport.offsetTop - innerHeight);
    reset.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  viewport?.addEventListener("resize", positionReset);
  viewport?.addEventListener("scroll", positionReset);

  function render() {
    frame = 0;
    if (reader.hidden) { target = scale; return; }
    const next = Math.round(target * 100) === 100 ? 1 : target;
    if (next === scale) return;
    // Keep the line under the pointer in place even when rounded line
    // heights accumulate far down a long issue.
    const hit = document.elementFromPoint(x || innerWidth / 2, y);
    const anchor = reader.contains(hit) ? hit : document.body;
    const before = anchor.getBoundingClientRect();
    const ratio = next / scale;
    scale = next;
    if (scale === 1) document.body.style.removeProperty("--reading-zoom");
    else document.body.style.setProperty("--reading-zoom", scale);
    document.body.classList.toggle("reader-zoomed", scale !== 1);
    reset.hidden = scale === 1;
    minus.disabled = scale === min;
    plus.disabled = scale === max;
    label();
    const after = anchor.getBoundingClientRect();
    const dx = x ? after.left + (x - before.left) * ratio - x : 0;
    window.scrollBy(dx, after.top + (y - before.top) * ratio - y);
    positionReset();
  }

  // Toolbar steps leave the left edge and the top of a new issue in view.
  function zoom(value, clientX = 0, clientY = scrollY ? innerHeight / 2 : 0) {
    target = Math.max(min, Math.min(max, value));
    x = clientX;
    y = clientY;
    if (!frame) frame = requestAnimationFrame(render);
  }
  minus.addEventListener("click", () => zoom(Math.round(target * 10 - 1) / 10));
  plus.addEventListener("click", () => zoom(Math.round(target * 10 + 1) / 10));
  percent.addEventListener("click", () => zoom(1));
  reset.addEventListener("click", () => zoom(1));

  const canPinch = (event) => !reader.hidden && !event.defaultPrevented &&
    !document.body.classList.contains("drawer-open") && !document.querySelector("dialog[open]") &&
    !event.target.closest?.("input, textarea, select, [contenteditable]");
  document.addEventListener("wheel", (event) => {
    if (!event.ctrlKey || !event.cancelable || !event.deltaY || !canPinch(event)) return;
    event.preventDefault();
    if (gestureStart !== null) return;
    // Chromium reports logarithmic pinch deltas. Bound discrete mouse notches.
    const delta = event.deltaMode === 0 ? event.deltaY : Math.sign(event.deltaY) * 12;
    zoom(target * Math.exp(-Math.max(-25, Math.min(25, delta)) / 100), event.clientX, event.clientY);
  }, { passive: false });

  document.addEventListener("gesturestart", (event) => {
    if (!matchMedia("(pointer: fine)").matches || !event.cancelable || !canPinch(event)) return;
    event.preventDefault();
    gestureStart = target;
  }, { passive: false });
  document.addEventListener("gesturechange", (event) => {
    if (gestureStart === null || !Number.isFinite(event.scale) || event.scale <= 0) return;
    event.preventDefault();
    zoom(gestureStart * event.scale, event.clientX, event.clientY);
  }, { passive: false });
  const endGesture = () => { gestureStart = null; };
  document.addEventListener("gestureend", endGesture);
  window.addEventListener("blur", endGesture);
})();
