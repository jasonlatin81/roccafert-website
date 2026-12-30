/* Market Information: JSON article index, filters and safe Markdown article rendering. */
(() => {
  "use strict";

  const BASE_URL = "https://roccafert.com/";
  const listGrid = document.querySelector("#market-grid");
  const detailArticle = document.querySelector("#market-article");
  const byId = (id) => document.getElementById(id);
  const setVisible = (element, visible) => { if (element) element.hidden = !visible; };
  const articleUrl = (article) => (
    /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(article.id)
      ? `market/${article.id}.html`
      : "market-detail.html?id=" + encodeURIComponent(article.id)
  );
  const sortedArticles = (articles) => [...articles].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));

  const fetchResource = async (url, type) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(url, { headers: { Accept: type === "json" ? "application/json" : "text/plain" }, signal: controller.signal });
      if (!response.ok) throw new Error(`${url} returned ${response.status}`);
      return type === "json" ? await response.json() : await response.text();
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const validArticle = (article) => (
    article && typeof article.id === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(article.id) &&
    typeof article.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(article.date) &&
    typeof article.category === "string" && typeof article.title === "string" &&
    typeof article.summary === "string" && typeof article.content === "string" &&
    /^content\/market\/[A-Za-z0-9._-]+\.md$/.test(article.content) &&
    Array.isArray(article.tags) && article.tags.every((tag) => typeof tag === "string") &&
    typeof article.author === "string" && typeof article.featured === "boolean" &&
    typeof article.coverImage === "string" && /^assets\/images\/[A-Za-z0-9._-]+\.(?:webp|jpe?g|png)$/.test(article.coverImage) &&
    article.language === "en"
  );

  const formatDate = (date) => {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) return date;
    return new Intl.DateTimeFormat("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(parsed);
  };

  const appendBadges = (container, article, latest = false) => {
    const category = document.createElement("span");
    category.className = "rb-market-badge rb-market-badge--category";
    category.textContent = article.category;
    container.append(category);
    if (article.featured) {
      const badge = document.createElement("span");
      badge.className = "rb-market-badge";
      badge.textContent = "Featured";
      container.append(badge);
    }
    if (article.pinned) {
      const badge = document.createElement("span");
      badge.className = "rb-market-badge";
      badge.textContent = "Pinned";
      container.append(badge);
    }
    if (latest) {
      const badge = document.createElement("span");
      badge.className = "rb-market-badge";
      badge.textContent = "Latest";
      container.append(badge);
    }
  };

  const coverImage = (article, eager = false) => {
    const image = document.createElement("img");
    image.src = article.coverImage;
    image.alt = `Cover image for ${article.title}`;
    image.width = article.coverWidth || 1440;
    image.height = article.coverHeight || 960;
    image.loading = eager ? "eager" : "lazy";
    image.decoding = "async";
    return image;
  };

  const marketCard = (article, latest) => {
    const card = document.createElement("article");
    card.className = "rb-market-card";
    const cover = coverImage(article);
    cover.className = "rb-market-card__cover";
    const body = document.createElement("div");
    body.className = "rb-market-card__body";
    const meta = document.createElement("div");
    meta.className = "rb-market-card__meta";
    const date = document.createElement("time");
    date.dateTime = article.date;
    date.textContent = formatDate(article.date);
    const author = document.createElement("span");
    author.textContent = article.author;
    meta.append(date, author);
    const badges = document.createElement("div");
    badges.className = "rb-market-badges";
    appendBadges(badges, article, latest);
    const title = document.createElement("h2");
    title.textContent = article.title;
    const summary = document.createElement("p");
    summary.className = "rb-market-card__summary";
    summary.textContent = article.summary;
    const tags = document.createElement("div");
    tags.className = "rb-market-card__tags";
    article.tags.forEach((tag) => {
      const item = document.createElement("span");
      item.className = "rb-market-tag";
      item.textContent = `#${tag}`;
      tags.append(item);
    });
    const link = document.createElement("a");
    link.className = "rb-text-link";
    link.href = articleUrl(article);
    link.textContent = "Read article";
    link.setAttribute("aria-label", `Read ${article.title}`);
    body.append(meta, badges, title, summary, tags, link);
    card.append(cover, body);
    return card;
  };

  const featuredArticle = (article, latest) => {
    const feature = document.createElement("article");
    feature.className = "rb-market-feature";
    const cover = coverImage(article, true);
    cover.className = "rb-market-feature__image";
    const body = document.createElement("div");
    body.className = "rb-market-feature__body";
    const badges = document.createElement("div");
    badges.className = "rb-market-badges";
    appendBadges(badges, article, latest);
    const meta = document.createElement("div");
    meta.className = "rb-market-feature__meta";
    meta.textContent = `${formatDate(article.date)} · ${article.author}`;
    const title = document.createElement("h2");
    title.id = "market-featured-title";
    title.textContent = article.title;
    const summary = document.createElement("p");
    summary.textContent = article.summary;
    const link = document.createElement("a");
    link.className = "rb-text-link";
    link.href = articleUrl(article);
    link.textContent = "Read featured article";
    body.append(badges, meta, title, summary, link);
    feature.append(cover, body);
    return feature;
  };

  const initList = () => {
    const loading = byId("market-loading");
    const error = byId("market-error");
    const contentWarning = byId("market-content-warning");
    const empty = byId("market-empty");
    const featured = byId("market-featured");
    const count = byId("market-count");
    const categorySelect = byId("market-category");
    const tagSelect = byId("market-tag");
    const search = byId("market-search");
    const clear = byId("market-clear");
    let articles = [];

    const updateUrl = () => {
      const params = new URLSearchParams();
      if (categorySelect.value !== "all") params.set("category", categorySelect.value);
      if (tagSelect.value !== "all") params.set("tag", tagSelect.value);
      if (search.value.trim()) params.set("q", search.value.trim());
      const query = params.toString();
      window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    };

    const clearFilters = () => {
      categorySelect.value = "all";
      tagSelect.value = "all";
      search.value = "";
      render();
      search.focus();
    };

    const render = () => {
      const term = search.value.trim().toLocaleLowerCase();
      const filtered = sortedArticles(articles.filter((article) => {
        const inCategory = categorySelect.value === "all" || article.category === categorySelect.value;
        const inTag = tagSelect.value === "all" || article.tags.includes(tagSelect.value);
        const haystack = [article.title, article.summary, article.category, article.author, article.markdownText || "", ...article.tags].join(" ").toLocaleLowerCase();
        return inCategory && inTag && (!term || haystack.includes(term));
      }));
      const featuredItem = filtered.find((article) => article.featured);
      listGrid.replaceChildren();
      filtered.filter((article) => article !== featuredItem).forEach((article) => {
        listGrid.append(marketCard(article, sortedArticles(articles)[0]?.id === article.id));
      });
      featured.replaceChildren();
      if (featuredItem) featured.append(featuredArticle(featuredItem, sortedArticles(articles)[0]?.id === featuredItem.id));
      setVisible(featured, Boolean(featuredItem));
      setVisible(listGrid, filtered.some((article) => article !== featuredItem));
      setVisible(empty, filtered.length === 0);
      setVisible(clear, categorySelect.value !== "all" || tagSelect.value !== "all" || Boolean(search.value.trim()));
      count.textContent = `${filtered.length} ${filtered.length === 1 ? "article" : "articles"} · sorted by newest date`;
      updateUrl();
    };

    const load = async () => {
      setVisible(loading, true);
      setVisible(error, false);
      setVisible(contentWarning, false);
      setVisible(empty, false);
      setVisible(featured, false);
      setVisible(listGrid, false);
      try {
        const [articlePayload, categoryPayload] = await Promise.all([
          fetchResource("data/market-data.json", "json"),
          fetchResource("data/categories.json", "json"),
        ]);
        if (!articlePayload || !Array.isArray(articlePayload.articles) || !articlePayload.articles.every(validArticle)) throw new Error("Market article data is incomplete");
        if (!categoryPayload || !Array.isArray(categoryPayload.categories)) throw new Error("Market category data is invalid");
        articles = sortedArticles(articlePayload.articles);
        const markdownTexts = await Promise.all(articles.map(async (article) => {
          try {
            const markdown = await fetchResource(article.content, "text");
            if (!markdown.trim()) throw new Error(`${article.content} is empty`);
            return markdown;
          } catch (markdownError) {
            console.warn(`Full-text search is unavailable for ${article.id}.`, markdownError);
            return null;
          }
        }));
        articles = articles.map((article, index) => ({ ...article, markdownText: markdownTexts[index] }));
        setVisible(contentWarning, markdownTexts.some((text) => text === null));
        const categories = [...new Set([...categoryPayload.categories.map((item) => item.name).filter(Boolean), ...articles.map((article) => article.category)])].sort();
        const tags = [...new Set(articles.flatMap((article) => article.tags))].sort();
        categorySelect.replaceChildren(new Option("All categories", "all"));
        tagSelect.replaceChildren(new Option("All tags", "all"));
        categories.forEach((name) => categorySelect.add(new Option(name, name)));
        tags.forEach((name) => tagSelect.add(new Option(name, name)));
        const params = new URLSearchParams(window.location.search);
        if (categories.includes(params.get("category"))) categorySelect.value = params.get("category");
        if (tags.includes(params.get("tag"))) tagSelect.value = params.get("tag");
        if (params.get("q")) search.value = params.get("q").slice(0, 120);
        setVisible(loading, false);
        render();
      } catch (loadError) {
        articles = [];
        listGrid.replaceChildren();
        featured.replaceChildren();
        setVisible(loading, false);
        setVisible(error, true);
        count.textContent = "Market Information unavailable";
        console.error("Market Information could not be loaded.", loadError);
      }
    };

    categorySelect.addEventListener("change", render);
    tagSelect.addEventListener("change", render);
    search.addEventListener("input", render);
    clear.addEventListener("click", clearFilters);
    byId("market-empty-clear").addEventListener("click", clearFilters);
    byId("market-retry").addEventListener("click", load);
    load();
  };

  /* Inline Markdown is built from text nodes. Raw HTML is never parsed as markup. */
  const appendInline = (container, text) => {
    const token = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
    let cursor = 0;
    const appendText = (value) => {
      const parts = value.split("\n");
      parts.forEach((part, index) => {
        if (index) {
          if (parts[index - 1].endsWith("  ")) container.append(document.createElement("br"));
          else container.append(document.createTextNode(" "));
        }
        container.append(document.createTextNode(part.replace(/\s{2}$/, "")));
      });
    };
    let match;
    while ((match = token.exec(text)) !== null) {
      appendText(text.slice(cursor, match.index));
      if (match[3] !== undefined) {
        const strong = document.createElement("strong");
        strong.textContent = match[3];
        container.append(strong);
      } else {
        const href = safeLink(match[2]);
        if (href) {
          const link = document.createElement("a");
          link.href = href;
          link.textContent = match[1];
          if (/^https:\/\//i.test(href)) link.rel = "noopener noreferrer";
          container.append(link);
        } else {
          appendText(match[1]);
        }
      }
      cursor = token.lastIndex;
    }
    appendText(text.slice(cursor));
  };

  const safeLink = (value) => {
    const href = String(value || "").trim();
    if (!href || /[\u0000-\u001F\u007F]/.test(href) || href.startsWith("//")) return null;
    if (/^https:\/\//i.test(href) || /^mailto:/i.test(href) || href.startsWith("#")) return href;
    if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(href)) return null;
    return href;
  };

  const isBlockStart = (line) => /^(?:#{1,6}\s+|```|>\s?|[-*+]\s+|\d+\.\s+|(?:---+|___+|\*\*\*+)\s*$)/.test(line);

  const renderMarkdown = (markdown, container) => {
    const lines = String(markdown).replace(/\r\n?/g, "\n").split("\n");
    container.replaceChildren();
    let index = 0;
    while (index < lines.length) {
      const line = lines[index];
      if (!line.trim()) { index += 1; continue; }
      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        const level = Math.min(4, Math.max(2, heading[1].length));
        const element = document.createElement(`h${level}`);
        appendInline(element, heading[2].trim());
        container.append(element);
        index += 1;
        continue;
      }
      if (/^(?:---+|___+|\*\*\*+)\s*$/.test(line)) {
        container.append(document.createElement("hr"));
        index += 1;
        continue;
      }
      if (line.startsWith("```")) {
        const codeLines = [];
        index += 1;
        while (index < lines.length && !lines[index].startsWith("```")) {
          codeLines.push(lines[index]);
          index += 1;
        }
        if (index < lines.length) index += 1;
        const pre = document.createElement("pre");
        const code = document.createElement("code");
        code.textContent = codeLines.join("\n");
        pre.append(code);
        container.append(pre);
        continue;
      }
      const listMatch = line.match(/^\s*([-*+]|\d+\.)\s+(.+)$/);
      if (listMatch) {
        const ordered = /^\d+\.$/.test(listMatch[1]);
        const list = document.createElement(ordered ? "ol" : "ul");
        while (index < lines.length) {
          const itemMatch = lines[index].match(/^\s*([-*+]|\d+\.)\s+(.+)$/);
          if (!itemMatch || /^\d+\.$/.test(itemMatch[1]) !== ordered) break;
          const item = document.createElement("li");
          appendInline(item, itemMatch[2]);
          list.append(item);
          index += 1;
        }
        container.append(list);
        continue;
      }
      if (/^>\s?/.test(line)) {
        const quoteLines = [];
        while (index < lines.length && /^>\s?/.test(lines[index])) {
          quoteLines.push(lines[index].replace(/^>\s?/, ""));
          index += 1;
        }
        const quote = document.createElement("blockquote");
        const paragraph = document.createElement("p");
        appendInline(paragraph, quoteLines.join("\n"));
        quote.append(paragraph);
        container.append(quote);
        continue;
      }
      const paragraphLines = [line];
      index += 1;
      while (index < lines.length && lines[index].trim() && !isBlockStart(lines[index])) {
        paragraphLines.push(lines[index]);
        index += 1;
      }
      const paragraph = document.createElement("p");
      appendInline(paragraph, paragraphLines.join("\n"));
      container.append(paragraph);
    }
  };

  const setMeta = (selector, attribute, key, value) => {
    let element = document.head.querySelector(`${selector}[${attribute}="${key}"]`);
    if (!element) {
      element = document.createElement("meta");
      element.setAttribute(attribute, key);
      document.head.append(element);
    }
    element.content = value;
  };

  const updateArticleMeta = (article) => {
    const title = `${article.title} | ROCCA Market Information`;
    const canonical = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(article.id) ? `${BASE_URL}market/${article.id}.html` : `${BASE_URL}market-detail.html?id=${encodeURIComponent(article.id)}`;
    const image = new URL(article.coverImage, BASE_URL).href;
    document.title = title;
    setMeta("meta", "name", "description", article.summary);
    setMeta("meta", "name", "robots", "index,follow");
    document.head.querySelector('link[rel="canonical"]').href = canonical;
    setMeta("meta", "property", "og:type", "article");
    setMeta("meta", "property", "og:title", title);
    setMeta("meta", "property", "og:description", article.summary);
    setMeta("meta", "property", "og:url", canonical);
    setMeta("meta", "property", "og:image", image);
    setMeta("meta", "property", "article:published_time", article.date);
    setMeta("meta", "name", "twitter:title", title);
    setMeta("meta", "name", "twitter:description", article.summary);
    setMeta("meta", "name", "twitter:image", image);
  };

  const initDetail = () => {
    const status = byId("market-detail-status");
    const error = byId("market-detail-error");
    const navigation = byId("market-detail-nav");
    const errorTitle = byId("market-detail-error-title");
    const errorMessage = byId("market-detail-error-message");
    let articles = [];
    let currentArticle = null;

    const showError = (title, message, notFound = false) => {
      setVisible(status, false);
      setVisible(detailArticle, false);
      setVisible(navigation, false);
      setVisible(error, true);
      errorTitle.textContent = title;
      errorMessage.textContent = message;
      byId("market-detail-retry").hidden = notFound;
      document.title = `${notFound ? "Article Not Found" : "Article Unavailable"} | ROCCA`;
      setMeta("meta", "name", "robots", "noindex,follow");
      document.head.querySelector('link[rel="canonical"]').href = `${BASE_URL}market.html`;
    };

    const setupNavigation = (article) => {
      const index = articles.findIndex((item) => item.id === article.id);
      const previous = articles[index + 1];
      const next = articles[index - 1];
      const configure = (id, target) => {
        const link = byId(id);
        link.hidden = !target;
        if (target) {
          link.href = articleUrl(target);
          link.querySelector("strong").textContent = target.title;
        }
      };
      configure("market-prev", previous);
      configure("market-next", next);
      setVisible(navigation, Boolean(previous || next));
    };

    const load = async () => {
      setVisible(status, true);
      setVisible(error, false);
      setVisible(detailArticle, false);
      setVisible(navigation, false);
      const id = new URLSearchParams(window.location.search).get("id");
      if (!id) {
        showError("Article not found.", "No article was selected. Return to Market Information to browse the available articles.", true);
        return;
      }
      try {
        const payload = await fetchResource("data/market-data.json", "json");
        if (!payload || !Array.isArray(payload.articles) || !payload.articles.every(validArticle)) throw new Error("Market article data is incomplete");
        articles = sortedArticles(payload.articles);
        currentArticle = articles.find((article) => article.id === id);
        if (!currentArticle) {
          showError("Article not found.", "This article does not exist in the current Market Information library. It may have moved or the link may be incorrect.", true);
          return;
        }
        updateArticleMeta(currentArticle);
        const markdown = await fetchResource(currentArticle.content, "text");
        byId("market-article-title").textContent = currentArticle.title;
        byId("market-article-summary").textContent = currentArticle.summary;
        const date = byId("market-article-date");
        date.dateTime = currentArticle.date;
        date.textContent = formatDate(currentArticle.date);
        byId("market-article-author").textContent = currentArticle.author;
        const badges = byId("market-article-badges");
        badges.replaceChildren();
        appendBadges(badges, currentArticle, articles[0]?.id === currentArticle.id);
        const tags = byId("market-article-tags");
        tags.replaceChildren();
        currentArticle.tags.forEach((tag) => {
          const link = document.createElement("a");
          link.href = `market.html?tag=${encodeURIComponent(tag)}`;
          link.textContent = `#${tag}`;
          tags.append(link);
        });
        const cover = byId("market-article-cover");
        cover.src = currentArticle.coverImage;
        cover.alt = `Cover image for ${currentArticle.title}`;
        cover.width = currentArticle.coverWidth || 1440;
        cover.height = currentArticle.coverHeight || 960;
        cover.hidden = false;
        renderMarkdown(markdown, byId("market-article-content"));
        setupNavigation(currentArticle);
        setVisible(status, false);
        setVisible(detailArticle, true);
      } catch (loadError) {
        console.error("Market article could not be loaded.", loadError);
        showError("This article could not be loaded.", currentArticle ? "The article details were found, but its Markdown content could not be retrieved. Please try again." : "The article library could not be retrieved. Check your connection and try again.", false);
      }
    };

    byId("market-detail-retry").addEventListener("click", load);
    load();
  };

  if (listGrid) initList();
  if (detailArticle) initDetail();
})();
