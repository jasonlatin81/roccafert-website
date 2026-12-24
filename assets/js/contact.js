/* Contact form validation, product context and PHP mail endpoint integration. */
(() => {
  "use strict";

  const form = document.querySelector("#contact-form");
  if (!form) return;
  form.noValidate = true;

  const fields = {
    name: document.querySelector("#contact-name"),
    company: document.querySelector("#contact-company"),
    email: document.querySelector("#contact-email"),
    message: document.querySelector("#contact-message"),
    consent: document.querySelector("#contact-consent"),
  };
  const summary = document.querySelector("#form-error-summary");
  const summaryList = summary.querySelector("ul");
  const status = document.querySelector("#form-status");
  const submit = form.querySelector("[type='submit']");
  const productInput = document.querySelector("#contact-product");
  const productContext = document.querySelector("#product-context");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const clearFieldError = (key) => {
    const field = fields[key];
    if (!field) return;
    field.removeAttribute("aria-invalid");
    const error = document.querySelector(`#${field.id}-error`);
    if (error) error.textContent = "";
  };

  const setFieldError = (key, message) => {
    const field = fields[key];
    if (!field) return;
    field.setAttribute("aria-invalid", "true");
    const error = document.querySelector(`#${field.id}-error`);
    if (error) error.textContent = message;
  };

  const clearErrors = () => {
    Object.keys(fields).forEach(clearFieldError);
    summary.hidden = true;
    summaryList.replaceChildren();
    status.hidden = true;
  };

  const showSummary = (messages) => {
    summaryList.replaceChildren();
    messages.forEach((message) => {
      const item = document.createElement("li");
      item.textContent = message;
      summaryList.append(item);
    });
    summary.hidden = false;
    summary.focus();
  };

  const showStatus = (type, message, includeEmail = false) => {
    status.className = `rb-form-status rb-form-status--${type}`;
    status.replaceChildren();
    const text = document.createElement("p");
    text.textContent = message;
    status.append(text);
    if (includeEmail) {
      const link = document.createElement("a");
      link.href = "mailto:info@roccafert.com";
      link.textContent = "Email info@roccafert.com directly";
      status.append(link);
    }
    status.hidden = false;
    status.setAttribute("role", type === "success" ? "status" : "alert");
    if (type === "error") status.focus();
  };

  const validate = () => {
    const errors = [];
    Object.keys(fields).forEach(clearFieldError);
    if (fields.name.value.trim().length < 2) {
      const message = "Enter your name (at least 2 characters).";
      setFieldError("name", message);
      errors.push(message);
    }
    if (fields.company.value.trim().length < 2) {
      const message = "Enter your company or organization.";
      setFieldError("company", message);
      errors.push(message);
    }
    if (!emailPattern.test(fields.email.value.trim())) {
      const message = "Enter a valid business email address.";
      setFieldError("email", message);
      errors.push(message);
    }
    if (fields.message.value.trim().length < 10) {
      const message = "Tell us a little more about your enquiry (at least 10 characters).";
      setFieldError("message", message);
      errors.push(message);
    }
    if (!fields.consent.checked) {
      const message = "Confirm that we may use your details to respond to this enquiry.";
      setFieldError("consent", message);
      errors.push(message);
    }
    if (errors.length) showSummary(errors);
    return errors.length === 0;
  };

  Object.entries(fields).forEach(([key, field]) => {
    field.addEventListener(field.type === "checkbox" ? "change" : "input", () => {
      clearFieldError(key);
      if (summary.hidden === false) summary.hidden = true;
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.hidden = true;
    if (!validate()) return;
    if (form.elements.website.value) return;

    const originalLabel = submit.textContent;
    submit.disabled = true;
    submit.textContent = "Sending…";
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      let payload = null;
      try {
        payload = await response.json();
      } catch (_error) {
        throw new Error("The server returned an unreadable response");
      }

      if (response.ok && payload && payload.ok === true) {
        form.reset();
        productContext.hidden = true;
        productInput.value = "";
        clearErrors();
        showStatus("success", "Thank you. Your enquiry has been sent to ROCCA. We will review your message and respond by email.");
      } else if (payload && payload.errors) {
        const serverErrors = [];
        Object.entries(payload.errors).forEach(([key, message]) => {
          if (fields[key]) setFieldError(key, String(message));
          serverErrors.push(String(message));
        });
        showSummary(serverErrors);
      } else {
        showStatus("error", (payload && payload.message) || "We could not send your enquiry right now. Please try again later or contact us by email.", true);
      }
    } catch (_error) {
      showStatus("error", "We could not send your enquiry right now. The hosting mail service may be unavailable; you can still reach us directly by email.", true);
    } finally {
      submit.disabled = false;
      submit.textContent = originalLabel;
    }
  });

  const loadProductContext = async () => {
    const productId = new URLSearchParams(window.location.search).get("product");
    if (!productId) return;
    try {
      const response = await fetch("data/products.json", { headers: { Accept: "application/json" } });
      if (!response.ok) return;
      const payload = await response.json();
      const product = payload.products.find((item) => item.id === productId);
      if (!product) return;
      productInput.value = product.name;
      productContext.textContent = `Product enquiry: ${product.name} (${product.abbreviation}). Request the current TDS/SDS/COA and confirm grade, packaging and destination requirements in your message.`;
      productContext.hidden = false;
    } catch (_error) {
      // The general enquiry form remains fully usable without catalogue context.
    }
  };
  loadProductContext();
})();
