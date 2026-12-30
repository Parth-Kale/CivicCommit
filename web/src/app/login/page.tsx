import type { Metadata } from "next";
import LoginPage from "@/components/LoginPage";

export const metadata: Metadata = {
  title: "Connect & Verify Role — CivicCommit",
  description:
    "Connect your wallet on Arkiv Rabdi and submit a public role verification request.",
};

export default function LoginRoute() {
  return <LoginPage />;
}
