// Website_V1: 23 priority CTA placements, with page and section as the only custom parameters.
export const CTA_EVENT_NAMES = [
  "get_eyeagle_click",
  "explore_membership_click",
  "explore_bathroom_protection_click",
  "talk_to_the_team_click",
  "become_a_member_click",
  "get_membership_click",
  "talk_to_our_team_click",
  "download_app_click",
  "get_ios_app_click",
  "send_an_enquiry_click",
  "call_the_team_click",
  "whatsapp_us_click",
  "send_enquiry_click",
  "continue_to_checkout_click",
] as const;

export type CtaEventName = (typeof CTA_EVENT_NAMES)[number];

const pageNames = {
  "/": "home",
  "/membership": "membership",
  "/protection": "protection",
  "/app": "app",
  "/about-us": "about",
  "/contact": "contact",
  "/inquiry": "inquiry",
  "/store": "store",
  "/blog": "blog",
  "/privacy": "privacy",
  "/tnc": "terms",
  "/shipping": "shipping",
  "/refund": "refund",
} as const;

export type AnalyticsPage = (typeof pageNames)[keyof typeof pageNames] | "blog_article";

export function getAnalyticsPage(pathname: string): AnalyticsPage | undefined {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (/^\/blogs\/[^/]+$/.test(path)) return "blog_article";
  return pageNames[path as keyof typeof pageNames];
}

const eventNames = new Set<string>(CTA_EVENT_NAMES);
const pages = new Set<string>([...Object.values(pageNames), "blog_article"]);
const sections = new Set([
  "hero", "membership", "bathroom_protection", "closing", "header", "footer",
  "download", "whatsapp_card", "form", "order_summary", "sticky_bar",
]);

export type CtaParameters = { page: string; section: string };
export type CtaEventLogger = (name: CtaEventName, parameters: CtaParameters) => void;

export function sendCtaEvent(
  name: string,
  parameters: CtaParameters,
  logEvent: CtaEventLogger,
): void {
  if (!eventNames.has(name) || !pages.has(parameters.page) || !sections.has(parameters.section)) return;

  try {
    logEvent(name as CtaEventName, { page: parameters.page, section: parameters.section });
  } catch {
    // Analytics must never interrupt navigation, checkout, sharing or a form.
  }
}

const trackedDocuments = new WeakSet<Document>();

export function installCtaTracking(logEvent: CtaEventLogger, doc: Document = document): void {
  if (trackedDocuments.has(doc)) return;
  trackedDocuments.add(doc);

  const onClick = (event: MouseEvent) => {
    // Middle-clicks on links also open a destination. Ignore other mouse buttons.
    if (event.type === "click" ? event.button !== 0 : event.button !== 1) return;
    const target = event.target as Element | null;
    const control = target?.closest?.<HTMLElement>("a[data-analytics-event], button[data-analytics-event]");
    if (!control || (event.type === "auxclick" && control.tagName !== "A")) return;
    if (control.hasAttribute("disabled") || control.getAttribute("aria-disabled") === "true") return;
    if (control.closest("[hidden], [inert]")) return;

    const name = control.dataset.analyticsEvent;
    const section = control.dataset.analyticsSection;
    const page = doc.body.dataset.analyticsPage;
    if (name && page && section) sendCtaEvent(name, { page, section }, logEvent);
  };

  // Capture before page handlers disable submit buttons or close the mobile menu.
  // A click counts even when form validation or checkout validation prevents it.
  doc.addEventListener("click", onClick, { capture: true });
  doc.addEventListener("auxclick", onClick, { capture: true });
}
