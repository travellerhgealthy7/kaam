export const PROJECT_CATEGORIES = [
  { value: "contractor", label: "Contractor" },
  { value: "designer", label: "Designer" },
] as const;

export const BUDGET_RANGES = [
  { value: "under_10_lakhs", label: "Under 10 Lakhs" },
  { value: "10_50_lakhs", label: "10 - 50 Lakhs" },
  { value: "50_100_lakhs", label: "50 Lakhs - 1 Crore" },
  { value: "over_1_crore", label: "1 Crore+" },
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number]["value"];
export type BudgetRange = (typeof BUDGET_RANGES)[number]["value"];
