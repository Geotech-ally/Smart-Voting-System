// src/App.tsx
import { useState, useCallback } from 'react';
import { Toaster, toast } from 'react-hot-toast';
import { Vote, RefreshCw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

import { useWeb3 } from './hooks/useWeb3';
import { useContract } from './hooks/useContract';
import { useVoting } from './hooks/useVoting';
import { useCountdown } from './hooks/useCountdown';
import { TARGET_CHAIN_ID } from './config/contract';

import { WalletConnect } from './components/wallet/WalletConnect';
import { CandidateCard } from './components/candidates/CandidateCard';
import { VoteConfirmModal } from './components/voting/VoteConfirmModal';
import { TransactionBanner } from './components/voting/TransactionBanner';
import { VoterStatusBadge } from './components/voting/VoterStatusBadge';
import { ResultsDashboard } from './components/results/ResultsDashboard';
import { ElectionStatusBanner } from './components/shared/ElectionStatusBanner';
import { ErrorMessage, parseContractError } from './components/shared/ErrorMessage';
import { AdminPanel } from './components/admin/AdminPanel';
import { ElectionState, Candidate } from './types';

export default function App() {
  const web3 = useWeb3();
  const contract = useContract(web3.signer ?? web3.provider);
  const voting = useVoting(contract, web3.account);
  const queryClient = useQueryClient();

  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [voteError, setVoteError] = useState<string | null>(null);

  const countdown = useCountdown(voting.endTime);
  const isElectionOpen =
    voting.electionState === ElectionState.Active &&
    voting.endTime > BigInt(0) &&
    !countdown.isExpired;

  // Show admin options for demo or the on-chain contract owner.
  const isAdmin = voting.isDemo || voting.isOwner;

  const totalVotes = voting.candidates.reduce(
    (sum, c) => sum + Number(c.voteCount), 0
  );

  // Sort candidates by vote count for rank display
  const rankedCandidates = [...voting.candidates].sort(
    (a, b) => Number(b.voteCount - a.voteCount)
  );

  const handleSelect = (id: bigint) => {
    if (!web3.isConnected) {
      toast.error('Connect your wallet to vote');
      return;
    }
    if (web3.isWrongNetwork) {
      toast.error('Switch to the correct network first');
      return;
    }
    if (!voting.voterStatus.isWhitelisted) {
      setVoteError('NOT_WHITELISTED');
      return;
    }
    if (voting.voterStatus.hasVoted) {
      setVoteError('ALREADY_VOTED');
      return;
    }
    if (!isElectionOpen) {
      setVoteError(voting.electionState === ElectionState.Active ? 'ELECTION_EXPIRED' : 'ELECTION_NOT_ACTIVE');
      return;
    }

    const candidate = voting.candidates.find(c => c.id === id);
    if (candidate) {
      setSelectedCandidate(candidate);
      setShowModal(true);
      setVoteError(null);
    }
  };

  const handleVoteConfirm = useCallback(async () => {
    if (!selectedCandidate) return;
    try {
      await voting.vote(selectedCandidate.id);
      setShowModal(false);
      setSelectedCandidate(null);
      toast.success('Vote cast successfully!', {
        style: { background: '#13131A', color: '#fff', border: '1px solid #333348' },
        iconTheme: { primary: '#C8FF00', secondary: '#0A0A0F' },
      });
    } catch (err) {
      setShowModal(false);
      const code = parseContractError(err);
      setVoteError(code);
    }
  }, [selectedCandidate, voting]);

  const handleRefresh = () => {
    queryClient.invalidateQueries();
    toast('Refreshing data…', {
      icon: '🔄',
      style: { background: '#13131A', color: '#fff', border: '1px solid #333348' },
    });
  };

  const canVote = web3.isConnected &&
    !web3.isWrongNetwork &&
    voting.voterStatus.isWhitelisted &&
    !voting.voterStatus.hasVoted &&
    isElectionOpen;

  return (
    <div className="min-h-screen bg-ink text-white font-body">
      {/* Subtle background grid */}
      <div
        className="fixed inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#C8FF00 1px, transparent 1px), linear-gradient(90deg, #C8FF00 1px, transparent 1px)`,
          backgroundSize: '60px 60px',
        }}
      />

      {/* Demo banner */}
      {voting.isDemo && (
        <div className="relative z-10 bg-status-pending/10 border-b border-status-pending/20 px-4 py-2 text-center">
          <p className="text-status-pending text-xs font-body">
            🔧 <strong>Demo Mode</strong> — No contract deployed. Connect your MetaMask to interact with the mock election.
          </p>
        </div>
      )}

      {/* Header */}
      <header className="relative z-10 border-b border-slate-border px-4 sm:px-6 lg:px-8 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-volt flex items-center justify-center">
              <Vote size={18} className="text-ink" />
            </div>
            <div>
              <span className="font-display font-800 text-lg text-white leading-none block">
                CampusVote
              </span>
              <span className="text-slate-text text-xs font-body">
                Blockchain Elections
              </span>
            </div>
          </div>

          {/* Right: wallet + refresh */}
          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              className="p-2 text-slate-text hover:text-volt transition-colors rounded-lg hover:bg-slate-ui"
              aria-label="Refresh data"
            >
              <RefreshCw size={16} />
            </button>
            <WalletConnect
              account={web3.account}
              chainId={web3.chainId}
              isConnecting={web3.isConnecting}
              isWrongNetwork={web3.isWrongNetwork}
              error={web3.error}
              onConnect={web3.connect}
              onDisconnect={web3.disconnect}
              onSwitchNetwork={web3.switchNetwork}
            />
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">

        {/* Election status */}
        <div className="flex flex-wrap items-center gap-4 justify-between">
          <ElectionStatusBanner
            state={voting.electionState}
            endTime={voting.endTime}
          />
          <VoterStatusBadge
            status={voting.voterStatus}
            isConnected={web3.isConnected}
          />
        </div>

        {/* Error messages */}
        {voteError && (
          <ErrorMessage
            error={voteError}
            onDismiss={() => setVoteError(null)}
          />
        )}

        {/* Wrong network warning */}
        {web3.isConnected && web3.isWrongNetwork && (
          <ErrorMessage error="WRONG_NETWORK" />
        )}

        {/* Candidates grid */}
        <section aria-label="Candidates">
          <div className="flex items-baseline justify-between mb-5">
            <h2 className="font-display font-700 text-xl text-white">Candidates</h2>
            {web3.isConnected && canVote && (
              <p className="text-slate-text text-sm font-body">
                Select a candidate to cast your vote
              </p>
            )}
            {voting.voterStatus.hasVoted && (
              <p className="text-volt text-sm font-body flex items-center gap-1.5">
                ✓ You have voted
              </p>
            )}
          </div>

          {voting.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[0, 1, 2].map(i => (
                <div
                  key={i}
                  className="h-44 rounded-2xl bg-ink-soft border border-slate-border animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {rankedCandidates.map((candidate, rank) => (
                <CandidateCard
                  key={candidate.id.toString()}
                  candidate={candidate}
                  totalVotes={totalVotes}
                  isSelected={selectedCandidate?.id === candidate.id}
                  hasVoted={voting.voterStatus.hasVoted}
                  isActive={voting.electionState === ElectionState.Active}
                  rank={rank}
                  onSelect={handleSelect}
                />
              ))}
            </div>
          )}

          {/* Vote button */}
          {selectedCandidate && canVote && (
            <div className="mt-5 flex justify-center animate-slide-up">
              <button
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 bg-volt text-ink font-display font-700 px-8 py-3 rounded-xl hover:bg-volt-dim transition-all hover:shadow-lg hover:shadow-volt/20"
              >
                <Vote size={18} />
                Vote for {selectedCandidate.name}
              </button>
            </div>
          )}

          {/* Connect prompt */}
          {!web3.isConnected && (
            <div className="mt-5 text-center py-8 border border-dashed border-slate-border rounded-2xl">
              <p className="text-slate-text font-body text-sm mb-3">
                Connect your wallet to participate in the election
              </p>
              <button
                onClick={web3.connect}
                className="bg-volt text-ink font-display font-700 text-sm px-5 py-2.5 rounded-xl hover:bg-volt-dim transition-colors"
              >
                Connect MetaMask
              </button>
            </div>
          )}
        </section>

        {/* Results dashboard */}
        <section>
          <h2 className="font-display font-700 text-xl text-white mb-5">
            Live Results
          </h2>
          <ResultsDashboard
            candidates={rankedCandidates}
            electionState={voting.electionState}
            winner={voting.winner}
            lastTxHash={voting.lastTx?.hash}
          />
        </section>

        {/* Admin panel */}
        {isAdmin && (
          <section>
            <AdminPanel
              electionState={voting.electionState}
              isLoading={voting.isLoading}
              onStart={voting.startElection}
              onEnd={voting.endElection}
              onAddVoters={voting.addVoters}
              startError={voting.startError}
              endError={voting.endError}
              addVotersError={voting.addVotersError}
            />
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-border mt-12 px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-slate-text text-xs font-body">
          <span>CampusVote — Transparent On-Chain Elections</span>
          <span>
            Network: {web3.chainId === TARGET_CHAIN_ID ? '✓ Connected' : '— Not connected'}
          </span>
        </div>
      </footer>

      {/* Modals & overlays */}
      <VoteConfirmModal
        candidate={selectedCandidate}
        isOpen={showModal}
        isVoting={voting.isVoting}
        onConfirm={handleVoteConfirm}
        onCancel={() => {
          setShowModal(false);
          setSelectedCandidate(null);
        }}
      />
      <TransactionBanner
        tx={voting.lastTx}
        onDismiss={voting.clearLastTx}
      />
      <Toaster position="top-right" />
    </div>
  );
}
