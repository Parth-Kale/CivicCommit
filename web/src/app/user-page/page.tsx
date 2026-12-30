import type { Metadata } from "next";
import { ProtectedRoute } from "@/hooks/ProtectedRoute";
import UsersPage from "@/components/userPage";

export const metadata: Metadata = {
  title: "Verified Users — CivicCommit",
  description:
    "Audit active, expiring, expired, and revoked role verifications on Arkiv Rabdi.",
};

export default function UsersRoute() {
  return (
    <ProtectedRoute requiredLevel="verifier">
      <UsersPage />
    </ProtectedRoute>
  );
}
