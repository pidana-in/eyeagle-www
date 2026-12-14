import { playgroundRoutes as routes } from "../routes";

export const groups = [
  { label: "Explore", links: [
    { label: "Membership", href: routes.membership },
    { label: "App", href: routes.app },
    { label: "Bathroom Protection", href: "/protection" },
  ] },
  { label: "EyEagle", links: [
    { label: "Our Story", href: routes.story },
    { label: "Blog", href: routes.blog },
  ] },
  { label: "Here to help", links: [
    { label: "Contact", href: routes.contact },
    { label: "FAQs", href: `${routes.membership}#faqs` },
  ] },
];

export const policies = [
  { label: "Privacy Policy", href: routes.privacy },
  { label: "Terms of Use", href: routes.terms },
  { label: "Shipping", href: routes.shipping },
  { label: "Refunds", href: routes.refunds },
];
