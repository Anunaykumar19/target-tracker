import Link from "next/link";
import { Header } from "@/components/Header";
import { MonthPicker } from "@/components/MonthPicker";
import { SettingsPanel } from "@/components/SettingsPanel";
import { requireSession } from "@/lib/auth";
import { getSettingsData } from "@/lib/db";
import { monthLabel, normalizeMonth } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireSession();
  const params = await searchParams;
  const month = normalizeMonth(params.month);
  const data = await getSettingsData(month);
  return (
    <main className="shell">
      <Header demoMode={data.demoMode} />
      <section className="hero">
        <div><div className="eyebrow">Admin controls</div><h1>Settings</h1><p className="subtext">Edit targets for {monthLabel(month)}, add channels, and control which videos are counted.</p></div>
        <MonthPicker month={month} />
      </section>
      <SettingsPanel channels={data.channels} targets={data.targets} month={month} demoMode={data.demoMode} />
      <p className="footer"><Link href="/">Return to dashboard</Link></p>
    </main>
  );
}
