import React from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";

const CTASection: React.FC = () => {
  return (
    <section className="w-full min-h-screen bg-gradient-to-br from-black via-gray-900 to-black text-white flex flex-col items-center justify-center text-center fade-in relative overflow-hidden px-4">
      {/* Background elements for depth */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        {/* Subtle gradient circles */}
        <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-gradient-to-r from-red-600/10 to-red-800/10 animate-pulse-soft"></div>
        <div className="absolute bottom-1/3 right-1/3 w-64 h-64 rounded-full bg-gradient-to-l from-red-700/5 to-red-900/5 animate-pulse-soft" style={{ animationDelay: "1.5s" }}></div>
        
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.03]"
             style={{
               backgroundImage: `linear-gradient(to right, white 1px, transparent 1px),
                                 linear-gradient(to bottom, white 1px, transparent 1px)`,
               backgroundSize: '50px 50px'
             }}>
        </div>
        
        {/* Floating particles */}
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 bg-red-400 rounded-full opacity-20"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animation: `float 15s infinite ease-in-out`,
              animationDelay: `${Math.random() * 3}s`,
            }}
          ></div>
        ))}
      </div>

      <div className="relative z-10 max-w-4xl mx-auto">
        <h2 className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-8 slide-up">
          Be part of a transparent{" "}
          <span className="gradient-text">Democracy today</span>.
          <br />
          Submit your Statement.
        </h2>

        <p className="text-xl md:text-2xl text-gray-300 mb-12 slide-up" style={{ animationDelay: "0.2s" }}>
          Join thousands of citizens building a more accountable political system through transparent commitments.
        </p>

        <div className="slide-up flex gap-10 flex-wrap justify-center" style={{ animationDelay: "0.4s" }}>
          <Link href="/submit">
            <Button size="lg" variant="secondary" className="border-glow shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300">
              Submit Statement →
            </Button>
          </Link>
          <Link href="/login" className="shadow-hover">
            <Button size="lg" variant="secondary" className="border-glow shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300">
              Verify Statements →
            </Button>
          </Link>
        </div>

        <p className="text-xl md:text-2xl text-gray-300 mb-12 slide-up text-center max-w-3xl mx-auto p-10" style={{ animationDelay: "0.2s" }}>
          There are two ways to get involved with our community: submit a statement and/or verify a statement. All starts with connecting your wallet.
        </p>
      </div>
    </section>
  );
};

export default CTASection;