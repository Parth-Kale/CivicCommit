import type { Metadata } from "next";
import PublicProfilePage from "@/components/PublicProfilePage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ address: string }>;
}): Promise<Metadata> {
  const { address } = await params;
  const short =
    address.length > 14
      ? `${address.slice(0, 6)}…${address.slice(-4)}`
      : address;
  return {
    title: `Dossier ${short} — CivicCommit`,
    description: `Public accountability dossier for wallet ${address} on CivicCommit.`,
  };
}

export default async function PublicProfileRoute({
  params,
}: {
  params: Promise<{ address: string }>;
}) {
  const { address } = await params;
  return <PublicProfilePage address={address} />;
}
