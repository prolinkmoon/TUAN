"use client";

import { createConfig, http } from "wagmi";
import { mainnet, sepolia } from "wagmi/chains";
import { injected, metaMask, coinbaseWallet } from "wagmi/connectors";
import { genLayerTestnet } from "@/lib/contracts/config";

export const wagmiConfig = createConfig({
  chains: [genLayerTestnet, sepolia, mainnet],
  connectors: [
    injected(),
    metaMask(),
    coinbaseWallet({ appName: "TUAN — Token Unlock Analysis Network" }),
  ],
  transports: {
    [genLayerTestnet.id]: http(genLayerTestnet.rpcUrls.default.http[0]),
    [sepolia.id]: http(),
    [mainnet.id]: http(),
  },
});
