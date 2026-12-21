export const artworkOptions = [
  { value: "none", label: "No images", title: "Copy and layout without artwork" },
  { value: "option-1", label: "Option 1", title: "Flighty-inspired artwork" },
  { value: "option-2", label: "Option 2", title: "Nest mockups with colorful backdrops" },
  { value: "option-3", label: "Option 3", title: "Nest mockups with softer backdrops" },
] as const;

export type ArtworkMode = (typeof artworkOptions)[number]["value"];
