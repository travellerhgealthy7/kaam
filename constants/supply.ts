export const SUPPLY_PRICE_RANGES = [
  { value: "under_50k", label: "Under NPR 50k" },
  { value: "50k_200k", label: "NPR 50k - 200k" },
  { value: "200k_500k", label: "NPR 200k - 500k" },
  { value: "500k_1m", label: "NPR 5L - 10L" },
  { value: "over_1m", label: "NPR 10L+" },
] as const;

export type SupplyPriceRange = (typeof SUPPLY_PRICE_RANGES)[number]["value"];
