// src/components/shared/ElectionStatusBanner.tsx
import { Clock, PlayCircle, StopCircle, Timer } from 'lucide-react';
import { ElectionState } from '../../types';
import { useCountdown } from '../../hooks/useCountdown';

interface Props {
  state: ElectionState;
  endTime: bigint;
}

const STATE_CONFIG = {
  [ElectionState.NotStarted]: {
    label: 'Not Started',
    icon: PlayCircle,
    color: 'text-status-pending',
    bg: 'bg-status-pending/10 border-status-pending/30',
    dot: 'bg-status-pending',
  },
  [ElectionState.Active]: {
    label: 'Active',
    icon: Timer,
    color: 'text-status-active',
    bg: 'bg-status-active/10 border-status-active/30',
    dot: 'bg-status-active',
  },
  [ElectionState.Ended]: {
    label: 'Ended',
    icon: StopCircle,
    color: 'text-status-ended',
    bg: 'bg-status-ended/10 border-status-ended/30',
    dot: 'bg-status-ended',
  },
};

export function ElectionStatusBanner({ state, endTime }: Props) {
  const countdown = useCountdown(endTime);
  const hasExpired = state === ElectionState.Active && endTime > BigInt(0) && countdown.isExpired;
  const displayState = hasExpired ? ElectionState.Ended : state;
  const config = STATE_CONFIG[displayState];
  const Icon = config.icon;
  const label = hasExpired ? 'Expired' : config.label;

  return (
    <div
      className={`flex flex-wrap items-center gap-4 px-5 py-3 rounded-xl border ${config.bg}`}
      role="status"
      aria-label={`Election status: ${label}`}
    >
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full ${config.dot} ${displayState === ElectionState.Active ? 'animate-pulse' : ''}`} />
        <Icon size={14} className={config.color} />
        <span className={`font-display font-600 text-sm uppercase tracking-wider ${config.color}`}>
          Election {label}
        </span>
      </div>

      {/* Countdown timer for active elections */}
      {displayState === ElectionState.Active && endTime > BigInt(0) && !countdown.isExpired && (
        <div className="flex items-center gap-1.5 text-slate-text text-xs font-body">
          <Clock size={12} />
          <span>Ends in</span>
          <code className="font-mono text-white bg-slate-ui px-2 py-0.5 rounded">
            {countdown.formatted}
          </code>
        </div>
      )}

      {hasExpired && (
        <div className="flex items-center gap-1.5 text-status-ended text-xs font-body">
          <Clock size={12} />
          <span>Voting window has expired</span>
        </div>
      )}
    </div>
  );
}
