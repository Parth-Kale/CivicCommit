"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";

interface LatestStatement {
  id: string;
  author: string;
  preview: string;
  timestamp: string;
}

const Navigation: React.FC = () => {
  const [latest, setLatest] = useState<LatestStatement | null>(null);

  useEffect(() => {
    setLatest({
      id: "1",
      author: "Matt Weil",
      preview: "Statement by Matt Weil",
      timestamp: new Date().toISOString(),
    });
  }, []);

  return (
    <nav className="w-full bg-gradient-to-b from-black/95 to-gray-900/95 backdrop-blur-sm border-b border-gray-700/50 sticky top-0 z-50 shadow-elegant fade-in">
      <div className="max-w-7xl mx-auto flex justify-between items-center h-20 px-6">
        {/* Logo */}
        <Link
          href="/"
          className="gradient-text text-2xl font-extrabold hover:opacity-80 transition-all duration-300 hover:scale-105"
        >
          CivicCommit
        </Link>

        {/* Latest */}
        <div className="hidden md:flex items-center gap-3 max-w-md bg-gray-800/80 px-4 py-2 rounded-full border border-gray-700/50">
          <span className="w-2 h-2 bg-red-600 rounded-full pulse-soft" />
          <p className="text-sm text-gray-300 truncate">
            {latest ? `Latest: "${latest.preview}"` : "Loading latest..."}
          </p>
        </div>

        {/* Links */}
        <div className="flex items-center gap-6">
          <Link
            href="/directory"
            className="text-gray-300 font-medium hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105"
          >
            Public Directory
          </Link>
          <Link
            href="/about"
            className="text-gray-300 font-medium hover:text-white hover:gradient-text transition-all duration-300 hover:scale-105"
          >
            About Us
          </Link>
          <Link href="/login">
            <Button 
              size="sm" 
              variant="secondary"
              className="shadow-button-1 hover:shadow-hover bg-white text-black border-glow"
            >
              Log In
            </Button>
          </Link>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;