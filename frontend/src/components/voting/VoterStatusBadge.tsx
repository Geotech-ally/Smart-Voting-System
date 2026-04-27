// src/components/voting/VoterStatusBadge.tsx
import { ShieldCheck, ShieldX, CheckCircle2, Circle } from 'lucide-react';
import { VoterStatus } from '../../types';

interface Props {
  status: VoterStatus;
  isConnected: boolean;
}

export function VoterStatusBadge({ status, isConnected }: Props) {
  if (!isConnected) return null;

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* Whitelist status */}
      <div
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-body ${
          status.isWhitelisted
            ? 'bg-status-active/10 border-status-active/30 text-status-active'
            : 'bg-status-ended/10 border-status-ended/30 text-status-ended'
        }`}
        role="status"
        aria-label={status.isWhitelisted ? 'Voter whitelisted' : 'Not whitelisted'}
      >
        {status.isWhitelisted ? (
          <ShieldCheck size={13} />
        ) : (
          <ShieldX size={13} />
        )}
        {status.isWhitelisted ? 'Whitelisted' : 'Not Whitelisted'}
      </div>

      {/* Voted status */}
      <div
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-body ${
          status.hasVoted
            ? 'bg-volt-glow border-volt/30 text-volt'
            : 'bg-slate-ui border-slate-border text-slate-text'
        }`}
        role="status"
        aria-label={status.hasVoted ? 'Already voted' : 'Not yet voted'}
      >
        {status.hasVoted ? (
          <CheckCircle2 size={13} />
        ) : (
          <Circle size={13} />
        )}
        {status.hasVoted ? 'Voted' : 'Not Voted'}
      </div>
    </div>
  );
}
