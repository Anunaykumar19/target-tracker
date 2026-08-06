import { DEFAULT_CHANNELS } from "@/lib/config";
import { monthBoundsUtc, monthLabel, monthProgress } from "@/lib/date";
import type { ChannelRow, DashboardData, MonthlyTargetRow, VideoRow } from "@/lib/types";

const sampleCounts = [1_240_000, 782_400, 346_800, 214_300, 88_700];

export function demoDashboardData(monthStart: string): DashboardData {
  const progress = monthProgress(monthStart);
  const { startIso } = monthBoundsUtc(monthStart);
  const baseDate = new Date(startIso).getTime();
  const channels = DEFAULT_CHANNELS.map((item, channelIndex) => {
    const channel: ChannelRow = {
      slug: item.slug,
      name: item.name,
      handle: item.handle,
      youtube_channel_id: null,
      uploads_playlist_id: null,
      default_good_target: item.goodTarget,
      default_decent_target: item.decentTarget,
      default_fantastic_target: item.fantasticTarget,
      active: true,
      sort_order: item.sortOrder,
    };
    const target: MonthlyTargetRow = {
      channel_slug: item.slug,
      month_start: monthStart,
      good_target: item.goodTarget,
      decent_target: item.decentTarget,
      fantastic_target: item.fantasticTarget,
    };
    const videos: VideoRow[] = sampleCounts.slice(0, 4 + (channelIndex % 2)).map((count, index) => ({
      video_id: `demo-${channelIndex}-${index}`,
      channel_slug: item.slug,
      title: [
        "The Story Everyone Missed",
        "Why This Viral Moment Actually Matters",
        "The Business Model Behind the Trend",
        "What the Media Did Not Explain",
        "A Complete Breakdown",
      ][index],
      thumbnail_url: `https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg`,
      published_at: new Date(baseDate + (index + 2) * 86_400_000).toISOString(),
      duration_seconds: 540 + index * 125,
      is_livestream: false,
      auto_long_form: true,
      manual_include: null,
      available: true,
      view_count: Math.round(count * (1 - channelIndex * 0.13)),
      like_count: 0,
      comment_count: 0,
      last_synced_at: new Date().toISOString(),
    }));
    const totalViews = videos.reduce((sum, video) => sum + video.view_count, 0);
    const next = totalViews < target.good_target
      ? { name: "Good" as const, value: target.good_target }
      : totalViews < target.decent_target
        ? { name: "Decent" as const, value: target.decent_target }
        : totalViews < target.fantastic_target
          ? { name: "Fantastic" as const, value: target.fantastic_target }
          : null;
    const achievement = totalViews >= target.fantastic_target
      ? "Fantastic" as const
      : totalViews >= target.decent_target
        ? "Decent" as const
        : totalViews >= target.good_target
          ? "Good" as const
          : "Building" as const;
    return {
      channel,
      target,
      totalViews,
      videoCount: videos.length,
      averageViews: Math.round(totalViews / videos.length),
      currentPace: Math.round(totalViews / Math.max(1, progress.elapsedDays)),
      projectedViews: progress.isCurrentMonth ? Math.round((totalViews / Math.max(1, progress.elapsedDays)) * progress.daysInMonth) : null,
      nextTargetName: next?.name ?? "Complete" as const,
      nextTargetValue: next?.value ?? target.fantastic_target,
      remainingViews: next ? next.value - totalViews : 0,
      requiredDailyPace: progress.isCurrentMonth && next ? Math.ceil((next.value - totalViews) / Math.max(1, progress.daysRemaining)) : null,
      achievement,
      videos: videos.map((video) => ({
        ...video,
        included: true,
        contributionPercent: (video.view_count / totalViews) * 100,
        performance: video.view_count >= 300_000 ? "green" as const : video.view_count >= 100_000 ? "yellow" as const : "red" as const,
      })),
    };
  });
  return {
    month: monthStart,
    monthLabel: monthLabel(monthStart),
    ...progress,
    lastSync: {
      id: 1,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
      status: "success",
      details: { demo: true },
      error: null,
    },
    channels,
    demoMode: true,
  };
}
