import { DEFAULT_CHANNELS, VIDEO_GREEN_VIEWS, VIDEO_YELLOW_VIEWS } from "@/lib/config";
import { monthBoundsUtc, monthLabel, monthProgress } from "@/lib/date";
import { demoDashboardData } from "@/lib/demo";
import type {
  ChannelRow,
  DashboardChannel,
  DashboardData,
  MonthlyTargetRow,
  SyncRunRow,
  VideoRow,
} from "@/lib/types";

type RequestOptions = RequestInit & {
  prefer?: string;
};

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true" || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY;
}

function credentials(): { url: string; key: string } {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase environment variables are not configured");
  return { url: url.replace(/\/$/, ""), key };
}

async function dbFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { url, key } = credentials();
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(options.prefer ? { Prefer: options.prefer } : {}),
      ...options.headers,
    },
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Database request failed (${response.status}): ${body}`);
  }
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function selectRows<T>(path: string): Promise<T[]> {
  return dbFetch<T[]>(path);
}

export async function insertRows<T>(table: string, payload: unknown, options?: { onConflict?: string; ignore?: boolean }): Promise<T[]> {
  const conflict = options?.onConflict ? `?on_conflict=${encodeURIComponent(options.onConflict)}` : "";
  const resolution = options?.ignore ? "resolution=ignore-duplicates" : "resolution=merge-duplicates";
  return dbFetch<T[]>(`${table}${conflict}`, {
    method: "POST",
    body: JSON.stringify(payload),
    prefer: `${resolution},return=representation`,
  });
}

export async function patchRows<T>(path: string, payload: unknown): Promise<T[]> {
  return dbFetch<T[]>(path, {
    method: "PATCH",
    body: JSON.stringify(payload),
    prefer: "return=representation",
  });
}

export async function seedDefaultChannels(): Promise<void> {
  if (isDemoMode()) return;
  const existing = await selectRows<Pick<ChannelRow, "slug">>("channels?select=slug");
  const known = new Set(existing.map((row) => row.slug));
  const missing = DEFAULT_CHANNELS.filter((channel) => !known.has(channel.slug)).map((channel) => ({
    slug: channel.slug,
    name: channel.name,
    handle: channel.handle,
    default_good_target: channel.goodTarget,
    default_decent_target: channel.decentTarget,
    default_fantastic_target: channel.fantasticTarget,
    sort_order: channel.sortOrder,
    active: true,
  }));
  if (missing.length) await insertRows("channels", missing);
}

export async function ensureMonthlyTargets(monthStart: string): Promise<void> {
  if (isDemoMode()) return;
  const channels = await selectRows<ChannelRow>("channels?select=*&active=eq.true");
  if (!channels.length) return;
  const rows = channels.map((channel) => ({
    channel_slug: channel.slug,
    month_start: monthStart,
    good_target: channel.default_good_target,
    decent_target: channel.default_decent_target,
    fantastic_target: channel.default_fantastic_target,
  }));
  await insertRows("monthly_targets", rows, { onConflict: "channel_slug,month_start", ignore: true });
}

export async function getActiveChannels(): Promise<ChannelRow[]> {
  return selectRows<ChannelRow>("channels?select=*&active=eq.true&order=sort_order.asc");
}

export async function getAllKnownVideoIds(): Promise<string[]> {
  const rows = await selectRows<Pick<VideoRow, "video_id">>("videos?select=video_id&order=published_at.desc&limit=10000");
  return rows.map((row) => row.video_id);
}

function included(video: VideoRow): boolean {
  if (!video.available || video.is_livestream) return false;
  if (video.manual_include !== null) return video.manual_include;
  return video.auto_long_form;
}

export async function getDashboardData(monthStart: string): Promise<DashboardData> {
  if (isDemoMode()) return demoDashboardData(monthStart);
  await seedDefaultChannels();
  await ensureMonthlyTargets(monthStart);
  const { startIso, endIso } = monthBoundsUtc(monthStart);
  const [channels, targets, videos, syncRuns] = await Promise.all([
    selectRows<ChannelRow>("channels?select=*&active=eq.true&order=sort_order.asc"),
    selectRows<MonthlyTargetRow>(`monthly_targets?select=*&month_start=eq.${monthStart}`),
    selectRows<VideoRow>(
      `videos?select=*&published_at=gte.${encodeURIComponent(startIso)}&published_at=lt.${encodeURIComponent(endIso)}&order=view_count.desc`,
    ),
    selectRows<SyncRunRow>("sync_runs?select=*&order=started_at.desc&limit=1"),
  ]);
  const progress = monthProgress(monthStart);
  const targetMap = new Map(targets.map((target) => [target.channel_slug, target]));
  const channelData: DashboardChannel[] = channels.map((channel) => {
    const target = targetMap.get(channel.slug) ?? {
      channel_slug: channel.slug,
      month_start: monthStart,
      good_target: channel.default_good_target,
      decent_target: channel.default_decent_target,
      fantastic_target: channel.default_fantastic_target,
    };
    const rawVideos = videos.filter((video) => video.channel_slug === channel.slug);
    const counted = rawVideos.filter(included);
    const totalViews = counted.reduce((sum, video) => sum + Number(video.view_count), 0);
    const milestones = [
      { name: "Good" as const, value: Number(target.good_target) },
      { name: "Decent" as const, value: Number(target.decent_target) },
      { name: "Fantastic" as const, value: Number(target.fantastic_target) },
    ];
    const next = milestones.find((milestone) => totalViews < milestone.value);
    const achievement = totalViews >= target.fantastic_target
      ? "Fantastic"
      : totalViews >= target.decent_target
        ? "Decent"
        : totalViews >= target.good_target
          ? "Good"
          : "Building";
    const projectedViews = progress.isCurrentMonth && progress.elapsedDays > 0
      ? Math.round((totalViews / progress.elapsedDays) * progress.daysInMonth)
      : null;
    const remainingViews = next ? Math.max(0, next.value - totalViews) : 0;
    const requiredDailyPace = progress.isCurrentMonth && next
      ? Math.ceil(remainingViews / Math.max(1, progress.daysRemaining))
      : null;
    return {
      channel,
      target,
      totalViews,
      videoCount: counted.length,
      averageViews: counted.length ? Math.round(totalViews / counted.length) : 0,
      currentPace: progress.elapsedDays ? Math.round(totalViews / progress.elapsedDays) : 0,
      projectedViews,
      nextTargetName: next?.name ?? "Complete",
      nextTargetValue: next?.value ?? Number(target.fantastic_target),
      remainingViews,
      requiredDailyPace,
      achievement,
      videos: rawVideos.map((video) => ({
        ...video,
        included: included(video),
        contributionPercent: totalViews && included(video) ? (Number(video.view_count) / totalViews) * 100 : 0,
        performance: Number(video.view_count) >= VIDEO_GREEN_VIEWS
          ? "green"
          : Number(video.view_count) >= VIDEO_YELLOW_VIEWS
            ? "yellow"
            : "red",
      })),
    };
  });
  return {
    month: monthStart,
    monthLabel: monthLabel(monthStart),
    ...progress,
    lastSync: syncRuns[0] ?? null,
    channels: channelData,
    demoMode: false,
  };
}

export async function getSettingsData(monthStart: string): Promise<{ channels: ChannelRow[]; targets: MonthlyTargetRow[]; demoMode: boolean }> {
  if (isDemoMode()) {
    const data = demoDashboardData(monthStart);
    return { channels: data.channels.map((item) => item.channel), targets: data.channels.map((item) => item.target), demoMode: true };
  }
  await seedDefaultChannels();
  await ensureMonthlyTargets(monthStart);
  const [channels, targets] = await Promise.all([
    selectRows<ChannelRow>("channels?select=*&order=sort_order.asc"),
    selectRows<MonthlyTargetRow>(`monthly_targets?select=*&month_start=eq.${monthStart}&order=channel_slug.asc`),
  ]);
  return { channels, targets, demoMode: false };
}
