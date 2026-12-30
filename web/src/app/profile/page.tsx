import type { Metadata } from "next";
import ProfilePage from "@/components/ProfilePage";

export const metadata: Metadata = {
  title: "My Profile — CivicCommit",
  description:
    "Manage your verified role, pending verification requests, and published on-chain commitments.",
};

export default function ProfileRoute() {
  return <ProfilePage />;
}
