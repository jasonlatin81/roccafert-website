/* Product catalogue: local JSON, filters, search and accessible details dialog. */
(() => {
  "use strict";

  const grid = document.querySelector("#product-grid");
  if (!grid) return;

  const loading = document.querySelector("#product-loading");
  const errorState = document.querySelector("#product-error");
  const emptyState = document.querySelector("#product-empty");
  const count = document.querySelector("#product-count");
  const search = document.querySelector("#product-search");
  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  const dialog = document.querySelector("#product-dialog");
  const validCategories = new Set(["all", "phosphate", "nitrates", "sulphates", "npk", "specialty"]);
  const params = new URLSearchParams(window.location.search);
  let activeCategory = validCategories.has(params.get("category")) ? params.get("category") : "all";
  let products = [];
  let lastDialogTrigger = null;

  if (search && params.get("q")) search.value = params.get("q").slice(0, 120);
  const byId = (id) => document.getElementById(id);
  const setVisible = (element, visible) => { if (element) element.hidden = !visible; };
  const enquiryUrl = (product) => `contact.html?product=${encodeURIComponent(product.id)}`;

  const updateUrl = () => {
    const next = new URLSearchParams();
    if (activeCategory !== "all") next.set("category", activeCategory);
    if (search && search.value.trim()) next.set("q", search.value.trim());
    const query = next.toString();
    window.history.replaceState({}, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
  };

  const appendSpec = (list, label, value, className = "") => {
    const item = document.createElement("div");
    item.className = "rb-product-card__spec";
    const term = document.createElement("dt");
    term.textContent = label;
    const detail = document.createElement("dd");
    detail.textContent = value;
    if (className) detail.className = className;
    item.append(term, detail);
    list.append(item);
  };

  const productCard = (product) => {
    const article = document.createElement("article");
    article.className = "rb-product-card";
    const body = document.createElement("div");
    body.className = "rb-product-card__body";
    const top = document.createElement("div");
    top.className = "rb-product-card__top";
    const category = document.createElement("span");
    category.className = "rb-product-card__category";
    category.textContent = product.categoryLabel;
    const abbreviation = document.createElement("span");
    abbreviation.className = "rb-product-card__abbr";
    abbreviation.textContent = product.abbreviation;
    top.append(category, abbreviation);
    const title = document.createElement("h2");
    title.textContent = product.name;
    const chemical = document.createElement("p");
    chemical.className = "rb-product-card__chemical";
    chemical.textContent = product.chemicalName;
    const specs = document.createElement("dl");
    appendSpec(specs, "Grade / formulation", product.grade);
    appendSpec(specs, "Application", product.application, "rb-product-card__application");
    appendSpec(specs, "Packaging", product.packaging);
    const documents = document.createElement("div");
    documents.className = "rb-product-card__documents";
    documents.setAttribute("aria-label", "Documents available on request");
    product.documents.forEach((documentName) => {
      const badge = document.createElement("span");
      badge.textContent = `${documentName} on request`;
      documents.append(badge);
    });
    const footer = document.createElement("div");
    footer.className = "rb-product-card__footer";
    const details = document.createElement("button");
    details.className = "rb-product-card__details";
    details.type = "button";
    details.dataset.productId = product.id;
    details.textContent = "View details";
    details.setAttribute("aria-label", `View details for ${product.name}`);
    const enquiry = document.createElement("a");
    enquiry.className = "rb-button rb-button--small";
    enquiry.href = enquiryUrl(product);
    enquiry.textContent = "Request quote";
    enquiry.setAttribute("aria-label", `Request a quote and documents for ${product.name}`);
    footer.append(details, enquiry);
    body.append(top, title, chemical, specs, documents, footer);
    article.append(body);
    return article;
  };

  const render = () => {
    filterButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.filter === activeCategory)));
    const term = search ? search.value.trim().toLocaleLowerCase() : "";
    const filtered = products.filter((product) => {
      const inCategory = activeCategory === "all" || product.category === activeCategory;
      const haystack = [product.name, product.chemicalName, product.abbreviation, product.categoryLabel, product.grade, product.application, ...product.documents].join(" ").toLocaleLowerCase();
      return inCategory && (!term || haystack.includes(term));
    });
    grid.replaceChildren();
    filtered.forEach((product) => grid.append(productCard(product)));
    if (count) count.textContent = `${filtered.length} ${filtered.length === 1 ? "product" : "products"}`;
    setVisible(emptyState, filtered.length === 0);
    setVisible(grid, filtered.length > 0);
    updateUrl();
  };

  const restoreDialogFocus = () => {
    document.body.classList.remove("rb-modal-open");
    if (lastDialogTrigger && document.contains(lastDialogTrigger)) lastDialogTrigger.focus();
  };

  const openDialog = (product, trigger) => {
    if (!dialog) return;
    lastDialogTrigger = trigger;
    byId("dialog-category").textContent = product.categoryLabel;
    byId("dialog-abbreviation").textContent = product.abbreviation;
    byId("dialog-title").textContent = product.name;
    byId("dialog-chemical").textContent = product.chemicalName;
    byId("dialog-grade").textContent = product.grade;
    byId("dialog-application").textContent = product.application;
    byId("dialog-packaging").textContent = product.packaging;
    byId("dialog-documents").textContent = `${product.documents.join(", ")} on request; document scope is confirmed per product and batch.`;
    byId("dialog-contact").href = enquiryUrl(product);
    document.body.classList.add("rb-modal-open");
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  };

  const closeDialog = () => {
    if (!dialog) return;
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    restoreDialogFocus();
  };

  grid.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-product-id]");
    if (!trigger) return;
    const product = products.find((item) => item.id === trigger.dataset.productId);
    if (product) openDialog(product, trigger);
  });

  if (dialog) {
    dialog.querySelector("[data-dialog-close]").addEventListener("click", closeDialog);
    dialog.addEventListener("click", (event) => { if (event.target === dialog) closeDialog(); });
    dialog.addEventListener("close", restoreDialogFocus);
    dialog.addEventListener("cancel", restoreDialogFocus);
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = validCategories.has(button.dataset.filter) ? button.dataset.filter : "all";
      render();
    });
  });
  if (search) search.addEventListener("input", render);
  document.querySelectorAll("[data-clear-filters]").forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = "all";
      if (search) search.value = "";
      render();
      if (search) search.focus();
    });
  });

  const validProduct = (product) => (
    product && typeof product.id === "string" && typeof product.name === "string" &&
    typeof product.chemicalName === "string" && typeof product.abbreviation === "string" &&
    validCategories.has(product.category) && typeof product.categoryLabel === "string" &&
    typeof product.grade === "string" && typeof product.application === "string" &&
    typeof product.packaging === "string" && Array.isArray(product.documents) &&
    product.documents.every((item) => typeof item === "string")
  );

  const loadProducts = async () => {
    setVisible(loading, true);
    setVisible(errorState, false);
    setVisible(emptyState, false);
    setVisible(grid, false);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch("data/products.json", { headers: { Accept: "application/json" }, signal: controller.signal });
      if (!response.ok) throw new Error(`Catalogue request failed: ${response.status}`);
      const payload = await response.json();
      if (!payload || !Array.isArray(payload.products)) throw new Error("Catalogue format is invalid");
      products = payload.products.filter(validProduct);
      if (!products.length || products.length !== payload.products.length) throw new Error("Catalogue entries are incomplete");
      setVisible(loading, false);
      render();
    } catch (error) {
      products = [];
      grid.replaceChildren();
      setVisible(loading, false);
      setVisible(grid, false);
      setVisible(errorState, true);
      if (count) count.textContent = "Catalogue unavailable";
      console.error("Product catalogue could not be loaded.", error);
    } finally {
      window.clearTimeout(timeout);
    }
  };

  document.querySelectorAll("[data-retry-products]").forEach((button) => button.addEventListener("click", loadProducts));
  loadProducts();
})();
