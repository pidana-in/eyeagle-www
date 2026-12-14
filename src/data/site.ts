export const siteMeta = {
  title: "EyEagle | Keeping You Safe, Wherever You Are",
  description:
    "From bathroom fall prevention to real-time emergency response — EyEagle is a complete safety system for families and groups who look out for each other.",
  gtmId: "G-7HPVGH0CKQ",
};

export const showNriPage = false;

export const navLinks = [
  { title: "How it Works", url: "/solution" },
  ...(showNriPage ? [{ title: "For NRIs", url: "/for-nris" }] : []),
  { title: "Bathroom Assessment", url: "/protection" },
  { title: "App", url: "/app" },
  { title: "About Us", url: "/about-us" },
  { title: "Blog", url: "/blog" },
];

export const userMenu = [
  { title: "Login", url: "/login" },
  { title: "Profile", url: "/profile" },
  { title: "My Orders", url: "/orders" },
  { title: "Logout", url: "" },
];

export const ctaButtonText = "Become a member";
export const ctaHref = "/store";

// Use the live contact flow until a dedicated scheduling destination is chosen.
export const bookCallHref = "/contact";
export const bookCallText = "Book a family call";

export const footerProductLinks = [
  {
    title: "Bathroom Safety kit",
    url: "https://shop.eyeagle.ai/products/eyeagle-package-prevention-app",
  },
  { title: "How it works", url: "/solution/" },
  { title: "Guardian X Kit", url: "/protection" },
  { title: "EyEagle App", url: "/app" },
];

export const footerCompanyLinks = [
  { title: "About Us", url: "/about-us" },
  { title: "Contact Us", url: "/contact" },
];

export const footerPolicyLinks = [
  { title: "Shipping Policy", url: "/shipping" },
  { title: "Refund Policy", url: "/refund" },
  { title: "Privacy Policy", url: "/privacy" },
  { title: "Terms of Service", url: "/tnc" },
];

export const footerCopyright =
  "@2026 EyEagle. All Rights Reserved. Designed & Developed by PIDANA Technologies Pvt. Ltd.";

export const socialLinks = {
  linkedin: "https://in.linkedin.com/in/eyeagle-ai-036996362?trk=org-employees",
  x: "https://www.x.com/eyeagle_ai",
  instagram: "https://www.instagram.com/eyeagle_ai",
  facebook: "https://www.facebook.com/share/157riPbHvhq/?mibextid=wwXIfr",
  youtube: "https://www.youtube.com/@eyeagle_ai?si=JsVgBSwxqc5rJTPW",
};
