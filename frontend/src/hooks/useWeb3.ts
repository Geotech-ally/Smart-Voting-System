// src/hooks/useWeb3.ts
import { useState, useEffect, useCallback } from 'react';
import { BrowserProvider } from 'ethers';
import { TARGET_CHAIN_ID, NETWORK_NAME } from '../config/contract';
import { Web3State } from '../types';

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener: (event: string, handler: (...args: unknown[]) => void) => void;
      isMetaMask?: boolean;
    };
  }
}

const initialState: Web3State = {
  provider: null,
  signer: null,
  account: null,
  chainId: null,
  isConnecting: false,
  error: null,
};

export function useWeb3() {
  const [state, setState] = useState<Web3State>(initialState);

  const updateState = (partial: Partial<Web3State>) =>
    setState(prev => ({ ...prev, ...partial }));

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      updateState({ error: 'MetaMask not detected. Please install MetaMask.' });
      return;
    }

    updateState({ isConnecting: true, error: null });

    try {
      const provider = new BrowserProvider(window.ethereum);
      await provider.send('eth_requestAccounts', []);
      const signer = await provider.getSigner();
      const account = await signer.getAddress();
      const network = await provider.getNetwork();
      const chainId = Number(network.chainId);

      setState({ provider, signer, account, chainId, isConnecting: false, error: null });

      if (chainId !== TARGET_CHAIN_ID) {
        await switchNetwork();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Connection failed';
      updateState({ isConnecting: false, error: msg });
    }
  }, []);

  const switchNetwork = useCallback(async () => {
    if (!window.ethereum) return;
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${TARGET_CHAIN_ID.toString(16)}` }],
      });
    } catch (err: unknown) {
      const error = err as { code?: number };
      if (error.code === 4902) {
        updateState({ error: `Please add ${NETWORK_NAME} to MetaMask manually.` });
      }
    }
  }, []);

  const disconnect = useCallback(() => {
    setState(initialState);
  }, []);

  // Auto-detect existing connection
  useEffect(() => {
    if (!window.ethereum) return;

    const tryReconnect = async () => {
      try {
        const provider = new BrowserProvider(window.ethereum!);
        const accounts = await provider.send('eth_accounts', []);
        if (accounts.length > 0) {
          const signer = await provider.getSigner();
          const account = await signer.getAddress();
          const network = await provider.getNetwork();
          setState({
            provider,
            signer,
            account,
            chainId: Number(network.chainId),
            isConnecting: false,
            error: null,
          });
        }
      } catch {
        // Silently fail on auto-reconnect
      }
    };

    tryReconnect();

    const handleAccountsChanged = (accounts: unknown) => {
      const accs = accounts as string[];
      if (accs.length === 0) {
        setState(initialState);
      } else {
        updateState({ account: accs[0] });
      }
    };

    const handleChainChanged = (chainId: unknown) => {
      updateState({ chainId: parseInt(chainId as string, 16) });
      window.location.reload();
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      window.ethereum?.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener('chainChanged', handleChainChanged);
    };
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    switchNetwork,
    isWrongNetwork: state.chainId !== null && state.chainId !== TARGET_CHAIN_ID,
    isConnected: !!state.account,
  };
}
