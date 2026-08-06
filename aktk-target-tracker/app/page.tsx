import { ChannelCard } from "@/components/ChannelCard";
import { Header } from "@/components/Header";
import { MonthPicker } from "@/components/MonthPicker";
import { VideoTable } from "@/components/VideoTable";
import { requireSession } from "@/lib/auth";
import { formatDateTimeIST } from "@/lib/date";
import { getDashboardData } from "@/lib/db";
import { normalizeMonth } from "@/lib/date";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  await requireSession();
  const params = await searchParams;
  const month = normalizeMonth(params.month);
  const data = await getDashboardData(month);
  const allVideos = data.channels.flatMap((channel) => channel.videos.map((video) => ({ ...video, channelName: channel.channel.name })));

  return (
    <main className="shell">
      <Header demoMode={data.demoMode} />
      <section className="hero">
        <div>
          <div className="eyebrow">Monthly long-form performance</div>
          <h1>{data.monthLabel}</h1>
          <p className="subtext">Only standard long-form uploads published during this calendar month are counted. Older monthly reports continue updating as their videos gain more views.</p>
        </div>
        <MonthPicker month={data.month} />
      </section>
      {data.demoMode ? <div className="notice">Demo mode is active. Add Supabase and YouTube API environment variables to start live hourly tracking.</div> : null}
      <section className="channel-grid">
        {data.channels.map((channel) => <ChannelCard key={channel.channel.slug} data={channel} />)}
      </section>
      <section className="section">
        <div className="section-head">
          <div><h2 className="section-title">Video performance</h2><p className="section-note">Green is 300K+, yellow is 100K to 300K, and red is below 100K. {data.isCurrentMonth ? `${data.daysRemaining} days remain in the current cycle.` : "This historical report continues updating with current lifetime views."}</p></div>
          <div className="section-note">Last update: {data.lastSync?.completed_at ? formatDateTimeIST(data.lastSync.completed_at) : "Not synced yet"}</div>
        </div>
        <VideoTable videos={allVideos.sort((a, b) => Number(b.view_count) - Number(a.view_count))} demoMode={data.demoMode} />
      </section>
      <div className="footer">Targets reset automatically on the first day of each month. Reporting timezone: Asia/Kolkata.</div>
    </main>
  );
}
