export type ChannelRow = {
  slug: string;
  name: string;
  handle: string;
  youtube_channel_id: string | null;
  uploads_playlist_id: string | null;
  default_good_target: number;
  default_decent_target: number;
  default_fantastic_target: number;
  active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
};

export type MonthlyTargetRow = {
  channel_slug: string;
  month_start: string;
  good_target: number;
  decent_target: number;
  fantastic_target: number;
  created_at?: string;
  updated_at?: string;
};

export type VideoRow = {
  video_id: string;
  channel_slug: string;
  title: string;
  thumbnail_url: string | null;
  published_at: string;
  duration_seconds: number;
  is_livestream: boolean;
  auto_long_form: boolean;
  manual_include: boolean | null;
  available: boolean;
  view_count: number;
  like_count: number;
  comment_count: number;
  last_synced_at: string;
  created_at?: string;
  updated_at?: string;
};

export type SyncRunRow = {
  id: number;
  started_at: string;
  completed_at: string | null;
  status: "running" | "success" | "error";
  details: Record<string, unknown> | null;
  error: string | null;
};

export type DashboardVideo = VideoRow & {
  included: boolean;
  contributionPercent: number;
  performance: "green" | "yellow" | "red";
};

export type DashboardChannel = {
  channel: ChannelRow;
  target: MonthlyTargetRow;
  totalViews: number;
  videoCount: number;
  averageViews: number;
  currentPace: number;
  projectedViews: number | null;
  nextTargetName: "Good" | "Decent" | "Fantastic" | "Complete";
  nextTargetValue: number;
  remainingViews: number;
  requiredDailyPace: number | null;
  achievement: "Building" | "Good" | "Decent" | "Fantastic";
  videos: DashboardVideo[];
};

export type DashboardData = {
  month: string;
  monthLabel: string;
  isCurrentMonth: boolean;
  daysInMonth: number;
  elapsedDays: number;
  daysRemaining: number;
  lastSync: SyncRunRow | null;
  channels: DashboardChannel[];
  demoMode: boolean;
};
