import type { Metadata } from "next";
import SubmitPage from "@/components/SubmitPage";

export const metadata: Metadata = {
  title: "Submit Statement — CivicCommit",
  description:
    "Publish a tamper-evident civic commitment on Arkiv Rabdi with optional IPFS evidence and amendment links.",
};

export default function SubmitRoute() {
  return <SubmitPage />;
}
