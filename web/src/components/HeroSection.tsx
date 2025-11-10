'use client'

import React from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";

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
        {[...Array(15)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-red-400 rounded-full opacity-30"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animation: `float 20s infinite ease-in-out`,
              animationDelay: `${Math.random() * 5}s`,
            }}
          ></div>
        ))}
      </div>

      <div className="w-full max-w-5xl flex flex-col justify-start items-center gap-12 fade-in relative z-10">
        {/* Heading */}
        <div className="text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-black leading-tight shadow-1 slide-up">
            Track Political Promises with{" "}
            <span className="gradient-text font-extrabold font-size:100px">CivicCommit</span>
          </h1>
          <p className="mt-6 text-lg md:text-xl text-black/70 max-w-2xl mx-auto leading-relaxed slide-up" style={{ animationDelay: "0.2s" }}>
            A transparent, community-verified registry where political commitments are recorded, 
            tracked, and held accountable. See what politicians promise versus what they deliver.
          </p>
          <div className="mt-8 p-4 bg-white/50 rounded-lg backdrop-blur-sm slide-up" style={{ animationDelay: "0.3s" }}>
            <p className="text-sm md:text-base text-black/80 italic">
              &quot;“Under my leadership, we will seal it up and expand that wall until we have total control.&quot; - Donald Trump. See how promises like this are tracked and verified
            </p>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="flex gap-6 flex-wrap justify-center slide-up" style={{ animationDelay: "0.4s" }}>
          <Link href="#HowItWorksSection" className="shadow-hover" scroll={true}>
            <Button size="lg" variant="primary" className="shadow-button-1">
              How It Works
            </Button>
          </Link>
          <Link href="#PublicDirectorySection" className="shadow-hover">
            <Button size="lg" variant="secondary" className="border-glow">
              Explore Promises
            </Button>
          </Link>
          <Link href="/submit-statement" className="shadow-hover">
            <Button size="lg" variant="outline" className="border-glow">
              Connect Wallet
            </Button>
          </Link>
        </div>

        {/* Stats Preview */}
        <div className="flex gap-8 mt-8 slide-up" style={{ animationDelay: "0.6s" }}>
          <div className="text-center">
          <div className="text-xl font-bold text-black">Accountability Evolved</div>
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

      <style jsx>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0) translateX(0);
          }
          25% {
            transform: translateY(-20px) translateX(10px);
          }
          50% {
            transform: translateY(-10px) translateX(20px);
          }
          75% {
            transform: translateY(10px) translateX(10px);
          }
        }
        
        @keyframes pulse-soft {
          0%, 100% {
            transform: scale(1);
            opacity: 0.2;
          }
          50% {
            transform: scale(1.05);
            opacity: 0.25;
          }
        }
        
        .animate-pulse-soft {
          animation: pulse-soft 8s infinite ease-in-out;
        }
      `}</style>
    </section>
  );
};

export default HeroSection;