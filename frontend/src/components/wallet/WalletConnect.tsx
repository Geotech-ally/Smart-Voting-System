// src/components/wallet/WalletConnect.tsx
import { useState } from 'react';
import { Wallet, LogOut, AlertTriangle, Copy, Check } from 'lucide-react';
import { NETWORK_NAME } from '../../config/contract';

interface Props {
  account: string | null;
  chainId: number | null;
  isConnecting: boolean;
  isWrongNetwork: boolean;
  error: string | null;
  onConnect: () => void;
  onDisconnect: () => void;
  onSwitchNetwork: () => void;
}

export function WalletConnect({
  account,
  chainId,
  isConnecting,
  isWrongNetwork,
  error,
  onConnect,
  onDisconnect,
  onSwitchNetwork,
}: Props) {
  const [copied, setCopied] = useState(false);

  const truncate = (addr: string) =>
    `${addr.slice(0, 6)}…${addr.slice(-4)}`;

  const copyAddress = async () => {
    if (!account) return;
    await navigator.clipboard.writeText(account);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!account) {
    return (
      <div className="flex flex-col items-end gap-2">
        <button
          onClick={onConnect}
          disabled={isConnecting}
          className="flex items-center gap-2 bg-volt text-ink font-display font-700 text-sm px-4 py-2 rounded-lg hover:bg-volt-dim transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Wallet size={16} />
          {isConnecting ? 'Connecting…' : 'Connect Wallet'}
        </button>
        {error && (
          <p className="text-status-ended text-xs font-body max-w-xs text-right">{error}</p>
        )}
      </div>
    );
  }

  if (isWrongNetwork) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-status-pending/10 border border-status-pending/30 rounded-lg px-3 py-2">
          <AlertTriangle size={14} className="text-status-pending" />
          <span className="text-status-pending font-body text-sm">
            Wrong Network
          </span>
        </div>
        <button
          onClick={onSwitchNetwork}
          className="bg-status-pending text-ink font-display font-600 text-sm px-3 py-2 rounded-lg hover:opacity-90 transition-opacity"
        >
          Switch to {NETWORK_NAME}
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 bg-slate-ui border border-slate-border rounded-lg px-3 py-2">
        <span className="w-2 h-2 rounded-full bg-status-active animate-pulse-volt" />
        <button
          onClick={copyAddress}
          className="flex items-center gap-1.5 text-slate-light font-mono text-sm hover:text-volt transition-colors"
        >
          {truncate(account)}
          {copied ? <Check size={12} className="text-volt" /> : <Copy size={12} />}
        </button>
        <span className="text-slate-text text-xs font-body hidden sm:block">
          Chain {chainId}
        </span>
      </div>
      <button
        onClick={onDisconnect}
        className="p-2 text-slate-text hover:text-status-ended transition-colors rounded-lg hover:bg-status-ended/10"
        title="Disconnect"
      >
        <LogOut size={16} />
      </button>
    </div>
  );
}
