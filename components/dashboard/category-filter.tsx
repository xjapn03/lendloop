"use client";

import { CATEGORY_LABELS, TOOL_CATEGORIES, type ToolCategory } from "@/convex/lib/constants";
import { cn } from "@/lib/utils";

export function CategoryFilter({
  value,
  onChange,
}: {
  value: ToolCategory | "all";
  onChange: (value: ToolCategory | "all") => void;
}) {
  const options: Array<{ value: ToolCategory | "all"; label: string }> = [
    { value: "all", label: "All" },
    ...TOOL_CATEGORIES.map((category) => ({
      value: category,
      label: CATEGORY_LABELS[category],
    })),
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            value === option.value
              ? "border-teal-700 bg-teal-700 text-white"
              : "border-stone-300 bg-white text-stone-600 hover:border-stone-400 hover:text-stone-900",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
