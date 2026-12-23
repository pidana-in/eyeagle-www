export const assetRoot = "/playground/homepage-assets/figma-home";

export const devenderFamilyStory = {
  author: "Devender Kumar, Delhi",
  quote: "As someone living in a different city from my parents, this has been a game changer. The instant alerts give me peace of mind and keep me informed when it matters most during emergencies.",
  context: "Staying informed from another city",
};

export const familyVideo = (file: string, author?: string, label = "Video testimonial") => ({
  label: author ? `${label} by ${author}` : label,
  video: `/testimonials/${file}.mp4`,
  poster: `/testimonials/${file}.webp`,
});

export const systemParts = [
  { label: "Device", title: "Call for help", description: "The EyEagle Device sounds an immediate alarm at home.", image: "alternatives/device-detail.webp", alt: "Close-up of the wall-mounted EyEagle alarm beside a bathroom doorway" },
  { label: "App", title: "Always stay alert", description: "The EyEagle App alerts your Nest and keeps everyone informed.", image: "alternatives/app-alert-closeup.webp", alt: "A phone showing a mockup of an EyEagle bathroom SOS alert" },
  { label: "Response Team", title: "Never go unanswered", description: "If no one responds, our dedicated 24/7 Response Team steps in to help.", image: "alternatives/response-mid-call.webp", alt: "An EyEagle response specialist speaking on a headset" },
] as const;

export const triggerPaths = [
  ["SOS Button", "Help Within Reach", "Your parent can call for help from the Alert Unit without reaching for a phone.", "sos-button-scene-opt.webp", "An older adult pressing the SOS button on the EyEagle Alert Unit in a bathroom"],
  ["Door Lock Sensor", "Support Without a Press", "If the bathroom stays locked too long, the Alert Unit alerts trusted people automatically.", "door-timer-scene-opt.webp", "The Door Lock Sensor of the EyEagle Alert Unit fitted to a bathroom door"],
] as const;

export const responseSteps = [
  ["1", "Attention at Home", "The Home Hub sounds its alarm outside the bathroom so family, neighbours, staff or guards nearby can act.", "response-attention-home-wired-v3-opt.webp", "A parent noticing the wired EyEagle Home Hub with Alarm and its power adapter at home"],
  ["2", "Awareness Across Distance", "Every connected Nest member receives the alert and its location in the EyEagle app, wherever they are.", "response-awareness-distance-opt.webp", "A family member viewing an EyEagle alert while working away from home"],
  ["3", "EyEagle Is Alerted Too", "The EyEagle Response Team is notified alongside your Nest, ready to step in if needed.", "response-eyeagle-alerted-opt.webp", "An EyEagle response specialist receiving an alert"],
] as const;

export const ownershipSteps = [
  ["Assess & Dispatch", "We confirm the situation and location, then coordinate the appropriate emergency service.", "ownership-assess-dispatch-v2-opt.webp", "An EyEagle specialist assessing an incident"],
  ["Coordinate the Response", "We coordinate with responders and the receiving hospital when needed.", "ownership-coordinate-opt.webp", "Emergency responders arriving to help at home"],
  ["Keep the Nest Informed", "Your family gets clear updates on the response, where your parent is going and what happens next.", "ownership-inform-opt.webp", "A family member receiving an update during an emergency"],
  ["Stay Until Handover", "We follow the response through pickup and hospital handover, until admission is confirmed or a trusted person takes over.", "ownership-handover-opt.webp", "A hospital handover being coordinated"],
] as const;

export const independencePoints = [
  ["Support where they live", "Their home stays familiar."],
  ["Nothing to wear or charge", "Their routine stays uninterrupted."],
  ["No cameras or microphones", "Their privacy stays private."],
  ["Help stays within reach", "Their independence stays intact."],
] as const;

export const membershipGroups = [
  { label: "A Ready Home", rows: [
    ["Complete Home System", "Alert Unit with SOS Button and Door Lock Sensor, and Home Hub with Alarm."],
    ["Professional Installation", "Installed, configured and tested in the home."],
    ["Readiness Checks", "System, backup power and alert flow checked regularly."],
    ["Annual Safety Review", "Home safety reviewed as your parent’s needs change."],
  ] },
  { label: "A Connected Circle", rows: [
    ["Nest and App Setup", "Family, neighbours and caregivers connected beforehand."],
    ["Family Response Plan", "Contacts, home access and hospital preferences prepared."],
    ["Contact Reviews", "Trusted and backup contacts regularly confirmed."],
    ["Caregiver and Guard Setup", "People nearby understand the alarm and response."],
  ] },
  { label: "Human Support", rows: [
    ["Monthly Wellbeing Check-In", "A regular human check-in with your parent."],
  ] },
  { label: "Emergency Response", rows: [
    ["Doctors on Call", "Medical guidance is activated when a fall or other emergency is reported."],
    ["EyEagle Response", "The team takes ownership during a fall or emergency when the Nest cannot respond."],
    ["Ambulance Support", "Ambulance coordination and eligible emergency transport during an emergency."],
    ["Local Help Coordination", "Available support near the home is contacted and coordinated during an emergency."],
    ["Post-Incident Follow-Up", "After an emergency, the incident is reviewed and the response plan updated."],
  ] },
] as const;

export const membershipSummaries = {
  "A Ready Home": "Equipment, installation and regular safety checks",
  "A Connected Circle": "A shared response plan for family and caregivers",
  "Human Support": "Monthly wellbeing check-ins for your parent",
  "Emergency Response": "24/7 coordination with doctors, ambulances and local help",
} satisfies Record<(typeof membershipGroups)[number]["label"], string>;

export const bathroomSteps = [
  ["Assess the Bathroom", "We review access, movement, flooring, lighting and fixtures."],
  ["Recommend What Matters", "Improvements are based on your parent, their routine and their bathroom."],
  ["Install What You Choose", "EyEagle installs and checks the selected safety equipment."],
] as const;

export const flightOptions = [
  { key: "dubai", label: "Dubai → India", origin: "Dubai", fare: "$300–$700", time: "6–10 hours" },
  { key: "us", label: "US → India", origin: "United States", fare: "$1,200–$2,500", time: "20–30 hours" },
  { key: "europe", label: "Europe → India", origin: "Europe", fare: "$650–$1,400", time: "11–18 hours" },
] as const;
