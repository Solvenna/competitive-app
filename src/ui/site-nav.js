// Solvenna site menu: mobile toggle plus click/keyboard dropdowns.
// Desktop dropdowns also open on hover via CSS.
export function initSiteNav(nav = document.querySelector(".site-nav")) {
  if (!nav) return;
  const toggle = nav.querySelector(".site-nav-toggle");
  const subButtons = [...nav.querySelectorAll(".has-sub > .site-nav-link")];

  const closeSubs = (except) => {
    for (const btn of subButtons) {
      if (btn !== except) btn.setAttribute("aria-expanded", "false");
    }
  };

  toggle?.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(open));
    nav.classList.toggle("is-open", open);
    if (!open) closeSubs();
  });

  for (const btn of subButtons) {
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      closeSubs(btn);
      btn.setAttribute("aria-expanded", String(open));
    });
  }

  document.addEventListener("click", (event) => {
    if (!nav.contains(event.target)) closeSubs();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeSubs();
  });
}
