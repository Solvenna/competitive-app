import "./styles.css";
import { initMetricTooltip } from "./ui/tooltip.js";
import { initMonthGate } from "./ui/month-gate.js";
import { startApp } from "./ui/app.js";
import { initSiteNav } from "./ui/site-nav.js";

initSiteNav();
initMetricTooltip();
initMonthGate();
startApp(document.querySelector("#app"));
