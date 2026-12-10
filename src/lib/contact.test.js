import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  emailErrorMessage,
  isPlausibleEmail,
  LEAD_FORM_NAME,
  leadEventParams,
  validateLead,
} from "./contact.js";

const VALID = { "first-name": "Ada", "last-name": "Lovelace", email: "ada@solvenna.com" };

test("accepts a plausible email on any domain and rejects everything else", () => {
  assert.equal(isPlausibleEmail("  ada@solvenna.com "), true);
  assert.equal(isPlausibleEmail("a@b.co"), true);
  assert.equal(isPlausibleEmail("ada@gmail.com"), true);

  assert.equal(isPlausibleEmail(""), false);
  assert.equal(isPlausibleEmail("   "), false);
  assert.equal(isPlausibleEmail("not an email"), false);
  assert.equal(isPlausibleEmail("ada@"), false);
  assert.equal(isPlausibleEmail("ada@solvenna"), false);
  assert.equal(isPlausibleEmail("a@b.c"), false);
  assert.equal(isPlausibleEmail("ada..x@solvenna.com"), false);
  assert.equal(isPlausibleEmail("ada@-solvenna.com"), false);
});

test("phone numbers are no longer accepted", () => {
  for (const phone of ["(555) 123-4567", "+1 555 123 4567", "+44 20 7946 0958"]) {
    assert.equal(isPlausibleEmail(phone), false);
    assert.deepEqual(Object.keys(validateLead({ ...VALID, email: phone }).errors), ["email"]);
  }
  assert.doesNotMatch(emailErrorMessage("nope"), /phone/);
  assert.doesNotMatch(emailErrorMessage(""), /phone/);
});

test("a valid lead has no errors and trimmed values", () => {
  const { values, errors } = validateLead({
    "first-name": "  Ada ",
    "last-name": " Lovelace",
    email: " ada@solvenna.com ",
  });
  assert.deepEqual(errors, {});
  assert.deepEqual(values, VALID);
});

test("each missing or blank field gets its own error", () => {
  assert.deepEqual(validateLead({ ...VALID, "first-name": "" }).errors, {
    "first-name": "Enter your first name.",
  });
  assert.deepEqual(validateLead({ ...VALID, "last-name": "   " }).errors, {
    "last-name": "Enter your last name.",
  });
  assert.deepEqual(validateLead({ ...VALID, email: "" }).errors, {
    email: "Enter an email address so we can follow up.",
  });
  assert.deepEqual(validateLead({ ...VALID, email: "ada@" }).errors, {
    email: "That doesn’t look like an email. Try name@company.com.",
  });
  assert.deepEqual(Object.keys(validateLead({}).errors), ["first-name", "last-name", "email"]);
});

test("the lead event carries no name, email, or contact type", () => {
  assert.deepEqual(leadEventParams("report"), { form_name: LEAD_FORM_NAME, gate_variant: "report" });
});

test("index.html has a static Netlify form with the same field names", () => {
  const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
  const staticForm = html.match(
    /<form\b[^>]*name="benchmark-lead"[^>]*data-netlify="true"[\s\S]*?<\/form>/,
  );
  assert.ok(staticForm, "hidden detection form is missing");
  const block = staticForm[0];
  assert.match(block, /data-netlify-honeypot="bot-field"/);
  const fields = [
    "form-name",
    "first-name",
    "last-name",
    "email",
    "selected-company",
    "compare-to",
    "page-url",
    "source",
    "bot-field",
  ];
  for (const name of fields) assert.match(block, new RegExp(`name="${name}"`));
  for (const name of ["contact", "contact-kind", "phone"]) {
    assert.doesNotMatch(block, new RegExp(`name="${name}"`));
  }
  assert.match(block, new RegExp(`value="${LEAD_FORM_NAME}"`));

  const dialog = html.match(/<form id="month-gate-form"[\s\S]*?<\/form>/)[0];
  for (const name of fields) assert.match(dialog, new RegExp(`name="${name}"`));
  assert.doesNotMatch(dialog, /name="contact"|name="contact-kind"|phone/i);
  for (const [id, autocomplete] of [
    ["gate-first-name", "given-name"],
    ["gate-last-name", "family-name"],
    ["gate-email", "email"],
  ]) {
    assert.match(dialog, new RegExp(`<label for="${id}"`));
    const input = dialog.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`));
    assert.ok(input, `${id} input is missing`);
    assert.match(input[0], new RegExp(`autocomplete="${autocomplete}"`));
    assert.match(input[0], new RegExp(`aria-describedby="${id}-error"`));
  }
});
