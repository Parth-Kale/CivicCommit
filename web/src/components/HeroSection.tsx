'use client'

import React from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import FloatingParticles from "@/components/ui/FloatingParticles";

const HeroSection: React.FC = () => {
  return (
    <section className="w-full min-h-screen bg-[#F6F6F6] flex flex-col justify-center items-center px-4 relative overflow-hidden">
      {/* Background Animation Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* Animated circles */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-red-100 opacity-20 animate-pulse-soft"></div>
        <div className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full bg-red-200 opacity-15 animate-pulse-soft" style={{ animationDelay: "1s" }}></div>
        <div className="absolute top-1/3 right-1/4 w-32 h-32 rounded-full bg-red-300 opacity-10 animate-pulse-soft" style={{ animationDelay: "2s" }}></div>
        
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.2]"
             style={{
               backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                                 linear-gradient(to bottom, gray 1px, transparent 1px)`,
               backgroundSize: '50px 50px'
             }}>
        </div>
        
        {/* Floating particles */}
        <FloatingParticles count={15} colorClass="bg-red-400" />
      </div>

      <div className="w-full max-w-5xl flex flex-col justify-start items-center gap-12 fade-in relative z-10">
        {/* Heading */}
        <div className="text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-black leading-tight shadow-1 slide-up">
            Hold politicians to their promises {" "}
            <span className="gradient-text font-extrabold">with CivicCommit</span>
          </h1>
          <p className="mt-6 text-lg md:text-xl text-black/70 max-w-3xl mx-auto leading-relaxed slide-up" style={{ animationDelay: "0.2s" }}>
            Browse, verify and monitor political commitments with community-powered evidence and permanent records. No noise - just the facts you need to make informed decisions.
          </p>
          {/* Quote adjusted for separation and emphasis */}
          <div className="mt-8 p-6 bg-white/50 rounded-lg backdrop-blur-sm shadow-md slide-up" style={{ animationDelay: "0.3s" }}>
            <p className="text-lg md:text-xl text-black font-semibold italic mb-3">
              &quot;Under my leadership, we will seal it up and expand that wall until we have total control.&quot; - Donald Trump
            </p>
            <p className="text-sm md:text-base text-black/80">
              See how promises like this are tracked and verified.
            </p>
          </div>
        </div>

        {/* CTA Buttons - Updated to new order and labels */}
        <div className="flex gap-6 flex-wrap justify-center slide-up" style={{ animationDelay: "0.4s" }}>
          <Link href="#PublicDirectorySection" className="shadow-hover">
            <Button size="lg" variant="primary" className="shadow-button-1">
              Explore Promises
            </Button>
          </Link>
          <Link href="#HowItWorksSection" className="shadow-hover" scroll={true}>
            <Button size="lg" variant="secondary" className="border-glow">
              How It Works
            </Button>
          </Link>
          <Link href="/login" className="shadow-hover">
            <Button size="lg" variant="outline" className="border-glow">
              Connect Wallet
            </Button>
          </Link>
        </div>
        
        {/* New text below CTAs */}
        <p className="mt-6 text-base text-black/70 max-w-lg mx-auto leading-relaxed text-center slide-up" style={{ animationDelay: "0.5s" }}>
          Anyone can browse the Public Directory. Connecting a wallet lets you verify your role, submit promises, and participate in verification – learn more about our <Link href="/how-verification-works" className="text-red-600 hover:underline font-semibold">process</Link>.
        </p>

        {/* Stats Preview */}
        <div className="flex gap-8 mt-8 slide-up" style={{ animationDelay: "0.6s" }}>
          <div className="text-center">
          <div className="text-2xl font-bold text-black">Accountability Evolved</div>
            <div className="text-sm text-black/70">Launching Soon</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-black">90%</div>
            <div className="text-sm text-black/70">Targeted Verification Accuracy</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-black">Join</div>
            <div className="text-sm text-black/70">the first 2000 members</div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;