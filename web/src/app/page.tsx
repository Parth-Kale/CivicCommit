import type { Metadata } from "next";
import Navigation from "@/components/Navigation";
import HeroSection from "@/components/HeroSection";
import PublicDirectorySection from "@/components/PublicDirectorySection";
import HowItWorksSection from "@/components/HowItWorksSection";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "CivicCommit — The Public Record",
  description:
    "Public promises pinned on the record, independently verified, and tracked through delivery.",
};

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />
      <main className="flex-1">
        <HeroSection />
        <PublicDirectorySection />
        <HowItWorksSection />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
