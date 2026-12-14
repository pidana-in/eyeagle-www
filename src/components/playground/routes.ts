import { ctaHref } from "../../data/site";

export const playgroundRoutes = {
  home: "/playground/homepage-study",
  app: "/playground/app-study",
  membership: "/playground/membership-study",
  nri: "/nri",
  blog: "/playground/blog-study",
  story: "/playground/our-story-study",
  contact: "/playground/contact-study",
  inquiry: "/playground/inquiry-study",
  inquirySuccess: "/playground/inquiry-success-study",
  store: "/playground/store-study",
  checkout: "/playground/checkout-study",
  privacy: "/playground/policy-study",
  terms: "/playground/terms-study",
  shipping: "/playground/shipping-study",
  refunds: "/playground/refunds-study",
} as const;

const previewRoutes = {
  ...playgroundRoutes,
  articles: playgroundRoutes.blog,
  faqs: `${playgroundRoutes.membership}#faqs`,
};

const publicRoutes = {
  home: "/",
  app: "/app",
  membership: "/membership",
  nri: "/for-nris",
  blog: "/blog",
  articles: "/blogs",
  story: "/about-us",
  contact: "/contact",
  inquiry: "/inquiry",
  store: ctaHref,
  faqs: "/app#faqs",
  privacy: "/privacy",
  terms: "/tnc",
  shipping: "/shipping",
  refunds: "/refund",
};

export function getSiteRoutes(preview: boolean) {
  return preview ? previewRoutes : publicRoutes;
}
