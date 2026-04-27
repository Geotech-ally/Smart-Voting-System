# CampusVote 🗳️

A transparent, blockchain-based campus voting system built with React + TypeScript and Ethereum.

---

## ✨ Features

- **MetaMask Wallet Integration** — Connect/disconnect, account display, network detection & auto-switch
- **Candidate Display** — Cards with name, IPFS manifesto links, and live vote counts
- **Voting Interface** — Select, confirm via modal, MetaMask signs transaction on-chain
- **Voter Validation** — Whitelist check, duplicate vote prevention, election state enforcement
- **Live Results Dashboard** — Bar chart + pie chart (Recharts), percentages, winner announcement
- **Election Status** — Not Started / Active / Ended with countdown timer
- **Transaction Transparency** — Hash display + Etherscan deeplink after every vote
- **Admin Panel** — Start/end election, whitelist voters (owner only)
- **Demo Mode** — Works without a deployed contract for UI development

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <repo>
cd campus-vote
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
VITE_CONTRACT_ADDRESS=0xYourContractAddress
VITE_CHAIN_ID=11155111          # Sepolia testnet
VITE_ETHERSCAN_URL=https://sepolia.etherscan.io
VITE_NETWORK_NAME=Sepolia Testnet
VITE_POLL_INTERVAL=10000
```

> 💡 Leave `VITE_CONTRACT_ADDRESS` empty or as zero-address to run in **Demo Mode**.

### 3. Start Development Server

```bash
npm run dev
```

### 4. Build for Production

```bash
npm run build
npm run preview
```

---

## 📜 Smart Contract Deployment

The Solidity contract is at `contracts/CampusVoting.sol`.

### Using Hardhat

```bash
npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
npx hardhat init
```

Deployment script example:

```javascript
// scripts/deploy.js
const { ethers } = require("hardhat");

async function main() {
  const names = ["Alexandra Chen", "Marcus Johnson", "Priya Sharma"];
  const manifestos = [
    "ipfs://QmXoy...",
    "ipfs://QmYwA...",
    "ipfs://QmZoy...",
  ];

  const CampusVoting = await ethers.getContractFactory("CampusVoting");
  const contract = await CampusVoting.deploy(names, manifestos);
  await contract.waitForDeployment();

  console.log("CampusVoting deployed to:", await contract.getAddress());
}

main().catch(console.error);
```

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

### Using Remix IDE

1. Open [remix.ethereum.org](https://remix.ethereum.org)
2. Paste `contracts/CampusVoting.sol`
3. Compile with Solidity `^0.8.20`
4. Deploy with candidate names & IPFS manifesto links as constructor args
5. Copy the deployed address to `.env.local`

---

## 🏗️ Project Structure

```
src/
├── config/
│   └── contract.ts        # ABI, contract address, env config
├── hooks/
│   ├── useWeb3.ts          # MetaMask connection, account, network
│   ├── useContract.ts      # ethers.js Contract instance
│   ├── useVoting.ts        # Election data, vote mutation, admin ops
│   └── useCountdown.ts     # Timer for election end time
├── types/
│   └── index.ts            # TypeScript types & enums
├── components/
│   ├── wallet/
│   │   └── WalletConnect.tsx
│   ├── candidates/
│   │   └── CandidateCard.tsx
│   ├── voting/
│   │   ├── VoteConfirmModal.tsx
│   │   ├── TransactionBanner.tsx
│   │   └── VoterStatusBadge.tsx
│   ├── results/
│   │   └── ResultsDashboard.tsx
│   ├── admin/
│   │   └── AdminPanel.tsx
│   └── shared/
│       ├── ElectionStatusBanner.tsx
│       └── ErrorMessage.tsx
├── App.tsx                 # Main layout & orchestration
├── main.tsx                # React + QueryClient bootstrap
└── index.css               # Tailwind base + custom styles
```

---

## 🔐 Security Considerations

- **Whitelist enforced on-chain** — Not just UI checks, the contract rejects non-whitelisted voters
- **One vote per address** — Enforced at the EVM level, not bypassable
- **Owner-only admin functions** — `startElection`, `endElection`, `addVoters` revert for non-owners
- **Election time boundary** — Votes are rejected after `electionEndTime`
- **No private keys in frontend** — All signing goes through MetaMask

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Blockchain | ethers.js v6 |
| Data fetching | TanStack Query (React Query v5) |
| Charts | Recharts |
| Styling | Tailwind CSS |
| Notifications | react-hot-toast |
| Icons | lucide-react |
| Build | Vite |

---

## 📡 Live Updates

The app polls the contract every `VITE_POLL_INTERVAL` ms (default 10s) using React Query's `refetchInterval`. For production, consider switching to WebSocket event listeners:

```typescript
contract.on('Voted', (voter, candidateId) => {
  queryClient.invalidateQueries({ queryKey: ['election'] });
});
```

---

## 🌐 IPFS Manifesto Links

Upload candidate manifestos to IPFS (e.g., via [web3.storage](https://web3.storage) or [Pinata](https://pinata.cloud)):

```
ipfs://QmYourCID → displayed as https://ipfs.io/ipfs/QmYourCID
```

---

## License

MIT
