import { getSiteRoutes } from "../routes";

export function getGroups(preview: boolean) {
  const routes = getSiteRoutes(preview);
  return [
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
      { label: "FAQs", href: routes.faqs },
    ] },
  ];
}

export function getPolicies(preview: boolean) {
  const routes = getSiteRoutes(preview);
  return [
    { label: "Privacy Policy", href: routes.privacy },
    { label: "Terms of Use", href: routes.terms },
    { label: "Shipping", href: routes.shipping },
    { label: "Refunds", href: routes.refunds },
  ];
}
