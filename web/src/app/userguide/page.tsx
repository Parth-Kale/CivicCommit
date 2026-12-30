import type { Metadata } from "next";
import UserGuide from "@/components/Userguide";

export const metadata: Metadata = {
  title: "User Guide — CivicCommit",
  description:
    "Step-by-step instructions for setting up Arkiv Rabdi, getting tGLM, verifying your role, and publishing statements.",
};

export default function UserGuideRoute() {
  return <UserGuide />;
}
