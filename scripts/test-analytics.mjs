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
  sendCtaEvent("send_enquiry_click", { page: "inquiry", section: "form", email: "private@example.com" }, (...args) => sent.push(args));
  assert.deepEqual(sent, [["send_enquiry_click", { page: "inquiry", section: "form" }]]);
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

test("excludes blog events and the removed lower-priority actions", () => {
  const sent = [];
  for (const event of [
    "open_featured_blog_click", "eyeagle_device_click", "apply_discount_click",
    "share_setup_with_family_click", "compare_with_alternatives_click", "get_app_click",
    "google_play_click", "notify_me_click", "discuss_a_partnership_click", "email_support_click",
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
  const parameters = { page: "home", section: "hero", email: "private@example.com" };
  tracker.track("get_eyeagle_click", parameters);
  parameters.page = "store";
  await tracker.initialize();
  assert.deepEqual(sent, [["get_eyeagle_click", { page: "home", section: "hero" }]]);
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
