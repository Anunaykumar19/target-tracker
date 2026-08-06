import { compactNumber, fullNumber, percent } from "@/lib/format";
import type { DashboardChannel } from "@/lib/types";

export function ChannelCard({ data }: { data: DashboardChannel }) {
  const milestones = [
    { name: "Good", value: Number(data.target.good_target) },
    { name: "Decent", value: Number(data.target.decent_target) },
    { name: "Fantastic", value: Number(data.target.fantastic_target) },
  ];
  return (
    <article className="channel-card">
      <div className="channel-head">
        <div>
          <h2 className="channel-name">{data.channel.name}</h2>
          <div className="handle">{data.channel.handle}</div>
        </div>
        <span className={`badge ${data.achievement}`}>{data.achievement}</span>
      </div>
      <div className="big-number">{compactNumber(data.totalViews)}</div>
      <div className="big-label">views from {data.videoCount} counted long-form videos</div>
      <div className="milestones">
        {milestones.map((milestone) => {
          const progress = milestone.value ? Math.min(100, (data.totalViews / milestone.value) * 100) : 0;
          return (
            <div key={milestone.name}>
              <div className="milestone-top">
                <span className="milestone-name">{milestone.name}</span>
                <span className="milestone-value">{percent(progress)} of {compactNumber(milestone.value)}</span>
              </div>
              <div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
            </div>
          );
        })}
      </div>
      <div className="stats-grid">
        <div className="stat"><div className="stat-label">Remaining to {data.nextTargetName}</div><div className="stat-value">{compactNumber(data.remainingViews)}</div></div>
        <div className="stat"><div className="stat-label">Required daily pace</div><div className="stat-value">{data.requiredDailyPace === null ? "Closed" : compactNumber(data.requiredDailyPace)}</div></div>
        <div className="stat"><div className="stat-label">Current daily pace</div><div className="stat-value">{compactNumber(data.currentPace)}</div></div>
        <div className="stat"><div className="stat-label">Projected month end</div><div className="stat-value">{data.projectedViews === null ? "Past month" : compactNumber(data.projectedViews)}</div></div>
        <div className="stat"><div className="stat-label">Average per video</div><div className="stat-value">{compactNumber(data.averageViews)}</div></div>
        <div className="stat"><div className="stat-label">Exact monthly views</div><div className="stat-value">{fullNumber(data.totalViews)}</div></div>
      </div>
    </article>
  );
}
