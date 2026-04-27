// src/components/voting/TransactionBanner.tsx
import { CheckCircle2, ExternalLink, X } from 'lucide-react';
import { ETHERSCAN_URL } from '../../config/contract';
import { TransactionResult } from '../../types';

interface Props {
  tx: TransactionResult | null;
  onDismiss: () => void;
}

export function TransactionBanner({ tx, onDismiss }: Props) {
  if (!tx) return null;

  const shortHash = `${tx.hash.slice(0, 10)}…${tx.hash.slice(-8)}`;

  return (
    <div className="fixed bottom-4 right-4 z-40 animate-slide-up">
      <div className="bg-ink-soft border border-status-active/30 rounded-2xl p-4 w-80 shadow-2xl">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-status-active/10 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 size={16} className="text-status-active" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-display font-600 text-sm text-white mb-1">Vote Cast Successfully!</p>
            <p className="text-slate-text text-xs font-body mb-2">
              Your vote has been recorded on-chain.
            </p>
            <div className="flex items-center gap-2">
              <code className="text-volt text-xs font-mono">{shortHash}</code>
              <a
                href={`${ETHERSCAN_URL}/tx/${tx.hash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-slate-text text-xs hover:text-volt transition-colors"
              >
                <ExternalLink size={11} />
                Etherscan
              </a>
            </div>
          </div>
          <button
            onClick={onDismiss}
            className="text-slate-text hover:text-white transition-colors flex-shrink-0"
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
