import type { ImageMetadata } from "astro";

import contactImage1 from "./assets/contact1-restored.png";
import contactImage2 from "./assets/contact2.png";
import contactImage3 from "./assets/contact3.png";
import contactImage4 from "./assets/contact4.png";

export interface ActionCard {
  image: ImageMetadata;
  alt: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  target?: "_blank" | "_self" | "_parent" | "_top";
}
export const PHONE_DISPLAY = "+91 94296 94911";
export const PHONE_TEL_LINK = "tel:+919429694911";

export const SUPPORT_EMAIL = "support@eyeagle.ai";
export const SUPPORT_EMAIL_LINK = `mailto:${SUPPORT_EMAIL}`;

export const HERO = {
  heading: "Need help protecting",
  headingEmphasis: "someone at home?",
  description:
    "Whether you're planning ahead or concerned about a recent fall, our team is here to help. We'll understand your home, answer your questions, and recommend the safest next steps, without any pressure.",
  image: contactImage1,
  imageAlt: "Need help protecting someone at home",
};

export const ACTION_CARDS: ActionCard[] = [
  {
    image: contactImage2,
    alt: "EyEagle specialist speaking with a family",
    title: "Talk to our team",
    description:
      "Speak directly with an EyEagle specialist to discuss your concerns and understand the safest options for your home.",
    ctaLabel: "Call the team",
    ctaHref: PHONE_TEL_LINK,
  },
  {
    image: contactImage3,
    alt: "EyEagle specialist preparing to speak with a family",
    title: "Chat with us on WhatsApp",
    description:
      "Tell us what you need help with and we’ll direct your enquiry to the right person on our team.",
    ctaLabel: "WhatsApp Us",
    ctaHref: "https://wa.me/918527522911",
    target: "_blank",
  },
];

export const PARTNER_CARD: ActionCard = {
  image: contactImage4,
  alt: "EyEagle team discussing a healthcare partnership",
  title: "Partner with EyEagle",
  description:
    "Bring safer homes to your community. We work with hospitals, senior living communities, housing societies and healthcare partners to prevent falls before they happen.",
  ctaLabel: "Discuss a partnership",
  ctaHref: SUPPORT_EMAIL_LINK,
};

export const CONTACT_LINES = [
  {
    label: "Email us",
    icon: "mail",
    href: SUPPORT_EMAIL_LINK,
    text: SUPPORT_EMAIL,
  },
  {
    label: "Call us",
    icon: "call",
    href: PHONE_TEL_LINK,
    text: PHONE_DISPLAY,
  },
] as const;

export const OFFICE_ADDRESS = {
  name: "BHIVE Workspace",
  lines: [
    "No.112, AKR Tech Park, 7th Mile Hosur Rd",
    "Krishna Reddy Industrial Area, Madivala",
    "Bangalore, Bangalore South, Karnataka",
    "India · 560068",
  ],
};
