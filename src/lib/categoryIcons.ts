const iconPath = "/images/";

export const CATEGORY_ICON: Record<
  "hair-care" | "skincare-body" | "health-wellness" | "accessories" | "bundles",
  string
> = {
  "hair-care": `${iconPath}oil-icon.png`,
  "skincare-body": `${iconPath}soap-icon.png`,
  "health-wellness": `${iconPath}pouch-icon.png`, // also remove the trailing space
  "accessories": `${iconPath}comb-icon.png`,
  "bundles": `${iconPath}bundle-icon.png`, // add any icon you have
};
