'use client';

import { createConfig, http } from 'wagmi';
import { holesky } from 'wagmi/chains';
import { metaMask } from 'wagmi/connectors';

export const config = createConfig({
  chains: [holesky],
  connectors: [metaMask()],
  transports: {
    [holesky.id]: http('https://kaolin.holesky.golem-base.io/rpc'),
  },
});