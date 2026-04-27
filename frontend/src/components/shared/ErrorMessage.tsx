// src/components/shared/ErrorMessage.tsx
import { AlertTriangle } from 'lucide-react';
import { VotingError } from '../../types';

const ERROR_MESSAGES: Record<VotingError, { title: string; body: string }> = {
  NOT_WHITELISTED: {
    title: 'Not Whitelisted',
    body: 'Your wallet address is not on the eligible voter list for this election.',
  },
  ALREADY_VOTED: {
    title: 'Already Voted',
    body: 'You have already cast your vote in this election. Each address may only vote once.',
  },
  ELECTION_NOT_ACTIVE: {
    title: 'Election Not Active',
    body: 'Voting is only allowed while the election is active.',
  },
  ELECTION_EXPIRED: {
    title: 'Election Time Expired',
    body: 'The election has reached its configured end time. Waiting for the owner to close it.',
  },
  WRONG_NETWORK: {
    title: 'Wrong Network',
    body: 'Please switch to the correct network to participate in this election.',
  },
  NO_WALLET: {
    title: 'No Wallet Connected',
    body: 'Please connect your MetaMask wallet to vote.',
  },
  USER_REJECTED: {
    title: 'Transaction Rejected',
    body: 'You cancelled the transaction in MetaMask.',
  },
  UNKNOWN: {
    title: 'Something Went Wrong',
    body: 'An unexpected error occurred. Please try again.',
  },
};

interface Props {
  error: VotingError | string | null;
  onDismiss?: () => void;
}

export function ErrorMessage({ error, onDismiss }: Props) {
  if (!error) return null;

  const known = error as VotingError;
  const msg = ERROR_MESSAGES[known] ?? {
    title: 'Error',
    body: typeof error === 'string' ? error : 'An unexpected error occurred.',
  };

  return (
    <div
      className="flex items-start gap-3 p-4 rounded-xl bg-status-ended/10 border border-status-ended/30 animate-fade-in"
      role="alert"
      aria-live="assertive"
    >
      <AlertTriangle size={16} className="text-status-ended mt-0.5 flex-shrink-0" />
      <div className="flex-1">
        <p className="font-display font-600 text-sm text-status-ended">{msg.title}</p>
        <p className="text-slate-light text-sm font-body mt-0.5">{msg.body}</p>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-slate-text hover:text-white text-xs"
          aria-label="Dismiss error"
        >
          ✕
        </button>
      )}
    </div>
  );
}

// Utility to parse contract errors into VotingError codes
export function parseContractError(err: unknown): VotingError {
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  if (msg.includes('not whitelisted') || msg.includes('whitelist')) return 'NOT_WHITELISTED';
  if (msg.includes('already voted') || msg.includes('already_voted')) return 'ALREADY_VOTED';
  if (msg.includes('time expired') || msg.includes('election time expired')) return 'ELECTION_EXPIRED';
  if (msg.includes('not active') || msg.includes('election not active')) return 'ELECTION_NOT_ACTIVE';
  if (msg.includes('rejected') || msg.includes('user denied') || msg.includes('4001')) return 'USER_REJECTED';
  return 'UNKNOWN';
}
