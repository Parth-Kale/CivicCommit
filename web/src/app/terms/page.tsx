import type { Metadata } from "next";
import TermsPage from "@/components/terms";

export const metadata: Metadata = {
  title: "Terms of Use & Disclosures — CivicCommit",
  description:
    "Public-data disclosures, 182-day Arkiv TTL limits, GPL-3.0 licensing, and acceptable use terms for CivicCommit.",
};

export default function TermsRoute() {
  return <TermsPage />;
}
