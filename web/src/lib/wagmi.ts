'use client';

import { createConfig, http } from 'wagmi';
import { holesky } from 'wagmi/chains';
import { metaMask } from 'wagmi/connectors';
import { defineChain } from 'viem'

export const kaolin = defineChain({
  id: 60138453025,
  name: 'Golem Base L3 Testnet Kaolin',
  network: 'kaolin',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://kaolin.holesky.golem-base.io/rpc'],
    },
    public: {
      http: ['https://kaolin.holesky.golem-base.io/rpc'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Golem Base Explorer',
      url: 'https://explorer.golem-base.io',
    },
  },
  testnet: true,
})

export const config = createConfig({
  chains: [kaolin], // Only Kaolin
  connectors: [metaMask()],
  transports: {
    [kaolin.id]: http('https://kaolin.holesky.golem-base.io/rpc'),
  },
})