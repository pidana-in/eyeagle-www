// Priority action tracking with event-specific coupon codes and blog titles.
export const CTA_EVENT_NAMES = [
  "get_eyeagle_click",
  "explore_membership_click",
  "explore_bathroom_protection_click",
  "talk_to_the_team_click",
  "become_a_member_click",
  "get_membership_click",
  "talk_to_our_team_click",
  "download_app_click",
  "get_app_click",
  "configure_your_kit_click",
  "send_an_enquiry_click",
  "call_the_team_click",
  "whatsapp_us_click",
  "send_enquiry_click",
  "continue_to_checkout_click",
  "apply_discount_click",
  "discuss_a_partnership_click",
  "call_us_click",
  "email_us_click",
  "blog_click",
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
  "hero", "membership", "bathroom_protection", "closing", "banner_bottom", "header", "footer",
  "download", "whatsapp_card", "form", "order_summary", "sticky_bar", "bottom_banner",
  "partnership_card", "contact_details_card",
  "featured_article", "article_grid", "related_articles",
]);

export type CtaParameters = { page: string; section: string; coupon_code?: string; blog_name?: string };
export type CtaEventLogger = (name: CtaEventName, parameters: CtaParameters) => void;

export function sendCtaEvent(
  name: string,
  parameters: CtaParameters,
  logEvent: CtaEventLogger,
): void {
  if (!eventNames.has(name) || !pages.has(parameters.page) || !sections.has(parameters.section)) return;

  const payload: CtaParameters = { page: parameters.page, section: parameters.section };
  if (name === "apply_discount_click") {
    if (parameters.page !== "store" || parameters.section !== "order_summary") return;
    // Match the store's discount format; never send arbitrary text from the form.
    const code = parameters.coupon_code?.trim().toUpperCase() ?? "";
    if (!/^[A-Z0-9_-]{1,50}$/.test(code)) return;
    payload.coupon_code = code;
  }
  if (name === "blog_click") {
    const title = parameters.blog_name?.replace(/\s+/gu, " ").trim();
    if (!title) return;
    // Custom string parameters have a 100-character limit in standard GA4.
    payload.blog_name = Array.from(title).slice(0, 100).join("");
  }

  try {
    logEvent(name as CtaEventName, payload);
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
    if (name && page && section) sendCtaEvent(name, { page, section, blog_name: control.dataset.analyticsBlogName }, logEvent);
  };

  const onDiscountSubmit = (event: SubmitEvent) => {
    const target = event.target as Element | null;
    const form = target?.closest?.<HTMLFormElement>('form[data-analytics-event="apply_discount_click"]');
    const input = form?.querySelector<HTMLInputElement>('input[name="code"]');
    if (!form || !input || input.readOnly || input.disabled || form.closest("[hidden], [inert]")) return;
    const submitter = event.submitter;
    if (submitter?.hasAttribute("disabled") || submitter?.getAttribute("aria-disabled") === "true") return;
    const page = doc.body.dataset.analyticsPage;
    const section = form.dataset.analyticsSection;
    if (page && section) sendCtaEvent("apply_discount_click", { page, section, coupon_code: input.value }, logEvent);
  };

  // Capture before page handlers disable submit buttons or close the mobile menu.
  // A click counts even when form validation or checkout validation prevents it.
  doc.addEventListener("click", onClick, { capture: true });
  doc.addEventListener("auxclick", onClick, { capture: true });
  // Submit covers both Apply and Enter. A read-only input means the action is Remove.
  doc.addEventListener("submit", onDiscountSubmit, { capture: true });
}
