// src/hooks/useVoting.ts
import { useState } from 'react';
import { Contract } from 'ethers';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Candidate,
  ElectionState,
  VoterStatus,
  WinnerInfo,
  TransactionResult,
} from '../types';
import { POLL_INTERVAL, MOCK_CANDIDATES } from '../config/contract';

const IS_DEMO = !import.meta.env.VITE_CONTRACT_ADDRESS ||
  import.meta.env.VITE_CONTRACT_ADDRESS === '0x0000000000000000000000000000000000000000';

// ─── Demo state (used when no contract is deployed) ──────────────────────────
let demoState = {
  electionState: ElectionState.Active as ElectionState,
  endTime: BigInt(Math.floor(Date.now() / 1000) + 7200),
  candidates: [...MOCK_CANDIDATES],
  voters: new Map<string, { whitelisted: boolean; voted: boolean }>(),
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
async function fetchCandidates(contract: Contract): Promise<Candidate[]> {
  const raw = await contract.getCandidates();
  return raw.map((c: { id: bigint; name: string; manifesto: string; voteCount: bigint }) => ({
    id: c.id,
    name: c.name,
    manifesto: c.manifesto,
    voteCount: c.voteCount,
  }));
}

async function fetchElectionState(contract: Contract): Promise<{
  state: ElectionState;
  endTime: bigint;
}> {
  const [state, endTime] = await Promise.all([
    contract.electionState(),
    contract.electionEndTime(),
  ]);
  return { state: Number(state) as ElectionState, endTime };
}

// ─── Main hook ───────────────────────────────────────────────────────────────
export function useVoting(contract: Contract | null, account: string | null) {
  const queryClient = useQueryClient();
  const [lastTx, setLastTx] = useState<TransactionResult | null>(null);

  const contractKey = contract?.address ?? 'demo';

  // Election state + candidates (polled)
  const electionQuery = useQuery({
    queryKey: ['election', contractKey],
    queryFn: async () => {
      if (IS_DEMO) {
        return {
          state: demoState.electionState,
          endTime: demoState.endTime,
          candidates: demoState.candidates,
        };
      }
      if (!contract) throw new Error('No contract');
      const [{ state, endTime }, candidates] = await Promise.all([
        fetchElectionState(contract),
        fetchCandidates(contract),
      ]);
      return { state, endTime, candidates };
    },
    refetchInterval: POLL_INTERVAL,
    staleTime: POLL_INTERVAL / 2,
    enabled: IS_DEMO || !!contract,
  });

  const ownerQuery = useQuery({
    queryKey: ['owner', contractKey],
    queryFn: async (): Promise<string | null> => {
      if (IS_DEMO) return null;
      if (!contract) return null;
      return contract.owner();
    },
    enabled: !!contract && !IS_DEMO,
    staleTime: POLL_INTERVAL,
  });

  // Voter status (depends on account)
  const voterQuery = useQuery({
    queryKey: ['voter', account, contractKey],
    queryFn: async (): Promise<VoterStatus> => {
      if (!account) return { isWhitelisted: false, hasVoted: false };
      if (IS_DEMO) {
        const v = demoState.voters.get(account.toLowerCase());
        return {
          isWhitelisted: v?.whitelisted ?? true, // Everyone whitelisted in demo
          hasVoted: v?.voted ?? false,
        };
      }
      if (!contract) throw new Error('No contract');
      const [isWhitelisted, hasVoted] = await Promise.all([
        contract.isWhitelisted(account),
        contract.hasVoted(account),
      ]);
      return { isWhitelisted, hasVoted };
    },
    enabled: !!account && (IS_DEMO || !!contract),
    staleTime: 5000,
  });

  // Winner (only when ended)
  const winnerQuery = useQuery({
    queryKey: ['winner', contractKey],
    queryFn: async (): Promise<WinnerInfo | null> => {
      if (IS_DEMO) {
        if (demoState.electionState !== ElectionState.Ended) return null;
        const winner = [...demoState.candidates].sort((a, b) =>
          Number(b.voteCount - a.voteCount)
        )[0];
        return {
          winnerId: winner.id,
          winnerName: winner.name,
          winnerVotes: winner.voteCount,
        };
      }
      if (!contract) return null;
      try {
        const [id, name, votes] = await contract.getWinner();
        return { winnerId: id, winnerName: name, winnerVotes: votes };
      } catch {
        return null;
      }
    },
    enabled: (IS_DEMO || !!contract) && electionQuery.data?.state === ElectionState.Ended,
  });

  // Vote mutation
  const voteMutation = useMutation<TransactionResult, unknown, bigint>({
    mutationFn: async (candidateId: bigint): Promise<TransactionResult> => {
      if (IS_DEMO) {
        // Simulate transaction delay
        await new Promise(r => setTimeout(r, 1500));
        const acc = account?.toLowerCase() ?? '';
        const voter = demoState.voters.get(acc) ?? { whitelisted: true, voted: false };
        if (voter.voted) throw new Error('Already voted');
        demoState.candidates = demoState.candidates.map(c =>
          c.id === candidateId ? { ...c, voteCount: c.voteCount + BigInt(1) } : c
        );
        demoState.voters.set(acc, { ...voter, voted: true });
        const fakeHash = `0x${Array.from({ length: 64 }, () =>
          Math.floor(Math.random() * 16).toString(16)
        ).join('')}`;
        return { hash: fakeHash, candidateId };
      }

      if (!contract) throw new Error('No contract available');
      const tx = await contract.vote(candidateId);
      const receipt = await tx.wait();
      return { hash: receipt.hash, candidateId };
    },
    onSuccess: (result: TransactionResult) => {
      setLastTx(result);
      queryClient.invalidateQueries({ queryKey: ['election'] });
      queryClient.invalidateQueries({ queryKey: ['voter'] });
    },
  });

  // Admin: start election
  const startElectionMutation = useMutation({
    mutationFn: async (durationMinutes: number) => {
      if (IS_DEMO) {
        await new Promise(r => setTimeout(r, 1000));
        demoState.electionState = ElectionState.Active;
        demoState.endTime = BigInt(Math.floor(Date.now() / 1000) + durationMinutes * 60);
        return;
      }
      if (!contract) throw new Error('No contract');
      const tx = await contract.startElection(durationMinutes);
      await tx.wait();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['election'] }),
  });

  // Admin: end election
  const endElectionMutation = useMutation({
    mutationFn: async () => {
      if (IS_DEMO) {
        await new Promise(r => setTimeout(r, 1000));
        demoState.electionState = ElectionState.Ended;
        return;
      }
      if (!contract) throw new Error('No contract');
      const tx = await contract.endElection();
      await tx.wait();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['election'] });
      queryClient.invalidateQueries({ queryKey: ['winner'] });
    },
  });

  // Admin: add voters
  const addVotersMutation = useMutation({
    mutationFn: async (addresses: string[]) => {
      if (IS_DEMO) {
        await new Promise(r => setTimeout(r, 800));
        addresses.forEach(addr => {
          const existing = demoState.voters.get(addr.toLowerCase()) ?? { whitelisted: false, voted: false };
          demoState.voters.set(addr.toLowerCase(), { ...existing, whitelisted: true });
        });
        return;
      }
      if (!contract) throw new Error('No contract');
      const tx = await contract.addVoters(addresses);
      await tx.wait();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['voter'] }),
  });

  const actualState = electionQuery.data?.state ?? ElectionState.NotStarted;
  const actualEndTime = electionQuery.data?.endTime ?? BigInt(0);
  const now = BigInt(Math.floor(Date.now() / 1000));
  const isElectionExpired =
    actualState === ElectionState.Active &&
    actualEndTime > BigInt(0) &&
    now >= actualEndTime;

  return {
    // Data
    candidates: electionQuery.data?.candidates ?? [],
    electionState: actualState,
    endTime: actualEndTime,
    voterStatus: voterQuery.data ?? { isWhitelisted: false, hasVoted: false },
    winner: winnerQuery.data ?? null,
    lastTx,
    clearLastTx: () => setLastTx(null),
    ownerAddress: ownerQuery.data ?? null,
    isOwner: !!account && !!ownerQuery.data && account.toLowerCase() === ownerQuery.data.toLowerCase(),
    isElectionExpired,

    // Loading states
    isLoading: electionQuery.isLoading,
    isVoting: voteMutation.isPending,
    isAdmin: false, // set externally

    // Actions
    vote: (candidateId: bigint) => voteMutation.mutateAsync(candidateId),
    startElection: (minutes: number) => startElectionMutation.mutateAsync(minutes),
    endElection: () => endElectionMutation.mutateAsync(),
    addVoters: (addrs: string[]) => addVotersMutation.mutateAsync(addrs),

    // Errors
    voteError: voteMutation.error,
    startError: startElectionMutation.error,
    endError: endElectionMutation.error,
    addVotersError: addVotersMutation.error,

    isDemo: IS_DEMO,
  };
}
