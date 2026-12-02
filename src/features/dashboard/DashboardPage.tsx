import { useEffect, useState } from 'react';
import { ActiveProfileCard } from './ActiveProfileCard';
import { MasterControl } from './MasterControl';
import { RecentStrip } from './RecentStrip';
import { SensorCard } from './SensorCard';
import { TrackingStage } from './TrackingStage';

function useNow(ms: number) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

export function DashboardPage() {
  const now = useNow(30_000);
  const date = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex h-screen flex-col gap-5 px-6 pb-7 pt-7 xl:px-8">
      <header className="flex items-center justify-between gap-5">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="t-overline text-fg-muted">
            {date.replace(',', '')} · {time}
          </span>
          <h1 className="text-h1">Dashboard</h1>
        </div>
        <MasterControl />
      </header>

      <div className="flex min-h-0 flex-1 gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <TrackingStage />
          <RecentStrip />
        </div>
        <aside className="flex w-[300px] shrink-0 flex-col gap-4 overflow-y-auto pr-1 xl:w-[340px]">
          <ActiveProfileCard />
          <SensorCard />
        </aside>
      </div>
    </div>
  );
}
