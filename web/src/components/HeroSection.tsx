import React from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";

const HeroSection: React.FC = () => {
  return (
    <section className="w-full min-h-screen bg-[#F6F6F6] flex flex-col justify-center items-center px-4">
      <div className="w-full max-w-5xl flex flex-col justify-start items-center gap-12">
        {/* Heading */}
        <div className="text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-black leading-tight">
            Welcome to{" "}
            <span className="text-red-600 font-extrabold">CivicCommit</span>
          </h1>
          <p className="mt-6 text-lg md:text-xl text-black/70 max-w-2xl mx-auto leading-relaxed">
            A Decentralized Registry for Political Commitments built on Golem DB.
            <br />
            Transparent | Verifiable | Open Source
          </p>
        </div>

        {/* CTA Buttons */}
        <div className="flex gap-6 flex-wrap justify-center">
          <Link href="/get-started">
            <Button size="lg" variant="primary">
              Get Started
            </Button>
          </Link>
          <Link href="/directory">
            <Button size="lg" variant="secondary">
              View Directory
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
