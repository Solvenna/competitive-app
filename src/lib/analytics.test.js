import assert from "node:assert/strict";
import test from "node:test";
import { track } from "./analytics.js";
import { leadEventParams } from "./contact.js";
import { trackMethodologyOpen } from "./methodology.js";

function withWindow(run) {
  const previous = globalThis.window;
  globalThis.window = {};
  try {
    run(globalThis.window);
  } finally {
    globalThis.window = previous;
  }
}

test("prefixes the event name and tags the site section", () => {
  withWindow((win) => {
    track("gate_open", { gate_variant: "header" });
    assert.equal(win.dataLayer.length, 1);
    assert.equal(win.dataLayer[0].event, "radar_gate_open");
    assert.equal(win.dataLayer[0].site_section, "radar");
    assert.equal(win.dataLayer[0].gate_variant, "header");
  });
});

test("clears parameters an earlier event set, so they can't carry over", () => {
  withWindow((win) => {
    track("generate_lead", leadEventParams("month"));
    track("gate_open", { gate_variant: "header" });
    const later = win.dataLayer[1];
    assert.ok("form_name" in later && later.form_name === undefined);
    assert.equal(later.gate_variant, "header");

    track("report_unlock");
    assert.ok("gate_variant" in win.dataLayer[2] && win.dataLayer[2].gate_variant === undefined);
  });
});

test("methodology_open names the doc and the link that opened it", () => {
  withWindow((win) => {
    trackMethodologyOpen("score", "score_row");
    assert.equal(win.dataLayer.length, 1);
    assert.equal(win.dataLayer[0].event, "radar_methodology_open");
    assert.equal(win.dataLayer[0].site_section, "radar");
    assert.equal(win.dataLayer[0].methodology_doc, "score");
    assert.equal(win.dataLayer[0].link_location, "score_row");
  });
});

test("methodology params are cleared by later events, and clear earlier ones", () => {
  withWindow((win) => {
    track("gate_open", { gate_variant: "header" });
    trackMethodologyOpen("data", "hero");
    const opened = win.dataLayer[1];
    assert.ok("gate_variant" in opened && opened.gate_variant === undefined);
    assert.equal(opened.methodology_doc, "data");

    track("gate_open", { gate_variant: "report" });
    const later = win.dataLayer[2];
    assert.ok("methodology_doc" in later && later.methodology_doc === undefined);
    assert.ok("link_location" in later && later.link_location === undefined);
  });
});

test("ignores docs that don't exist", () => {
  withWindow((win) => {
    trackMethodologyOpen("pricing", "hero");
    assert.equal(win.dataLayer, undefined);
  });
});

test("the lead event sends no contact type, name, or email", () => {
  withWindow((win) => {
    track("generate_lead", leadEventParams("header"));
    const lead = win.dataLayer[0];
    assert.equal(lead.event, "radar_generate_lead");
    assert.equal(lead.form_name, "benchmark-lead");
    assert.equal(lead.gate_variant, "header");
    for (const key of ["contact_method", "first-name", "last-name", "email", "contact"]) {
      assert.ok(!(key in lead), `${key} must not reach the dataLayer`);
    }
  });
});
