import type { Metadata } from "next";
import Web3Provider from '@/components/Web3Provider';
import "./globals.css";


export const metadata: Metadata = {
  title: 'CivicCommit',
  description: 'Decentralized political commitments registry',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Web3Provider>
          {children}
        </Web3Provider>
      </body>
    </html>
  );
}





