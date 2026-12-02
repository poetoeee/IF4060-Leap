import { useState } from 'react';
import { openOnboarding } from '@/features/onboarding/store';
import { useProfileUi } from '@/features/profiles/uiStore';
import { useAppStore, useProfiles } from '@/store';
import { useToast } from '@/store/toast';
import { SOURCE_META } from '@/tracking/labels';
import type { SourceStatus } from '@/tracking/types';
import { useTracking } from '@/tracking/useTracking';
import { Icon } from './Icon';
import { NavButton, NavItemMain, NavItemSub } from './NavItem';
import { StatusDot, type DotTone } from './StatusDot';

const STATUS: Record<SourceStatus, { text: string; tone: DotTone }> = {
  running: { text: 'connected', tone: 'success' },
  starting: { text: 'starting', tone: 'warning' },
  idle: { text: 'idle', tone: 'muted' },
  'no-device': { text: 'disconnected', tone: 'danger' },
  error: { text: 'error', tone: 'danger' },
};

export function Sidebar() {
  const [open, setOpen] = useState(true);
  const { sourceId, status, fps } = useTracking();
  const profiles = useProfiles();
  const activeId = useAppStore((s) => s.settings.activeProfileId);
  const openNewProfile = useProfileUi((s) => s.openNewProfile);
  const st = STATUS[status];

  return (
    <aside className="sticky top-0 flex h-screen w-[248px] shrink-0 flex-col gap-[26px] border-r bg-sidebar px-[14px] pb-4 pt-[22px]">
      <div className="flex items-center gap-3 pl-2">
        <img
          src={`${import.meta.env.BASE_URL}rekinter-logo.png`}
          alt="GesturMap logo"
          className="size-9 shrink-0 rounded-[9px] bg-white object-cover p-0.5 shadow-sm"
        />
        <div className="flex flex-col gap-px whitespace-nowrap">
          <span className="text-h3">GesturMap</span>
          <span className="t-overline text-fg-muted">gesture → input</span>
        </div>
      </div>

      <nav className="-mr-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pr-2">
        <span className="t-overline pb-2 pl-2.5 text-fg-muted">Workspace</span>
        <NavItemMain to="/" end icon="dashboard" label="Dashboard" />
        <NavItemMain to="/demo" icon="presentation" label="Demo Stage" />
        <div data-tour="mappings" className="flex flex-col gap-0.5">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="flex h-10 items-center gap-2.5 rounded-ctrl border-l-2 border-transparent py-2.5 pl-2.5 pr-2.5 text-left hover:bg-surface"
          >
            <Icon name="layers" className="text-fg-secondary" />
            <span className="min-w-0 flex-1 truncate text-body-md">Mappings</span>
            <Icon name="chevron-down" size={16} className={`text-fg-secondary transition-transform ${open ? '' : '-rotate-90'}`} />
          </button>
          {open && (
            <div className="pl-5">
              <div className="flex flex-col gap-0.5 border-l border-border-strong pl-1.5">
                {profiles.map((p) => (
                  <NavItemSub
                    key={p.id}
                    to={`/profiles/${p.id}`}
                    label={p.name}
                    caption={p.kind === 'template' ? 'Base · read-only' : 'Custom profile'}
                    trailing={
                      p.kind === 'template' ? (
                        <Icon name="lock" size={14} className="text-fg-muted" />
                      ) : p.id === activeId ? (
                        <StatusDot tone="accent" size={7} />
                      ) : null
                    }
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => openNewProfile()}
                className="mt-1 flex h-9 w-full items-center gap-2.5 rounded-ctrl border-l-2 border-transparent py-2 pl-2.5 pr-2.5 text-left text-body-md text-fg-secondary hover:bg-surface"
              >
                <Icon name="plus" size={16} />
                <span className="flex-1">New profile</span>
              </button>
            </div>
          )}
        </div>
      </nav>

      <div data-tour="help">
        <NavButton icon="info" label="Getting started" onClick={openOnboarding} />
      </div>

      <div className="flex items-center gap-2.5 rounded-ctrl-lg border bg-surface px-3 py-2.5">
        <StatusDot tone={st.tone} />
        <div className="flex min-w-0 flex-col gap-px whitespace-nowrap">
          <span className="truncate text-label">{sourceId ? SOURCE_META[sourceId].name : '—'}</span>
          <span className="t-overline truncate text-fg-muted">{status === 'running' ? `${st.text} · ${fps} fps` : st.text}</span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pl-2">
        <span className="min-w-0 truncate text-caption text-fg-muted">IF4060 · Kelompok 1 · 2026</span>
        <button type="button" onClick={resetDemoData} className="shrink-0 text-caption text-fg-muted hover:text-danger">
          Reset demo
        </button>
      </div>
    </aside>
  );
}

function resetDemoData() {
  if (!window.confirm('Reset all profiles and mappings to the demo seed?')) return;
  useAppStore.getState().resetDemoData();
  useToast.getState().show({ title: 'Demo data reset', message: 'Profiles are back to the seed.' });
}
