import { track } from "../lib/analytics.js";
import { LEAD_FIELDS, leadEventParams, validateLead } from "../lib/contact.js";
import { readComparisonContext } from "./comparison-context.js";
import { isReportUnlocked, onReportUnlock, unlockReport } from "./report-lock.js";

const VARIANTS = {
  month: {
    title: "See the full year against your peers",
    copy: "This demo stays on February 2026. Solvenna keeps the rest of the monthly history for this benchmark and turns it into a clear plan: where you trail peers, which channels are not earning their spend, and where to invest next so you can win share.",
    submit: "Get the full monthly analysis",
    successTitle: "Thanks, we have your details",
    successCopy: "Solvenna will follow up with the full monthly history and a short read on what to fix first.",
  },
  report: {
    title: "Unlock the full benchmark report",
    copy: "See every metric against your competitors, the at-a-glance charts, and all of your Priority Plays. Leave your name and email and the full report opens right away.",
    submit: "Unlock the full report",
    successTitle: "Your full report is unlocked",
    successCopy: "Close this to read the rest of the benchmark. Solvenna will also follow up with the monthly history and a short read on what to fix first.",
  },
  header: {
    title: "Get your full competitive benchmark",
    copy: "Unlock every metric against your competitors, the at-a-glance charts, and all of your Priority Plays. Leave your name and email and the full report opens right away.",
    submit: "Get the full report",
    successTitle: "Your full report is unlocked",
    successCopy: "Close this to read the rest of the benchmark. Solvenna will also follow up with the monthly history and a short read on what to fix first.",
  },
};

let variant = VARIANTS.month;
let variantName = "month";

function applyVariant(name) {
  variant = VARIANTS[name] || VARIANTS.month;
  variantName = name in VARIANTS ? name : "month";
  const set = (selector, text) => {
    const node = document.querySelector(selector);
    if (node) node.textContent = text;
  };
  set("#month-gate-title", variant.title);
  set("#month-gate-copy", variant.copy);
  set("#month-gate-form button[type=\"submit\"]", variant.submit);
  set("#month-gate-success-title", variant.successTitle);
  set("#month-gate-success-copy", variant.successCopy);
  const source = document.querySelector("#month-gate-form")?.elements.source;
  if (source) source.value = name in VARIANTS ? name : "month";
}

function formElements() {
  return {
    dialog: document.querySelector("#month-gate"),
    form: document.querySelector("#month-gate-form"),
    success: document.querySelector("#month-gate-success"),
    error: document.querySelector("#month-gate-error"),
  };
}

function resetGate() {
  const { dialog, form, success, error } = formElements();
  form?.reset();
  if (form) form.hidden = false;
  if (success) success.hidden = true;
  if (error) {
    error.hidden = true;
    error.textContent = "";
  }
  clearFieldErrors();
  const button = form?.querySelector('button[type="submit"]');
  if (button) {
    button.disabled = false;
    button.textContent = variant.submit;
  }
  dialog?.setAttribute("aria-labelledby", "month-gate-title");
}

function fieldError(name) {
  return document.querySelector(`#gate-${name}-error`);
}

/** One message under each failing field, linked by aria-describedby; focus goes to the first. */
function showFieldErrors(errors) {
  const { dialog, form } = formElements();
  if (!dialog?.open || !form) return;
  clearError();
  let first = null;
  for (const name of LEAD_FIELDS) {
    const input = form.elements[name];
    const error = fieldError(name);
    const message = errors[name];
    if (error) {
      error.textContent = message || "";
      error.hidden = !message;
    }
    if (message) {
      input?.setAttribute("aria-invalid", "true");
      first = first || input;
    } else {
      input?.removeAttribute("aria-invalid");
    }
  }
  first?.focus();
}

function clearFieldErrors() {
  const { form } = formElements();
  for (const name of LEAD_FIELDS) {
    form?.elements[name]?.removeAttribute("aria-invalid");
    const error = fieldError(name);
    if (error) {
      error.hidden = true;
      error.textContent = "";
    }
  }
}

/** Form-level message, for a send that failed after the fields passed. */
function showError(message) {
  const { dialog, error } = formElements();
  if (!dialog?.open) return;
  if (error) {
    error.textContent = message;
    error.hidden = false;
  }
}

function clearError() {
  const { error } = formElements();
  if (error) {
    error.hidden = true;
    error.textContent = "";
  }
}

function showSuccess() {
  const { dialog, form, success } = formElements();
  if (!dialog?.open) return;
  if (form) form.hidden = true;
  if (success) success.hidden = false;
  dialog.setAttribute("aria-labelledby", "month-gate-success-title");
  document.querySelector("#month-gate-success-close")?.focus();
}

async function submitGate(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const { values, errors } = validateLead(
    Object.fromEntries(LEAD_FIELDS.map((name) => [name, form.elements[name]?.value])),
  );
  if (Object.keys(errors).length) {
    showFieldErrors(errors);
    return;
  }

  clearError();
  clearFieldErrors();
  for (const name of LEAD_FIELDS) form.elements[name].value = values[name];
  const context = readComparisonContext();
  form.elements["selected-company"].value = context.company;
  form.elements["compare-to"].value = context.competitors;
  form.elements["page-url"].value = window.location.href;

  const button = form.querySelector('button[type="submit"]');
  if (button) {
    button.disabled = true;
    button.textContent = "Sending…";
  }

  try {
    const response = await fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(new FormData(form)).toString(),
    });
    if (!response.ok) throw new Error(String(response.status));
    track("generate_lead", leadEventParams(variantName));
    showSuccess();
    unlockReport();
  } catch {
    showError("We couldn’t send that just now. Try again in a moment.");
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = variant.submit;
    }
  }
}

function openGate(name) {
  const dialog = document.querySelector("#month-gate");
  if (!dialog || dialog.open) return;
  applyVariant(name);
  dialog.showModal();
  track("gate_open", { gate_variant: variantName });
}

export function openMonthGate() {
  openGate("month");
}

export function openReportGate() {
  openGate("report");
}

export function initMonthGate() {
  const dialog = document.querySelector("#month-gate");
  const form = document.querySelector("#month-gate-form");
  if (!dialog || !form || dialog.dataset.bound === "1") return;
  dialog.dataset.bound = "1";
  form.addEventListener("submit", submitGate);
  dialog.addEventListener("close", resetGate);
  document.querySelector("#month-gate-close")?.addEventListener("click", () => {
    track("gate_dismiss", { gate_variant: variantName });
    dialog.close();
  });
  document.querySelector("#month-gate-success-close")?.addEventListener("click", () => dialog.close());

  const headerCta = document.querySelector("#header-cta");
  if (headerCta) {
    headerCta.hidden = isReportUnlocked();
    headerCta.addEventListener("click", () => openGate("header"));
    onReportUnlock(() => {
      headerCta.hidden = true;
    });
  }
}
