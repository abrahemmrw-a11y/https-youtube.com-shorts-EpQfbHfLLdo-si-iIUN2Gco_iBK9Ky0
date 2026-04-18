import { defaultWagmiConfig } from '@web3modal/wagmi/react/config';
import { cookieStorage, createStorage } from 'wagmi';
import { mainnet, sepolia } from 'wagmi/chains';

export const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || 'd69e8b7c4d3b1a2f9e8d7c6b5a4f3e2d1'; // REQUIRED from WalletConnect Cloud

const metadata = {
  name: 'Para AI Dashboard',
  description: 'Para EVM & AI Dashboard',
  url: typeof window !== 'undefined' ? window.location.origin : '',                
  icons: ['https://avatars.githubusercontent.com/u/37784886']
};

export const getConfig = () => defaultWagmiConfig({
  chains: [mainnet, sepolia],
  projectId,
  metadata,
  storage: createStorage({
    storage: cookieStorage
  }),
});
