import type { Metadata } from "next";
import AboutUsPage from "@/components/AboutUs";

export const metadata: Metadata = {
  title: "About — CivicCommit",
  description:
    "Mission, architecture principles, and development milestones behind CivicCommit.",
};

export default function AboutUsRoute() {
  return <AboutUsPage />;
}
