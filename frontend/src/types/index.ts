// src/types/index.ts

export enum ElectionState {
  NotStarted = 0,
  Active = 1,
  Ended = 2,
}

export interface Candidate {
  id: bigint;
  name: string;
  manifesto: string; // IPFS CID or URL
  voteCount: bigint;
}

export interface VoterStatus {
  isWhitelisted: boolean;
  hasVoted: boolean;
}

export interface ElectionInfo {
  state: ElectionState;
  endTime: bigint;
  candidates: Candidate[];
}

export interface WinnerInfo {
  winnerId: bigint;
  winnerName: string;
  winnerVotes: bigint;
}

export interface Web3State {
  provider: import('ethers').BrowserProvider | null;
  signer: import('ethers').JsonRpcSigner | null;
  account: string | null;
  chainId: number | null;
  isConnecting: boolean;
  error: string | null;
}

export type VotingError =
  | 'NOT_WHITELISTED'
  | 'ALREADY_VOTED'
  | 'ELECTION_NOT_ACTIVE'
  | 'ELECTION_EXPIRED'
  | 'WRONG_NETWORK'
  | 'NO_WALLET'
  | 'USER_REJECTED'
  | 'UNKNOWN';

export interface TransactionResult {
  hash: string;
  candidateId: bigint;
}
