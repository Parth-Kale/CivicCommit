import type { Metadata } from "next";
import Navigation from "@/components/Navigation";
import HeroSection from "@/components/HeroSection";
import PublicDirectorySection from "@/components/PublicDirectorySection";
import HowItWorksSection from "@/components/HowItWorksSection";
import PoweredByArkiv from "@/components/Arkiv";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "CivicCommit — Verifiable Political Accountability on Arkiv",
  description:
    "Publicly record, cryptographically verify, and track political commitments on the Arkiv Rabdi blockchain.",
};

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />
      <main className="flex-1">
        <HeroSection />
        <PublicDirectorySection />
        <HowItWorksSection />
        <PoweredByArkiv />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
