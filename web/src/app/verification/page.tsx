import type { Metadata } from "next";
import { ProtectedRoute } from "@/hooks/ProtectedRoute";
import VerifierDashboard from "@/components/verificationPage";

export const metadata: Metadata = {
  title: "Role Verifications — CivicCommit",
  description:
    "Root Verifier dashboard to review, approve, reject, and batch-process public role verification requests.",
};

export default function VerificationRoute() {
  return (
    <ProtectedRoute requiredLevel="root">
      <VerifierDashboard />
    </ProtectedRoute>
  );
}
