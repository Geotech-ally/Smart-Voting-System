// src/components/results/ResultsDashboard.tsx
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';
import { Trophy, ExternalLink } from 'lucide-react';
import { Candidate, ElectionState, WinnerInfo } from '../../types';
import { ETHERSCAN_URL } from '../../config/contract';

interface Props {
  candidates: Candidate[];
  electionState: ElectionState;
  winner: WinnerInfo | null;
  lastTxHash?: string;
}

const COLORS = ['#C8FF00', '#888aA8', '#444460'];

export function ResultsDashboard({ candidates, electionState, winner, lastTxHash }: Props) {
  const totalVotes = candidates.reduce((sum, c) => sum + Number(c.voteCount), 0);

  const chartData = candidates.map((c, i) => ({
    name: c.name.split(' ')[0], // First name for chart brevity
    fullName: c.name,
    votes: Number(c.voteCount),
    percentage: totalVotes > 0 ? Math.round((Number(c.voteCount) / totalVotes) * 100) : 0,
    fill: COLORS[i] ?? '#444460',
  }));

  const pieData = chartData.map(d => ({
    name: d.name,
    value: d.votes,
  }));

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: Array<{ payload: typeof chartData[0] }> }) => {
    if (active && payload?.[0]) {
      const d = payload[0].payload;
      return (
        <div className="bg-ink-soft border border-slate-border rounded-xl p-3 shadow-xl">
          <p className="font-display font-700 text-white text-sm">{d.fullName}</p>
          <p className="text-volt text-sm font-body mt-1">
            {d.votes} votes <span className="text-slate-text">({d.percentage}%)</span>
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <section aria-label="Election Results Dashboard">
      {/* Winner banner */}
      {electionState === ElectionState.Ended && winner && (
        <div className="mb-6 p-5 rounded-2xl bg-volt-glow border-2 border-volt/40 flex items-center gap-4 animate-fade-in">
          <div className="w-12 h-12 rounded-xl bg-volt/20 flex items-center justify-center text-2xl">
            <Trophy size={22} className="text-volt" />
          </div>
          <div>
            <p className="text-volt/70 text-xs font-body uppercase tracking-widest mb-1">
              Election Winner
            </p>
            <p className="font-display font-800 text-2xl text-volt leading-none">
              {winner.winnerName}
            </p>
            <p className="text-slate-light text-sm font-body mt-1">
              {winner.winnerVotes.toString()} votes
            </p>
          </div>
        </div>
      )}

      {/* Charts grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar chart */}
        <div className="bg-ink-soft border border-slate-border rounded-2xl p-5">
          <h3 className="font-display font-600 text-sm text-slate-light uppercase tracking-wider mb-4">
            Vote Distribution
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barSize={32}>
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#8888A8', fontSize: 12, fontFamily: 'DM Sans' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#8888A8', fontSize: 11, fontFamily: 'DM Sans' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="votes" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie chart */}
        <div className="bg-ink-soft border border-slate-border rounded-2xl p-5">
          <h3 className="font-display font-600 text-sm text-slate-light uppercase tracking-wider mb-4">
            Percentage Breakdown
          </h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index] ?? '#444460'} />
                  ))}
                </Pie>
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span style={{ color: '#BBBBCC', fontSize: '12px', fontFamily: 'DM Sans' }}>
                      {value}
                    </span>
                  )}
                />
                <Tooltip
                  contentStyle={{
                    background: '#13131A',
                    border: '1px solid #333348',
                    borderRadius: '12px',
                    fontFamily: 'DM Sans',
                  }}
                  formatter={(value: number) => [`${value} votes`, '']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 mt-4">
        <div className="bg-ink-soft border border-slate-border rounded-xl p-4 text-center">
          <p className="font-display font-700 text-2xl text-white">{totalVotes}</p>
          <p className="text-slate-text text-xs font-body mt-0.5">Total Votes</p>
        </div>
        <div className="bg-ink-soft border border-slate-border rounded-xl p-4 text-center">
          <p className="font-display font-700 text-2xl text-white">{candidates.length}</p>
          <p className="text-slate-text text-xs font-body mt-0.5">Candidates</p>
        </div>
        <div className="bg-ink-soft border border-slate-border rounded-xl p-4 text-center">
          <p className="font-display font-700 text-2xl text-white">
            {chartData[0]?.percentage ?? 0}%
          </p>
          <p className="text-slate-text text-xs font-body mt-0.5">Leader Share</p>
        </div>
      </div>

      {/* Last transaction link */}
      {lastTxHash && (
        <a
          href={`${ETHERSCAN_URL}/tx/${lastTxHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex items-center gap-2 text-slate-text text-xs font-mono hover:text-volt transition-colors"
        >
          <ExternalLink size={12} />
          Last tx: {lastTxHash.slice(0, 18)}…
        </a>
      )}
    </section>
  );
}
