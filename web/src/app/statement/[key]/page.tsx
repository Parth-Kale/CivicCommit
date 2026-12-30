import type { Metadata } from "next";
import StatementDetailPage from "@/components/StatementDetailPage";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ key: string }>;
}): Promise<Metadata> {
  const { key } = await params;
  const short = key.length > 14 ? `${key.slice(0, 10)}…${key.slice(-4)}` : key;
  return {
    title: `Commitment ${short} — CivicCommit`,
    description: `Inspect on-chain provenance, verification history, promise outcome timeline, and QR proof for Arkiv entity ${key}.`,
  };
}

export default async function StatementDetailRoute({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  const { key } = await params;
  return <StatementDetailPage entityKey={key} />;
}
