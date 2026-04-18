import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { State, WagmiProvider } from 'wagmi';
import { getConfig, projectId } from '../lib/web3';
import { useEffect, useState } from 'react';

const queryClient = new QueryClient();

export function WalletProvider({ children, initialState }: { children: React.ReactNode, initialState?: State }) {
  const [config] = useState(() => getConfig());

  useEffect(() => {
    import('@web3modal/wagmi/react').then(({ createWeb3Modal }) => {
      createWeb3Modal({
        wagmiConfig: config,
        projectId,
        enableAnalytics: true,
        enableOnramp: true
      });
    });
  }, [config]);

  return (
    <WagmiProvider config={config} initialState={initialState}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
