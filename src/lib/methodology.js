import { track } from "./analytics.js";

/** The methodology docs a link can open. Content lives in src/content/. */
export const METHODOLOGY_DOCS = ["data", "score"];

/**
 * Records that a methodology modal opened: which doc, and the link that
 * opened it (data-doc-link on the link, e.g. "hero", "score_row").
 */
export function trackMethodologyOpen(doc, link) {
  if (!METHODOLOGY_DOCS.includes(doc)) return;
  track("methodology_open", { methodology_doc: doc, link_location: link || "unknown" });
}
