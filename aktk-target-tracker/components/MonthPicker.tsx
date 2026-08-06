"use client";

import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { monthInputValue } from "@/lib/date";

export function MonthPicker({ month }: { month: string }) {
  const router = useRouter();
  return (
    <div className="month-control">
      <input
        aria-label="Reporting month"
        type="month"
        value={monthInputValue(month)}
        onChange={(event: ChangeEvent<HTMLInputElement>) => router.push(`/?month=${event.target.value}`)}
      />
    </div>
  );
}
