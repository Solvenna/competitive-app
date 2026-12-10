import "./styles.css";
import { initMetricTooltip } from "./ui/tooltip.js";
import { initMonthGate } from "./ui/month-gate.js";
import { initDocModal } from "./ui/doc-modal.js";
import { startApp } from "./ui/app.js";
import { initSiteNav } from "./ui/site-nav.js";

initSiteNav();
initMetricTooltip();
initMonthGate();
initDocModal();
startApp(document.querySelector("#app"));
