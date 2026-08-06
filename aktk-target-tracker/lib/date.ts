import { IST_OFFSET_MINUTES } from "@/lib/config";

const IST_OFFSET_MS = IST_OFFSET_MINUTES * 60 * 1000;

export function currentMonthIST(date = new Date()): string {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01`;
}

export function normalizeMonth(value?: string | null): string {
  if (value && /^\d{4}-\d{2}$/.test(value)) return `${value}-01`;
  if (value && /^\d{4}-\d{2}-01$/.test(value)) return value;
  return currentMonthIST();
}

export function monthInputValue(monthStart: string): string {
  return monthStart.slice(0, 7);
}

export function monthLabel(monthStart: string): string {
  const [year, month] = monthStart.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(Date.UTC(year, month - 1, 15)));
}

export function monthBoundsUtc(monthStart: string): {
  startIso: string;
  endIso: string;
  daysInMonth: number;
} {
  const [year, month] = monthStart.split("-").map(Number);
  const startMs = Date.UTC(year, month - 1, 1) - IST_OFFSET_MS;
  const endMs = Date.UTC(year, month, 1) - IST_OFFSET_MS;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
    daysInMonth,
  };
}

export function monthProgress(monthStart: string, date = new Date()): {
  isCurrentMonth: boolean;
  elapsedDays: number;
  daysRemaining: number;
  daysInMonth: number;
} {
  const current = currentMonthIST(date);
  const { daysInMonth } = monthBoundsUtc(monthStart);
  if (monthStart < current) {
    return { isCurrentMonth: false, elapsedDays: daysInMonth, daysRemaining: 0, daysInMonth };
  }
  if (monthStart > current) {
    return { isCurrentMonth: false, elapsedDays: 0, daysRemaining: daysInMonth, daysInMonth };
  }
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  const day = shifted.getUTCDate();
  return {
    isCurrentMonth: true,
    elapsedDays: day,
    daysRemaining: Math.max(0, daysInMonth - day),
    daysInMonth,
  };
}

export function formatDateIST(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export function formatDateTimeIST(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(value));
}

export function formatDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
