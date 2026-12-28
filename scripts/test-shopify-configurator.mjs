import assert from "node:assert/strict";
import {
  EYEAGLE_MEMBERSHIP_PLANS,
  EYEAGLE_VARIANT_IDS,
  getEyEagleConfiguredPurchase,
  getEyEagleDevicePurchase,
  normalizeDiscountCode,
  withDiscountCode,
} from "../src/data/shopify-configurator.ts";

// Spot checks against shop.eyeagle.ai/products/eyeagle-home-system: bathrooms, extra Alert Units, months,
// variant, price before GST.
const cases = [
  [1, 0, 36, "50777552093377", 44_999],
  [1, 0, 12, "50777552126145", 35_999],
  [1, 0, 0, "50777552158913", 29_999],
  [1, 1, 36, "50777552388289", 53_998],
  [2, 0, 36, "50777552486593", 64_998],
  [2, 1, 0, "50777552847041", 58_997],
  [3, 4, 36, "50777554059457", 120_993],
  [3, 4, 12, "50777554092225", 111_993],
  [3, 4, 0, "50777554124993", 105_993],
];

// Every configuration the page offers can be checked out.
assert.equal(Object.keys(EYEAGLE_VARIANT_IDS).length, 45);

for (const [bathrooms, additionalSos, months, variantId, totalInr] of cases) {
  const purchase = getEyEagleConfiguredPurchase(bathrooms, additionalSos, months);
  assert.ok(purchase, `Missing purchase for ${bathrooms}:${additionalSos}:${months}`);
  assert.equal(purchase.membershipMonths, months);
  assert.equal(purchase.variantId, variantId);
  assert.equal(purchase.totalInr, totalInr);
  assert.equal(purchase.quantity, 1);
  assert.equal(
    purchase.checkoutUrl,
    `https://shop.eyeagle.ai/cart/${variantId}:1`,
  );
}

// Three years stays the default.
assert.equal(getEyEagleConfiguredPurchase(1, 0)?.totalInr, 44_999);

// The three system prices: upfront only, with one year, with three years.
assert.deepEqual(
  [0, 12, 36].map((months) => getEyEagleConfiguredPurchase(1, 0, months)?.totalInr),
  [29_999, 35_999, 44_999],
);
assert.equal(getEyEagleConfiguredPurchase(3, 4, 12)?.totalInr, 111_993);
assert.equal(getEyEagleConfiguredPurchase(2, 1, 0)?.totalInr, 58_997);

// Every configuration is priced and links to its Shopify variant.
for (const bathrooms of [1, 2, 3]) {
  for (const additionalSos of [0, 1, 2, 3, 4]) {
    for (const months of Object.keys(EYEAGLE_MEMBERSHIP_PLANS).map(Number)) {
      const purchase = getEyEagleConfiguredPurchase(bathrooms, additionalSos, months);
      assert.ok(purchase, `Missing purchase for ${bathrooms}:${additionalSos}:${months}`);
      const variantId = EYEAGLE_VARIANT_IDS[`${bathrooms}:${additionalSos}:${months}`];
      assert.ok(variantId, `Missing variant for ${bathrooms}:${additionalSos}:${months}`);
      assert.equal(purchase.variantId, variantId);
      assert.equal(purchase.checkoutUrl, variantId && `https://shop.eyeagle.ai/cart/${variantId}:1`);
    }
  }
}


for (const invalid of [[0, 0, 36], [4, 0, 36], [1, -1, 36], [1, 5, 36], [1.5, 0, 36], [1, 0.5, 36], [1, 0, 24], [1, 0, Number.NaN]]) {
  assert.equal(getEyEagleConfiguredPurchase(...invalid), null);
}

// Device only: Home Hub + Alert Unit, installed, with one year of membership.
assert.equal(getEyEagleDevicePurchase().totalInr, 24_999);
assert.equal(getEyEagleDevicePurchase().membershipMonths, 12);
assert.equal(getEyEagleDevicePurchase().checkoutUrl, "https://shop.eyeagle.ai/cart/50815924895937:1");

// Production product listings give the pre-GST price and Shopify variant for each combination.
const bundles = [
  [1, 0, "50815924895937", 24_999],
  [2, 0, "51660900139201", 33_998],
  [1, 1, "51660901712065", 39_998],
  [1, 2, "51660901744833", 54_997],
  [2, 1, "51660901777601", 48_997],
  [2, 2, "51660901810369", 63_996],
];
for (const [alertUnits, kits, variantId, totalInr] of bundles) {
  const purchase = getEyEagleDevicePurchase(alertUnits, kits);
  assert.equal(purchase.membershipMonths, 12);
  assert.equal(purchase.totalInr, totalInr);
  assert.equal(purchase.variantId, variantId);
  assert.equal(purchase.checkoutUrl, `https://shop.eyeagle.ai/cart/${variantId}:1`);
}

// Event discount codes from /store?code=… are carried to checkout.
assert.equal(normalizeDiscountCode(" diwali-2026 "), "DIWALI-2026");
for (const invalid of [null, undefined, "", "   ", "SAVE 10", "A,B", "10%OFF", "X".repeat(51)]) {
  assert.equal(normalizeDiscountCode(invalid), null);
}
assert.equal(withDiscountCode("https://shop.eyeagle.ai/cart/1:1", "DIWALI"), "https://shop.eyeagle.ai/cart/1:1?discount=DIWALI");
assert.equal(withDiscountCode("https://shop.eyeagle.ai/cart/1:1", null), "https://shop.eyeagle.ai/cart/1:1");

console.log(`Validated ${cases.length} Complete Home System configurations and ${bundles.length} EyEagle device bundles.`);
