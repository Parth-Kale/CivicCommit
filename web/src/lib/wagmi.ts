'use client';

import { createConfig, http } from 'wagmi';
import { holesky } from 'wagmi/chains';
import { metaMask } from 'wagmi/connectors';
import { defineChain } from 'viem'



//Technically it's Hoodi but kaolin still works
export const kaolin = defineChain({
  id: 60138453025,
  name: 'Golem Base L3 Testnet Hoodi',
  network: 'kaolin',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://kaolin.hoodi.arkiv.network/rpc'],
    },
    public: {
      http: ['https://kaolin.hoodi.arkiv.network/rpc'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Golem Base Explorer',
      url: 'https://explorer.kaolin.hoodi.arkiv.network/',
    },
  },
  testnet: true,
})

export const config = createConfig({
  chains: [kaolin], // Only Kaolin
  connectors: [metaMask()],
  transports: {
    [kaolin.id]: http('https://kaolin.hoodi.arkiv.network/rpc'),
  },
})