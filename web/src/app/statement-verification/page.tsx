import type { Metadata } from "next";
import { ProtectedRoute } from "@/hooks/ProtectedRoute";
import StatementVerificationPage from "@/components/statementVerificationPage";

export const metadata: Metadata = {
  title: "Statement Verification Queue — CivicCommit",
  description:
    "Review submitted commitments, validate authenticity, and record evidence-backed promise outcome updates.",
};

export default function StatementVerificationRoute() {
  return (
    <ProtectedRoute requiredLevel="verifier">
      <StatementVerificationPage />
    </ProtectedRoute>
  );
}
