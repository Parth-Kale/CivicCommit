import type { Metadata } from "next";
import HowVerificationWorks from "@/components/VerificationProcessPage";

export const metadata: Metadata = {
  title: "How Verification Works — CivicCommit",
  description:
    "Understand CivicCommit's Root Verifier trust model, public proofs, self-verification block, and promise tracking.",
};

export default function HowVerificationWorksRoute() {
  return <HowVerificationWorks />;
}
