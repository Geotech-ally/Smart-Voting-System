// src/components/voting/VoteConfirmModal.tsx
import { AlertTriangle, X, CheckCircle } from 'lucide-react';
import { Candidate } from '../../types';

interface Props {
  candidate: Candidate | null;
  isOpen: boolean;
  isVoting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function VoteConfirmModal({ candidate, isOpen, isVoting, onConfirm, onCancel }: Props) {
  if (!isOpen || !candidate) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/80 backdrop-blur-sm"
        onClick={!isVoting ? onCancel : undefined}
      />

      {/* Modal */}
      <div className="relative bg-ink-soft border border-slate-border rounded-2xl p-6 w-full max-w-md animate-slide-up">
        <button
          onClick={onCancel}
          disabled={isVoting}
          className="absolute top-4 right-4 text-slate-text hover:text-white transition-colors disabled:opacity-50"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-volt-glow border border-volt/30 flex items-center justify-center">
            <AlertTriangle size={18} className="text-volt" />
          </div>
          <div>
            <h2 id="confirm-title" className="font-display font-700 text-lg text-white">
              Confirm Your Vote
            </h2>
            <p className="text-slate-text text-sm font-body">This action cannot be undone</p>
          </div>
        </div>

        <div className="bg-ink-muted rounded-xl p-4 mb-6 border border-slate-border">
          <p className="text-slate-text text-xs font-body uppercase tracking-wider mb-1">
            Voting for
          </p>
          <p className="font-display font-700 text-xl text-volt">{candidate.name}</p>
        </div>

        <ul className="space-y-2 mb-6">
          {[
            'MetaMask will open to confirm the transaction',
            'A small gas fee may apply',
            'Your vote is permanently recorded on-chain',
          ].map((note, i) => (
            <li key={i} className="flex items-start gap-2 text-slate-text text-sm font-body">
              <CheckCircle size={14} className="text-slate-text mt-0.5 flex-shrink-0" />
              {note}
            </li>
          ))}
        </ul>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={isVoting}
            className="flex-1 py-3 rounded-xl border border-slate-border text-slate-light font-display font-600 text-sm hover:bg-slate-ui transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isVoting}
            className="flex-1 py-3 rounded-xl bg-volt text-ink font-display font-700 text-sm hover:bg-volt-dim transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isVoting ? (
              <>
                <span className="w-4 h-4 border-2 border-ink/30 border-t-ink rounded-full animate-spin" />
                Confirming…
              </>
            ) : (
              'Confirm Vote'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
