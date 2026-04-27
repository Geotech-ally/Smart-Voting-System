// src/config/contract.ts
// Smart contract configuration and ABI

export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS as string;
export const TARGET_CHAIN_ID = Number(import.meta.env.VITE_CHAIN_ID || 11155111);
export const ETHERSCAN_URL = import.meta.env.VITE_ETHERSCAN_URL || 'https://sepolia.etherscan.io';
export const NETWORK_NAME = import.meta.env.VITE_NETWORK_NAME || 'Sepolia Testnet';
export const POLL_INTERVAL = Number(import.meta.env.VITE_POLL_INTERVAL || 10000);

// Full ABI for the CampusVoting smart contract
export const VOTING_ABI = [
  // View functions
  {
    "inputs": [],
    "name": "electionState",
    "outputs": [{ "internalType": "uint8", "name": "", "type": "uint8" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [{ "internalType": "address", "name": "", "type": "address" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getCandidates",
    "outputs": [
      {
        "components": [
          { "internalType": "uint256", "name": "id", "type": "uint256" },
          { "internalType": "string", "name": "name", "type": "string" },
          { "internalType": "string", "name": "manifesto", "type": "string" },
          { "internalType": "uint256", "name": "voteCount", "type": "uint256" }
        ],
        "internalType": "struct CampusVoting.Candidate[]",
        "name": "",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "voter", "type": "address" }],
    "name": "hasVoted",
    "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address", "name": "voter", "type": "address" }],
    "name": "isWhitelisted",
    "outputs": [{ "internalType": "bool", "name": "", "type": "bool" }],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getWinner",
    "outputs": [
      { "internalType": "uint256", "name": "winnerId", "type": "uint256" },
      { "internalType": "string", "name": "winnerName", "type": "string" },
      { "internalType": "uint256", "name": "winnerVotes", "type": "uint256" }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "electionEndTime",
    "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "stateMutability": "view",
    "type": "function"
  },
  // Write functions
  {
    "inputs": [{ "internalType": "uint256", "name": "candidateId", "type": "uint256" }],
    "name": "vote",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "uint256", "name": "durationInMinutes", "type": "uint256" }],
    "name": "startElection",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "endElection",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [{ "internalType": "address[]", "name": "voters", "type": "address[]" }],
    "name": "addVoters",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  // Events
  {
    "anonymous": false,
    "inputs": [
      { "indexed": true, "internalType": "address", "name": "voter", "type": "address" },
      { "indexed": true, "internalType": "uint256", "name": "candidateId", "type": "uint256" }
    ],
    "name": "Voted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      { "indexed": false, "internalType": "uint256", "name": "endTime", "type": "uint256" }
    ],
    "name": "ElectionStarted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [],
    "name": "ElectionEnded",
    "type": "event"
  }
] as const;

// Mock data for demo/development (when no contract is deployed)
export const MOCK_CANDIDATES = [
  {
    id: BigInt(0),
    name: "Alexandra Chen",
    manifesto: "ipfs://QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    voteCount: BigInt(142),
  },
  {
    id: BigInt(1),
    name: "Marcus Johnson",
    manifesto: "ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG",
    voteCount: BigInt(98),
  },
  {
    id: BigInt(2),
    name: "Priya Sharma",
    manifesto: "ipfs://QmZoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6ucp",
    voteCount: BigInt(76),
  },
];
