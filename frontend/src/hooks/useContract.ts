// src/hooks/useContract.ts
import { useMemo } from 'react';
import { Contract, JsonRpcSigner, BrowserProvider } from 'ethers';
import { CONTRACT_ADDRESS, VOTING_ABI } from '../config/contract';

export function useContract(signerOrProvider: JsonRpcSigner | BrowserProvider | null) {
  return useMemo(() => {
    if (!signerOrProvider || !CONTRACT_ADDRESS || CONTRACT_ADDRESS === '0x0000000000000000000000000000000000000000') {
      return null;
    }
    try {
      return new Contract(CONTRACT_ADDRESS, VOTING_ABI, signerOrProvider);
    } catch {
      return null;
    }
  }, [signerOrProvider]);
}
