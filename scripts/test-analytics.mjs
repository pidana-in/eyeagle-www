import assert from "node:assert/strict";
import { test } from "node:test";
import { getAnalyticsPage, installCtaTracking, sendCtaEvent } from "../src/utils/analytics.ts";
import { createFirebaseTracker } from "../src/utils/firebase-analytics.ts";
import { getFirebaseConfig } from "../src/data/firebase.ts";

const stagingEnvironment = {
  PUBLIC_FIREBASE_APP_ID: "1:654054879812:web:8182098d8a9c1d9240c211",
  PUBLIC_FIREBASE_MEASUREMENT_ID: "G-2961RM4Q3P",
};
const productionEnvironment = {
  PUBLIC_FIREBASE_APP_ID: "1:654054879812:web:3dc1232ab51f7b5440c211",
  PUBLIC_FIREBASE_MEASUREMENT_ID: "G-375DW75E9J",
};
const firebaseConfig = getFirebaseConfig(stagingEnvironment);

function browser(page = "home") {
  const listeners = [];
  const sent = [];
  const logEvent = (name, parameters) => sent.push([name, parameters]);
  const doc = {
    body: { dataset: { analyticsPage: page } },
    addEventListener(type, listener, options) { listeners.push({ type, listener, options }); },
  };
  const control = {
    tagName: "A",
    dataset: { analyticsEvent: "get_eyeagle_click", analyticsSection: "hero" },
    disabled: false,
    inert: false,
    ariaDisabled: null,
    hasAttribute(name) { return name === "disabled" && this.disabled; },
    getAttribute(name) { return name === "aria-disabled" ? this.ariaDisabled : null; },
    closest() { return this.inert ? {} : null; },
  };
  const nestedIcon = { closest: () => control };
  const click = (overrides = {}) => {
    const event = { type: "click", button: 0, target: nestedIcon, ...overrides };
    listeners.filter(({ type }) => type === event.type).forEach(({ listener }) => listener(event));
  };
  const events = () => sent;
  return { doc, logEvent, control, click, events, listeners };
}

function discountBrowser(value = " welcome-10 ") {
  const b = browser("store");
  b.control.tagName = "BUTTON";
  b.control.dataset = {};
  const input = { value, readOnly: false, disabled: false };
  const form = {
    marked: true,
    inert: false,
    dataset: { analyticsSection: "order_summary" },
    querySelector: () => input,
    closest(selector) {
      return selector.startsWith("form[") ? (this.marked ? this : null) : (this.inert ? {} : null);
    },
  };
  const submit = (overrides = {}) => {
    const event = { target: form, submitter: b.control, ...overrides };
    b.listeners.filter(({ type }) => type === "submit").forEach(({ listener }) => listener(event));
  };
  return { ...b, input, form, submit };
}

test("uses clean page names without query strings, order IDs or form data", () => {
  assert.equal(getAnalyticsPage("/"), "home");
  assert.equal(getAnalyticsPage("/about-us/"), "about");
  assert.equal(getAnalyticsPage("/inquiry"), "inquiry");
  assert.equal(getAnalyticsPage("/blog"), "blog");
  assert.equal(getAnalyticsPage("/blogs/small-falls-and-near-misses"), "blog_article");
  assert.equal(getAnalyticsPage("/privacy"), "privacy");
  assert.equal(getAnalyticsPage("/order/915599416866173666"), undefined);
  assert.equal(getAnalyticsPage("/unknown"), undefined);
  assert.equal(getAnalyticsPage("/inquiry?email=private@example.com"), undefined);
});

test("sends Firebase logEvent arguments with only page and section", () => {
  const sent = [];
  sendCtaEvent("send_enquiry_click", { page: "inquiry", section: "form", email: "private@example.com", coupon_code: "WELCOME10", blog_name: "A safer home" }, (...args) => sent.push(args));
  assert.deepEqual(sent, [["send_enquiry_click", { page: "inquiry", section: "form" }]]);
});

test("discount attempts include only the normalized coupon code and placement", () => {
  const sent = [];
  sendCtaEvent("apply_discount_click", { page: "store", section: "order_summary", coupon_code: " welcome-10 ", email: "private@example.com" }, (...args) => sent.push(args));
  assert.deepEqual(sent, [["apply_discount_click", { page: "store", section: "order_summary", coupon_code: "WELCOME-10" }]]);
});

test("discount tracking rejects empty, malformed, oversized and misplaced coupon values", () => {
  const sent = [];
  const logEvent = (...args) => sent.push(args);
  for (const coupon_code of [undefined, "", "  ", "private@example.com", "TWO WORDS", "A".repeat(51)]) {
    sendCtaEvent("apply_discount_click", { page: "store", section: "order_summary", coupon_code }, logEvent);
  }
  sendCtaEvent("apply_discount_click", { page: "home", section: "hero", coupon_code: "WELCOME10" }, logEvent);
  sendCtaEvent("apply_discount_click", { page: "store", section: "sticky_bar", coupon_code: "WELCOME10" }, logEvent);
  assert.deepEqual(sent, []);
});

test("Apply and Enter each send one coupon event through the submit listener", () => {
  const b = discountBrowser();
  installCtaTracking(b.logEvent, b.doc);
  installCtaTracking(b.logEvent, b.doc);
  b.click();
  b.submit();
  b.input.value = "family_20";
  b.submit({ submitter: null });
  assert.deepEqual(b.events(), [
    ["apply_discount_click", { page: "store", section: "order_summary", coupon_code: "WELCOME-10" }],
    ["apply_discount_click", { page: "store", section: "order_summary", coupon_code: "FAMILY_20" }],
  ]);
});

test("coupon removal, disabled controls, unmarked forms and automatic prefills do not send attempts", () => {
  const b = discountBrowser();
  installCtaTracking(b.logEvent, b.doc);
  assert.deepEqual(b.events(), []);
  b.input.readOnly = true;
  b.submit();
  b.input.readOnly = false;
  b.input.disabled = true;
  b.submit();
  b.input.disabled = false;
  b.control.disabled = true;
  b.submit();
  b.control.disabled = false;
  b.control.ariaDisabled = "true";
  b.submit();
  b.control.ariaDisabled = null;
  b.form.inert = true;
  b.submit();
  b.form.inert = false;
  b.form.marked = false;
  b.submit();
  b.submit({ target: null });
  assert.deepEqual(b.events(), []);
});

test("uses the staging Firebase app and stream from the environment", () => {
  assert.equal(firebaseConfig.projectId, "eyeagle-90800");
  assert.equal(firebaseConfig.appId, stagingEnvironment.PUBLIC_FIREBASE_APP_ID);
  assert.equal(firebaseConfig.measurementId, stagingEnvironment.PUBLIC_FIREBASE_MEASUREMENT_ID);
});

test("switches both environment-specific IDs while preserving shared project settings", () => {
  const production = getFirebaseConfig(productionEnvironment);
  assert.equal(production.appId, productionEnvironment.PUBLIC_FIREBASE_APP_ID);
  assert.equal(production.measurementId, productionEnvironment.PUBLIC_FIREBASE_MEASUREMENT_ID);
  const shared = (config) => Object.fromEntries(Object.entries(config).filter(([key]) => !["appId", "measurementId"].includes(key)));
  assert.deepEqual(shared(production), shared(firebaseConfig));
});

test("missing or partial environment configuration never falls back to a production stream", () => {
  for (const environment of [
    {},
    { PUBLIC_FIREBASE_APP_ID: stagingEnvironment.PUBLIC_FIREBASE_APP_ID },
    { PUBLIC_FIREBASE_MEASUREMENT_ID: stagingEnvironment.PUBLIC_FIREBASE_MEASUREMENT_ID },
    { PUBLIC_FIREBASE_APP_ID: " ", PUBLIC_FIREBASE_MEASUREMENT_ID: " " },
  ]) assert.equal(getFirebaseConfig(environment), null);
});

test("trims surrounding whitespace from deployment environment values", () => {
  assert.deepEqual(getFirebaseConfig({
    PUBLIC_FIREBASE_APP_ID: ` ${stagingEnvironment.PUBLIC_FIREBASE_APP_ID} `,
    PUBLIC_FIREBASE_MEASUREMENT_ID: ` ${stagingEnvironment.PUBLIC_FIREBASE_MEASUREMENT_ID} `,
  }), firebaseConfig);
});

test("ignores unknown events and unexpected parameter values", () => {
  const sent = [];
  const logEvent = (...args) => sent.push(args);
  sendCtaEvent("purchase", { page: "store", section: "order_summary" }, logEvent);
  sendCtaEvent("get_eyeagle_click", { page: "private@example.com", section: "hero" }, logEvent);
  sendCtaEvent("get_eyeagle_click", { page: "home", section: "private@example.com" }, logEvent);
  assert.deepEqual(sent, []);
});

test("analytics failures do not break a CTA", () => {
  const logEvent = () => { throw new Error("Analytics unavailable"); };
  assert.doesNotThrow(() => sendCtaEvent("get_eyeagle_click", { page: "home", section: "hero" }, logEvent));
});

test("all seven bottom-banner placements accept the sheet's banner_bottom section", () => {
  for (const [page, name] of [
    ["home", "get_eyeagle_click"],
    ["membership", "get_eyeagle_click"],
    ["about", "get_eyeagle_click"],
    ["protection", "become_a_member_click"],
    ["contact", "send_an_enquiry_click"],
    ["membership", "talk_to_the_team_click"],
    ["protection", "talk_to_our_team_click"],
  ]) {
    const b = browser(page);
    b.control.dataset = { analyticsEvent: name, analyticsSection: "banner_bottom" };
    installCtaTracking(b.logEvent, b.doc);
    b.click();
    assert.deepEqual(b.events(), [[name, { page, section: "banner_bottom" }]]);
  }
});

test("Get App uses the same event across About and App download placements", () => {
  for (const [page, section] of [["about", "closing"], ["app", "download"]]) {
    const b = browser(page);
    b.control.dataset = { analyticsEvent: "get_app_click", analyticsSection: section };
    installCtaTracking(b.logEvent, b.doc);
    b.click();
    assert.deepEqual(b.events(), [["get_app_click", { page, section }]]);
  }
});

test("the blog bottom banner tracks Configure your kit with its exact placement", () => {
  const b = browser("blog");
  b.control.dataset = { analyticsEvent: "configure_your_kit_click", analyticsSection: "bottom_banner" };
  installCtaTracking(b.logEvent, b.doc);
  b.click();
  assert.deepEqual(b.events(), [["configure_your_kit_click", { page: "blog", section: "bottom_banner" }]]);
});

test("Contact partnership, phone and email actions keep their distinct placements", () => {
  for (const [event, section] of [
    ["discuss_a_partnership_click", "partnership_card"],
    ["call_us_click", "contact_details_card"],
    ["email_us_click", "contact_details_card"],
  ]) {
    const b = browser("contact");
    b.control.dataset = { analyticsEvent: event, analyticsSection: section };
    installCtaTracking(b.logEvent, b.doc);
    b.click();
    assert.deepEqual(b.events(), [[event, { page: "contact", section }]]);
  }
});

test("blog clicks use the clicked title for featured, grid and related articles", () => {
  for (const [page, section, title] of [
    ["blog", "featured_article", "A safer home"],
    ["blog", "article_grid", "Supporting parents from afar"],
    ["blog_article", "related_articles", "Bathroom safety"],
  ]) {
    const b = browser(page);
    b.control.dataset = { analyticsEvent: "blog_click", analyticsSection: section, analyticsBlogName: title };
    installCtaTracking(b.logEvent, b.doc);
    assert.deepEqual(b.events(), []);
    b.click();
    b.click({ type: "auxclick", button: 1 });
    const expected = ["blog_click", { page, section, blog_name: title }];
    assert.deepEqual(b.events(), [expected, expected]);
  }
});

test("blog names are normalized, limited to 100 characters, and kept event-specific", () => {
  const sent = [];
  const logEvent = (...args) => sent.push(args);
  sendCtaEvent("blog_click", { page: "blog", section: "article_grid", blog_name: "  A safer\n  home  ", coupon_code: "WELCOME10", email: "private@example.com" }, logEvent);
  assert.deepEqual(sent[0], ["blog_click", { page: "blog", section: "article_grid", blog_name: "A safer home" }]);
  sendCtaEvent("blog_click", { page: "blog", section: "article_grid", blog_name: "🦅".repeat(101) }, logEvent);
  assert.equal(Array.from(sent[1][1].blog_name).length, 100);
  assert.equal(sent[1][1].blog_name, "🦅".repeat(100));
  for (const blog_name of [undefined, "", " \n "]) sendCtaEvent("blog_click", { page: "blog", section: "article_grid", blog_name }, logEvent);
  assert.equal(sent.length, 2);
});

test("excludes superseded event names and the removed lower-priority actions", () => {
  const sent = [];
  for (const event of [
    "open_featured_blog_click", "eyeagle_device_click",
    "share_setup_with_family_click", "compare_with_alternatives_click", "get_ios_app_click",
    "google_play_click", "notify_me_click", "email_support_click",
  ]) sendCtaEvent(event, { page: "home", section: "hero" }, (...args) => sent.push(args));
  assert.deepEqual(sent, []);
});

test("a click on nested button content sends one event, even if initialized twice", () => {
  const b = browser();
  installCtaTracking(b.logEvent, b.doc);
  installCtaTracking(b.logEvent, b.doc);
  b.click();
  assert.deepEqual(b.events(), [["get_eyeagle_click", { page: "home", section: "hero" }]]);
  assert.ok(b.listeners.every(({ options }) => options.capture));
});

test("desktop, mobile bar and mobile menu use the same event and parameters", () => {
  const b = browser("membership");
  installCtaTracking(b.logEvent, b.doc);
  b.control.dataset = { analyticsEvent: "become_a_member_click", analyticsSection: "header" };
  for (let placement = 0; placement < 3; placement++) b.click();
  assert.equal(b.events().length, 3);
  assert.ok(b.events().every((command) => JSON.stringify(command) === JSON.stringify(["become_a_member_click", { page: "membership", section: "header" }])));
});

test("counts submit-button activation even when validation blocks submission", () => {
  const b = browser("inquiry");
  b.control.tagName = "BUTTON";
  b.control.dataset = { analyticsEvent: "send_enquiry_click", analyticsSection: "form" };
  installCtaTracking(b.logEvent, b.doc);
  b.click({ defaultPrevented: true, detail: 0 });
  assert.deepEqual(b.events(), [["send_enquiry_click", { page: "inquiry", section: "form" }]]);
});

test("skips disabled buttons, inert mobile-menu copies and removed tracking attributes", () => {
  const b = browser();
  installCtaTracking(b.logEvent, b.doc);
  b.control.disabled = true;
  b.click();
  b.control.disabled = false;
  b.control.inert = true;
  b.click();
  b.control.inert = false;
  b.control.ariaDisabled = "true";
  b.click();
  b.control.ariaDisabled = null;
  delete b.control.dataset.analyticsEvent;
  b.click();
  assert.deepEqual(b.events(), []);
});

test("counts a middle-click on a link, but never right-clicks or auxiliary button clicks", () => {
  const b = browser();
  installCtaTracking(b.logEvent, b.doc);
  b.click({ type: "auxclick", button: 1 });
  b.click({ type: "auxclick", button: 2 });
  b.click({ button: 2 });
  b.control.tagName = "BUTTON";
  b.click({ type: "auxclick", button: 1 });
  assert.equal(b.events().length, 1);
});

test("does not track unmarked controls or pages outside the approved public routes", () => {
  const b = browser("order_tracking");
  installCtaTracking(b.logEvent, b.doc);
  b.click();
  b.doc.body.dataset.analyticsPage = "home";
  b.click({ target: { closest: () => null } });
  b.click({ target: null });
  assert.deepEqual(b.events(), []);
});

test("initializes Firebase once and flushes clicks queued while the SDK loads", async () => {
  const sent = [];
  let resolveLogger;
  let loads = 0;
  const ready = new Promise((resolve) => { resolveLogger = resolve; });
  const tracker = createFirebaseTracker(firebaseConfig, () => { loads++; return ready; });
  tracker.track("get_eyeagle_click", { page: "home", section: "hero" });
  tracker.track("continue_to_checkout_click", { page: "store", section: "order_summary" });
  const initialization = tracker.initialize();
  assert.equal(initialization, tracker.initialize());
  await Promise.resolve();
  assert.equal(loads, 1);
  assert.deepEqual(sent, []);
  resolveLogger((...args) => sent.push(args));
  await initialization;
  tracker.track("send_enquiry_click", { page: "inquiry", section: "form" });
  assert.deepEqual(sent, [
    ["get_eyeagle_click", { page: "home", section: "hero" }],
    ["continue_to_checkout_click", { page: "store", section: "order_summary" }],
    ["send_enquiry_click", { page: "inquiry", section: "form" }],
  ]);
});

test("takes a snapshot of queued parameters so later UI changes do not change the event", async () => {
  const sent = [];
  const tracker = createFirebaseTracker(firebaseConfig, async () => (...args) => sent.push(args));
  const parameters = { page: "home", section: "hero", email: "private@example.com", coupon_code: "WELCOME10", blog_name: "A safer home" };
  tracker.track("get_eyeagle_click", parameters);
  parameters.page = "store";
  await tracker.initialize();
  assert.deepEqual(sent, [["get_eyeagle_click", { page: "home", section: "hero" }]]);
});

test("coupon codes survive SDK loading and are captured at submission time", async () => {
  const sent = [];
  const tracker = createFirebaseTracker(firebaseConfig, async () => (...args) => sent.push(args));
  const parameters = { page: "store", section: "order_summary", coupon_code: "WELCOME10", email: "private@example.com" };
  tracker.track("apply_discount_click", parameters);
  parameters.coupon_code = "CHANGED";
  await tracker.initialize();
  assert.deepEqual(sent, [["apply_discount_click", { page: "store", section: "order_summary", coupon_code: "WELCOME10" }]]);
  tracker.track("apply_discount_click", { page: "store", section: "order_summary", coupon_code: "NEXT20" });
  assert.equal(sent[1][1].coupon_code, "NEXT20");
});

test("the clicked blog title survives SDK loading and later parameter changes", async () => {
  const sent = [];
  const tracker = createFirebaseTracker(firebaseConfig, async () => (...args) => sent.push(args));
  const parameters = { page: "blog", section: "featured_article", blog_name: "A safer home", coupon_code: "WELCOME10", email: "private@example.com" };
  tracker.track("blog_click", parameters);
  parameters.blog_name = "Changed title";
  await tracker.initialize();
  assert.deepEqual(sent, [["blog_click", { page: "blog", section: "featured_article", blog_name: "A safer home" }]]);
  tracker.track("blog_click", { page: "blog_article", section: "related_articles", blog_name: "Another story" });
  assert.equal(sent[1][1].blog_name, "Another story");
});

test("unsupported browsers drop pending events without repeated initialization", async () => {
  let loads = 0;
  const tracker = createFirebaseTracker(firebaseConfig, async () => { loads++; return null; });
  tracker.track("get_eyeagle_click", { page: "home", section: "hero" });
  await tracker.initialize();
  tracker.track("get_eyeagle_click", { page: "home", section: "hero" });
  await tracker.initialize();
  assert.equal(loads, 1);
});

test("SDK initialization failures are handled without unhandled rejections", async () => {
  for (const load of [
    async () => { throw new Error("SDK import failed"); },
    () => { throw new Error("SDK unavailable"); },
  ]) {
    const tracker = createFirebaseTracker(firebaseConfig, load);
    tracker.track("get_eyeagle_click", { page: "home", section: "hero" });
    await assert.doesNotReject(tracker.initialize());
    assert.doesNotThrow(() => tracker.track("get_eyeagle_click", { page: "home", section: "hero" }));
  }
});

test("a failed Firebase logEvent call does not stop later clicks", async () => {
  let calls = 0;
  const tracker = createFirebaseTracker(firebaseConfig, async () => () => {
    calls++;
    if (calls === 1) throw new Error("Logging blocked");
  });
  tracker.track("get_eyeagle_click", { page: "home", section: "hero" });
  tracker.track("send_enquiry_click", { page: "inquiry", section: "form" });
  await assert.doesNotReject(tracker.initialize());
  assert.equal(calls, 2);
});

test("the default Firebase loader can be called during SSR without browser APIs", async () => {
  assert.equal(typeof window, "undefined");
  const tracker = createFirebaseTracker(firebaseConfig);
  await assert.doesNotReject(tracker.initialize());
  assert.doesNotThrow(() => tracker.track("get_eyeagle_click", { page: "home", section: "hero" }));
});
