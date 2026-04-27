// src/components/admin/AdminPanel.tsx
import { useState } from 'react';
import { Shield, Play, Square, UserPlus, ChevronDown, ChevronUp } from 'lucide-react';
import { ElectionState } from '../../types';

interface Props {
  electionState: ElectionState;
  isLoading: boolean;
  onStart: (minutes: number) => Promise<void>;
  onEnd: () => Promise<void>;
  onAddVoters: (addresses: string[]) => Promise<void>;
  startError: unknown;
  endError: unknown;
  addVotersError: unknown;
}

export function AdminPanel({
  electionState,
  isLoading,
  onStart,
  onEnd,
  onAddVoters,
  startError,
  endError,
  addVotersError,
}: Props) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [duration, setDuration] = useState(60);
  const [voterInput, setVoterInput] = useState('');
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const handleStart = async () => {
    setPendingAction('start');
    try {
      await onStart(duration);
    } finally {
      setPendingAction(null);
    }
  };

  const handleEnd = async () => {
    setPendingAction('end');
    try {
      await onEnd();
    } finally {
      setPendingAction(null);
    }
  };

  const handleAddVoters = async () => {
    const addresses = voterInput
      .split(/[\n,]+/)
      .map(a => a.trim())
      .filter(a => a.startsWith('0x') && a.length === 42);

    if (!addresses.length) return;
    setPendingAction('addVoters');
    try {
      await onAddVoters(addresses);
      setVoterInput('');
    } finally {
      setPendingAction(null);
    }
  };

  return (
    <div className="bg-ink-soft border border-volt/20 rounded-2xl overflow-hidden">
      <button
        onClick={() => setIsExpanded(p => !p)}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-2.5">
          <Shield size={16} className="text-volt" />
          <span className="font-display font-600 text-sm text-volt uppercase tracking-wider">
            Admin Panel
          </span>
          <span className="text-xs font-body text-slate-text bg-slate-ui px-2 py-0.5 rounded">
            Owner Only
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp size={16} className="text-slate-text" />
        ) : (
          <ChevronDown size={16} className="text-slate-text" />
        )}
      </button>

      {isExpanded && (
        <div className="px-5 pb-5 space-y-5 border-t border-slate-border animate-fade-in">
          {/* Start election */}
          {electionState === ElectionState.NotStarted && (
            <div className="pt-4">
              <p className="font-display font-600 text-xs text-slate-light uppercase tracking-wider mb-3">
                Start Election
              </p>
              <div className="flex gap-3 items-center">
                <div className="flex-1">
                  <label htmlFor="duration" className="text-slate-text text-xs font-body block mb-1">
                    Duration (minutes)
                  </label>
                  <input
                    id="duration"
                    type="number"
                    min={1}
                    max={10080}
                    value={duration}
                    onChange={e => setDuration(Number(e.target.value))}
                    className="w-full bg-ink-muted border border-slate-border rounded-lg px-3 py-2 text-white font-mono text-sm focus:outline-none focus:border-volt/50"
                  />
                </div>
                <button
                  onClick={handleStart}
                  disabled={!!pendingAction || isLoading}
                  className="flex items-center gap-2 bg-status-active text-ink font-display font-700 text-sm px-4 py-2.5 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 mt-4"
                >
                  {pendingAction === 'start' ? (
                    <span className="w-4 h-4 border-2 border-ink/30 border-t-ink rounded-full animate-spin" />
                  ) : (
                    <Play size={14} />
                  )}
                  Start
                </button>
              </div>
              {startError != null && (
                <p className="text-status-ended text-xs font-body mt-2">
                  {startError instanceof Error ? startError.message : 'Failed to start election'}
                </p>
              )}
            </div>
          )}

          {/* End election */}
          {electionState === ElectionState.Active && (
            <div className="pt-4">
              <p className="font-display font-600 text-xs text-slate-light uppercase tracking-wider mb-3">
                End Election
              </p>
              <button
                onClick={handleEnd}
                disabled={!!pendingAction || isLoading}
                className="flex items-center gap-2 bg-status-ended/20 border border-status-ended/40 text-status-ended font-display font-600 text-sm px-4 py-2.5 rounded-lg hover:bg-status-ended/30 transition-colors disabled:opacity-50"
              >
                {pendingAction === 'end' ? (
                  <span className="w-4 h-4 border-2 border-status-ended/30 border-t-status-ended rounded-full animate-spin" />
                ) : (
                  <Square size={14} />
                )}
                End Election Now
              </button>
              {endError != null && (
                <p className="text-status-ended text-xs font-body mt-2">
                  {endError instanceof Error ? endError.message : 'Failed to end election'}
                </p>
              )}
            </div>
          )}

          {/* Add voters */}
          <div className="pt-2">
            <p className="font-display font-600 text-xs text-slate-light uppercase tracking-wider mb-3">
              Whitelist Voters
            </p>
            <textarea
              value={voterInput}
              onChange={e => setVoterInput(e.target.value)}
              placeholder={"0xAbc…\n0xDef…\n(one address per line or comma-separated)"}
              rows={4}
              className="w-full bg-ink-muted border border-slate-border rounded-lg px-3 py-2 text-white font-mono text-xs focus:outline-none focus:border-volt/50 resize-none placeholder:text-slate-text/50"
            />
            <button
              onClick={handleAddVoters}
              disabled={!!pendingAction || !voterInput.trim()}
              className="mt-2 flex items-center gap-2 bg-slate-ui border border-slate-border text-slate-light font-display font-600 text-sm px-4 py-2.5 rounded-lg hover:bg-ink-muted transition-colors disabled:opacity-50"
            >
              {pendingAction === 'addVoters' ? (
                <span className="w-4 h-4 border-2 border-slate-text/30 border-t-slate-light rounded-full animate-spin" />
              ) : (
                <UserPlus size={14} />
              )}
              Add to Whitelist
            </button>
            {addVotersError != null && (
              <p className="text-status-ended text-xs font-body mt-2">
                {addVotersError instanceof Error ? addVotersError.message : 'Failed to add voters'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
