"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { BUDGET_RANGES, PROJECT_CATEGORIES } from "@/constants/listing";
import { CITY_OPTIONS } from "@/constants/user";
import { cn } from "@/lib/utils";

function useFilterParam(key: string) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentValue = searchParams?.get(key) ?? "";

  const setValue = (value: string | null) => {
    const params = new URLSearchParams(searchParams?.toString());

    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }

    router.push(`${pathname}?${params.toString()}`);
  };

  return [currentValue, setValue] as const;
}

export function ProjectFilters() {
  const [location, setLocation] = useFilterParam("location");
  const [category, setCategory] = useFilterParam("category");
  const [budget, setBudget] = useFilterParam("budget");

  const appliedFilters = useMemo(() => {
    const filters = [] as string[];

    if (location) filters.push(`Location: ${location}`);
    if (category) {
      const categoryLabel = PROJECT_CATEGORIES.find((item) => item.value === category)?.label;
      if (categoryLabel) filters.push(`Category: ${categoryLabel}`);
    }
    if (budget) {
      const budgetLabel = BUDGET_RANGES.find((item) => item.value === budget)?.label;
      if (budgetLabel) filters.push(`Budget: ${budgetLabel}`);
    }

    return filters;
  }, [location, category, budget]);

  const clearFilters = () => {
    setLocation(null);
    setCategory(null);
    setBudget(null);
  };

  return (
    <aside className="flex flex-col gap-6 rounded-2xl border border-slate-200 p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Filters</h2>
        <p className="text-sm text-slate-500">Narrow down projects to match your services.</p>
      </div>

      <div className="space-y-3">
        <label className="block text-sm font-medium text-slate-700" htmlFor="location-filter">
          Location
        </label>
        <select
          id="location-filter"
          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
          value={location}
          onChange={(event) => setLocation(event.target.value || null)}
        >
          <option value="">All locations</option>
          {CITY_OPTIONS.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-slate-700">Category</p>
        <div className="grid gap-2">
          {PROJECT_CATEGORIES.map((item) => (
            <button
              key={item.value}
              className={cn(
                "rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400",
                category === item.value && "border-slate-900 bg-slate-900 text-white"
              )}
              onClick={() => setCategory(category === item.value ? null : item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-slate-700">Budget</p>
        <div className="grid gap-2">
          {BUDGET_RANGES.map((item) => (
            <button
              key={item.value}
              className={cn(
                "rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:border-slate-400",
                budget === item.value && "border-slate-900 bg-slate-900 text-white"
              )}
              onClick={() => setBudget(budget === item.value ? null : item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {appliedFilters.length ? (
          <ul className="text-xs text-slate-500">
            {appliedFilters.map((filter) => (
              <li key={filter}>• {filter}</li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500">No filters applied.</p>
        )}

        <button
          type="button"
          onClick={clearFilters}
          className="text-xs font-medium text-slate-600 transition hover:text-slate-900"
        >
          Clear filters
        </button>
      </div>
    </aside>
  );
}
