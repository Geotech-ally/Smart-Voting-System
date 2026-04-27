// src/components/candidates/CandidateCard.tsx
import { ExternalLink, CheckCircle2 } from 'lucide-react';
import { Candidate } from '../../types';

interface Props {
  candidate: Candidate;
  totalVotes: number;
  isSelected: boolean;
  hasVoted: boolean;
  isActive: boolean;
  rank: number;
  onSelect: (id: bigint) => void;
}

const AVATARS = ['🎓', '📚', '🏛️'];
const ACCENT_COLORS = [
  'border-volt/40 hover:border-volt',
  'border-slate-border hover:border-slate-light',
  'border-slate-border hover:border-slate-light',
];
const SELECTED_BG = [
  'bg-volt-glow border-volt',
  'bg-slate-ui border-slate-light',
  'bg-slate-ui border-slate-light',
];

export function CandidateCard({
  candidate,
  totalVotes,
  isSelected,
  hasVoted,
  isActive,
  rank,
  onSelect,
}: Props) {
  const percentage = totalVotes > 0
    ? Math.round((Number(candidate.voteCount) / totalVotes) * 100)
    : 0;

  const ipfsUrl = candidate.manifesto.startsWith('ipfs://')
    ? `https://ipfs.io/ipfs/${candidate.manifesto.slice(7)}`
    : candidate.manifesto;

  const isClickable = isActive && !hasVoted;

  return (
    <div
      onClick={() => isClickable && onSelect(candidate.id)}
      className={`
        relative rounded-2xl border-2 p-6 transition-all duration-300
        ${isSelected ? SELECTED_BG[rank] : 'bg-ink-soft border-slate-border'}
        ${ACCENT_COLORS[rank]}
        ${isClickable ? 'cursor-pointer hover:-translate-y-1 hover:shadow-xl' : 'cursor-default'}
        ${isSelected ? 'scale-[1.01]' : ''}
      `}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={e => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
          onSelect(candidate.id);
        }
      }}
      aria-label={`Select ${candidate.name}`}
      aria-pressed={isSelected}
    >
      {/* Rank badge */}
      {rank === 0 && (
        <span className="absolute -top-3 left-5 bg-volt text-ink text-xs font-display font-700 px-2 py-0.5 rounded-full">
          LEADING
        </span>
      )}

      {/* Selected indicator */}
      {isSelected && (
        <div className="absolute top-4 right-4">
          <CheckCircle2 size={20} className="text-volt" />
        </div>
      )}

      <div className="flex items-start gap-4 mb-5">
        <div className="w-12 h-12 rounded-xl bg-slate-ui flex items-center justify-center text-2xl flex-shrink-0">
          {AVATARS[rank] || '👤'}
        </div>
        <div className="min-w-0">
          <h3 className="font-display font-700 text-lg text-white leading-tight">
            {candidate.name}
          </h3>
          <a
            href={ipfsUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={e => e.stopPropagation()}
            className="flex items-center gap-1 text-slate-text text-xs font-body hover:text-volt transition-colors mt-1"
          >
            <ExternalLink size={11} />
            View Manifesto (IPFS)
          </a>
        </div>
      </div>

      {/* Vote count */}
      <div className="mb-3">
        <div className="flex justify-between items-baseline mb-1.5">
          <span className="text-slate-text text-xs font-body">VOTES</span>
          <div className="flex items-baseline gap-2">
            <span className="font-display font-700 text-xl text-white">
              {candidate.voteCount.toString()}
            </span>
            <span className="text-slate-text text-sm font-body">{percentage}%</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 bg-slate-ui rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              rank === 0 ? 'bg-volt' : 'bg-slate-text'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    </div>
  );
}
