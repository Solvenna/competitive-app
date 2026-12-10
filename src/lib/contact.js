export const LEAD_FORM_NAME = "benchmark-lead";

/** Visible lead fields, in form order. Names match the Netlify form in index.html. */
export const LEAD_FIELDS = ["first-name", "last-name", "email"];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const MESSAGES = {
  "first-name": "Enter your first name.",
  "last-name": "Enter your last name.",
  emailEmpty: "Enter an email address so we can follow up.",
  emailInvalid: "That doesn’t look like an email. Try name@company.com.",
};

export function isPlausibleEmail(value) {
  const email = String(value || "").trim();
  if (!email || email.length > 254 || email.includes("..")) return false;
  if (!EMAIL_PATTERN.test(email)) return false;
  const domain = email.slice(email.lastIndexOf("@") + 1);
  const labels = domain.split(".");
  return labels.every((label) => label.length > 0 && !label.startsWith("-") && !label.endsWith("-"));
}

export function emailErrorMessage(value) {
  return String(value || "").trim() ? MESSAGES.emailInvalid : MESSAGES.emailEmpty;
}

/**
 * Checks the lead fields. Returns trimmed values and one error message per
 * failing field, keyed by field name; `errors` is empty when the lead is valid.
 */
export function validateLead(input = {}) {
  const values = Object.fromEntries(LEAD_FIELDS.map((name) => [name, String(input[name] ?? "").trim()]));
  const errors = {};
  for (const name of ["first-name", "last-name"]) {
    if (!values[name]) errors[name] = MESSAGES[name];
  }
  if (!isPlausibleEmail(values.email)) errors.email = emailErrorMessage(values.email);
  return { values, errors };
}

/** GA4 parameters for a lead. Only the form and gate variant: never the name or email. */
export function leadEventParams(gateVariant) {
  return { form_name: LEAD_FORM_NAME, gate_variant: gateVariant };
}
