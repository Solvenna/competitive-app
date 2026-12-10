import dataMethodology from "../content/data-methodology.html?raw";
import scoreMethodology from "../content/score-methodology.html?raw";
import { trackMethodologyOpen } from "../lib/methodology.js";

/**
 * Methodology docs, keyed by the data-doc value on the links that open them.
 * The content files hold the approved copy; swap a file to update a doc.
 * When a doc starts with an <h2>, that heading becomes the dialog title;
 * otherwise `title` is used.
 */
const DOCS = {
  data: { html: dataMethodology, title: "About our data" },
  score: { html: scoreMethodology, title: "How the Marketing Effectiveness Score works" },
};

let opener = null;

function parts() {
  return {
    dialog: document.querySelector("#doc-modal"),
    title: document.querySelector("#doc-modal-title"),
    body: document.querySelector("#doc-modal-body"),
  };
}

export function openDocModal(name, link, trigger = null) {
  const doc = DOCS[name];
  const { dialog, title, body } = parts();
  if (!doc || !dialog || !title || !body || dialog.open) return;

  body.innerHTML = doc.html;
  const lead = body.firstElementChild;
  if (lead?.tagName === "H2") {
    title.textContent = lead.textContent;
    lead.remove();
  } else {
    title.textContent = doc.title;
  }
  dialog.dataset.doc = name;
  opener = trigger;
  dialog.showModal();
  // Set after showModal: a closed dialog isn't rendered, so the last doc's scroll position would stick.
  body.scrollTop = 0;
  // Start at the top of the doc with the close button focused.
  document.querySelector("#doc-modal-close")?.focus();
  trackMethodologyOpen(name, link);
}

export function initDocModal() {
  const { dialog } = parts();
  if (!dialog || dialog.dataset.bound === "1") return;
  dialog.dataset.bound = "1";

  // Links are rendered by index.html and by app.js re-renders, so listen once on the document.
  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-doc]");
    if (!link || dialog.contains(link)) return;
    event.preventDefault();
    openDocModal(link.dataset.doc, link.dataset.docLink, link);
  });

  document.querySelector("#doc-modal-close")?.addEventListener("click", () => dialog.close());

  // Click on the backdrop (outside the dialog box) closes it. Escape is native.
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    const inside =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (!inside) dialog.close();
  });

  dialog.addEventListener("close", () => {
    const { body } = parts();
    if (body) body.innerHTML = "";
    delete dialog.dataset.doc;
    if (opener?.isConnected) opener.focus();
    opener = null;
  });
}
