import type { Metadata } from "next";
import DirectoryPage from "@/components/public-directory";

export const metadata: Metadata = {
  title: "Public Directory — CivicCommit",
  description:
    "Search, filter, and audit on-chain political commitments, verification provenance, and promise outcomes.",
};

export default function PublicDirectoryRoute() {
  return <DirectoryPage />;
}
