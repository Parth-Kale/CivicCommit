'use client';
import React, { useState, useEffect } from 'react';
import { Shield, Lock, Users, ChevronLeft, ChevronRight, CheckCircle, Circle } from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Link from 'next/link';

const AboutUsPage = () => {
  const [currentMilestoneIndex, setCurrentMilestoneIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    // This code only runs on the client side
    const checkIsMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    // Set initial value
    checkIsMobile();

    // Add event listener for window resize
    window.addEventListener('resize', checkIsMobile);

    // Cleanup
    return () => {
      window.removeEventListener('resize', checkIsMobile);
    };
  }, []);

  const corePrinciples = [
    {
      title: "Radical Transparency",
      description: "Every promise, every vote, every action is recorded on the blockchain for everyone to see. No hidden agendas, no backroom deals. What politicians say today is transparent and auditable.",
      icon: <Shield className="w-12 h-12" />,
      color: "from-blue-500 to-cyan-500",
      bgColor: "bg-blue-50"
    },
    {
      title: "Immutable Integrity",
      description: "Once a statement is made, it cannot be edited or deleted. The blockchain ensures promises remain visible and auditable, giving citizens a clear record of leaders’ commitments",
      icon: <Lock className="w-12 h-12" />,
      color: "from-purple-500 to-pink-500",
      bgColor: "bg-purple-50"
    },
    {
      title: "Democratic Accountability",
      description: "Citizens deserve to track what their elected officials promised versus what they delivered. CivicCommit empowers every voter to hold leaders accountable through verified, timestamped commitments.",
      icon: <Users className="w-12 h-12" />,
      color: "from-red-500 to-orange-500",
      bgColor: "bg-red-50"
    }
  ];

  const milestones = [
    {
      date: "July 2025",
      title: "Research",
      description: "Initial concept and research phase. Built core database infrastructure on Arkiv.",
      status: "completed"
    },
    {
      date: "August 2025",
      title: "Proof of Concept",
      description: "Built the first CLI application for submitting statements to the blockchain.",
      status: "completed"
    },
    {
      date: "September 2025",
      title: "Verification System",
      description: "Successfully implemented the verification system.",
      status: "completed"
    },
    {
      date: "October 2025",
      title: "Testing and bug fixes",
      description: "Getting ready for deployment",
      status: "completed"
    },
    {
      date: "November 2025",
      title: "LAUNCH",
      description: "Civic Commit is released to the general public!",
      status: "in-progress"
    },
    {
      date: "December 2025 - February 2026",
      title: "Post-Launch Stabilization & Architecture",
      description: "Infrastructure optimization and security upgrade.",
      status: "upcoming"
    },    {
      date: "March 2026 - May 2026",
      title: "User Experience & Mobile Expansion",
      description: "Mobile app and notification rollout.",
      status: "upcoming"
    },
    {
      date: "June 2026 - July 2026",
      title: "Token Ecosystem & Public Expansion",
      description: "Community verification and reputation launch.",
      status: "upcoming"
    },
    {
      date: "August 2026 - November 2026",
      title: "Trust Token Ecosystem",
      description: "Trust token and NFT badge release.",
      status: "upcoming"
    },
  ];

  const getVisibleMilestones = () => {
    const itemsToShow = isMobile ? 1 : 4;
    return milestones.slice(currentMilestoneIndex, currentMilestoneIndex + itemsToShow);
  };

  const canGoNext = () => {
    const itemsToShow = isMobile ? 1 : 4;
    return currentMilestoneIndex + itemsToShow < milestones.length;
  };

  const canGoPrev = () => currentMilestoneIndex > 0;

  const goNext = () => {
    if (canGoNext()) {
      setCurrentMilestoneIndex(prev => prev + 1);
    }
  };

  const goPrev = () => {
    if (canGoPrev()) {
      setCurrentMilestoneIndex(prev => prev - 1);
    }
  };

  const getMilestoneIcon = (status: string) => {
    if (status === 'completed') {
      return <CheckCircle className="w-12 h-12 text-green-500" />;
    }
    return <Circle className="w-12 h-12 text-gray-300" />;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50 flex flex-col">
      <Navigation />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-red-50 via-white to-orange-50 py-20">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 bg-red-300 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-orange-300 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-lg mb-6">
            <Shield className="w-5 h-5 text-red-600" />
            <span className="text-sm font-semibold text-gray-700">Building Trust Through Technology</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-black">About </span>
            <span className="bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">CivicCommit</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-700 max-w-3xl mx-auto">
            A project pioneering blockchain-based political accountability to strengthen democracy
          </p>
        </div>
      </section>

      {/* Mission Statement */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-black mb-8">Our Mission</h2>
          <p className="text-xl text-gray-700 leading-relaxed mb-6">
          We believe democracy works best when citizens can hold their leaders accountable. CivicCommit creates a transparent, verifiable record of political commitments, helping prevent promises from being overlooked or forgotten.
          </p>
        </div>
      </section>

      {/* Core Principles */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">Our Core Principles</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Three foundational values guide everything we build
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {corePrinciples.map((principle, index) => (
              <div 
                key={index}
                className="bg-white rounded-2xl p-8 shadow-xl border border-gray-100 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2"
              >
                <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${principle.color} flex items-center justify-center text-white mb-6 shadow-lg`}>
                  {principle.icon}
                </div>
                <h3 className="text-2xl font-bold text-black mb-4">{principle.title}</h3>
                <p className="text-gray-700 leading-relaxed">{principle.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Vision Section */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">Our Vision</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-12">
            Building a future where political accountability is automatic, transparent, and clear - so citizens can hold leaders responsible every step of the way.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-2 h-2 bg-red-600 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <h4 className="text-lg font-semibold text-black mb-2">Global Adoption</h4>
                  <p className="text-gray-600">
                    Expand CivicCommit to democracies worldwide, creating a universal standard for political transparency.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-2 h-2 bg-red-600 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <h4 className="text-lg font-semibold text-black mb-2">Automated Tracking</h4>
                  <p className="text-gray-600">
                    Develop web3-powered tools to automatically track promise fulfillment and notify citizens of progress.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-2 h-2 bg-red-600 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <h4 className="text-lg font-semibold text-black mb-2">Community Governance</h4>
                  <p className="text-gray-600">
                    Transition to decentralized governance where the community helps maintain and improve the platform.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-2 h-2 bg-red-600 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <h4 className="text-lg font-semibold text-black mb-2">Integration with Democracy</h4>
                  <p className="text-gray-600">
                    Partner with election commissions and government bodies to make accountability an official part of democratic processes.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl p-8 border border-red-200">
              <h3 className="text-2xl font-bold text-black mb-4">Why This Matters</h3>
              <p className="text-gray-700 leading-relaxed mb-4">
                Trust in democratic institutions is declining globally. Politicians make promises during campaigns that are 
                forgotten or denied once elected. Traditional fact-checking can&apos;t keep up.
              </p>
              <p className="text-gray-700 leading-relaxed mb-4">
                Blockchain technology offers a solution: an immutable, transparent record that no one can manipulate. 
                When politicians know their words are permanent, they think twice before making empty promises.
              </p>
              <p className="text-gray-700 leading-relaxed font-semibold">
                CivicCommit isn&apos;t just a platform, it&apos;s a movement toward a more honest, accountable democracy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Project Journey / Roadmap */}
      <section className="py-20 bg-gradient-to-b from-gray-900 to-black relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-full h-full" style={{
            backgroundImage: `linear-gradient(to right, white 1px, transparent 1px),
                              linear-gradient(to bottom, white 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }}></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 relative z-10">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 bg-red-600/20 border border-red-500/30 px-4 py-2 rounded-full mb-6">
              <span className="text-sm font-semibold text-red-300">Project Timeline</span>
            </div>
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">Our Journey</h2>
            <p className="text-xl text-gray-300 max-w-2xl mx-auto">
              From concept to reality-tracking our progress toward building the future of political accountability
            </p>
          </div>

          {/* Milestone Carousel */}
          <div className="relative">
            {/* Navigation Arrows */}
            <button
              onClick={goPrev}
              disabled={!canGoPrev()}
              className={`absolute left-0 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center transition-all duration-300 ${
                canGoPrev() ? 'hover:bg-white/20 cursor-pointer' : 'opacity-30 cursor-not-allowed'
              }`}
            >
              <ChevronLeft className="w-6 h-6 text-white" />
            </button>

            <button
              onClick={goNext}
              disabled={!canGoNext()}
              className={`absolute right-0 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-white/10 backdrop-blur-sm border-2 border-white/20 flex items-center justify-center transition-all duration-300 ${
                canGoNext() ? 'hover:bg-white/20 cursor-pointer' : 'opacity-30 cursor-not-allowed'
              }`}
            >
              <ChevronRight className="w-6 h-6 text-white" />
            </button>

            {/* Milestones */}
            <div className="mx-16">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {getVisibleMilestones().map((milestone, index) => (
                  <div key={index} className="flex flex-col items-center">
                    {/* Date */}
                    <div className="text-center mb-4">
                      <p className="text-sm font-semibold text-red-400 mb-1">{milestone.date}</p>
                    </div>

                    {/* Icon */}
                    <div className="mb-4">
                      {getMilestoneIcon(milestone.status)}
                    </div>

                    {/* Content Card */}
                    <div className={`bg-white/5 backdrop-blur-sm rounded-xl p-6 border-2 h-full ${
                      milestone.status === 'completed' ? 'border-green-500/30' :
                      milestone.status === 'in-progress' ? 'border-yellow-500/30' :
                      'border-white/10'
                    }`}>
                      <h3 className="text-lg font-bold text-white mb-2 text-center">{milestone.title}</h3>
                      <p className="text-sm text-gray-300 text-center leading-relaxed">{milestone.description}</p>
                      
                      {/* Status Badge */}
                      <div className="mt-4 flex justify-center">
                        <span className={`text-xs px-3 py-1 rounded-full ${
                          milestone.status === 'completed' ? 'bg-green-500/20 text-green-300 border border-green-500/30' :
                          milestone.status === 'in-progress' ? 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30' :
                          'bg-gray-500/20 text-gray-300 border border-gray-500/30'
                        }`}>
                          {milestone.status === 'completed' ? '✓ Completed' :
                           milestone.status === 'in-progress' ? '⟳ In Progress' :
                           '○ Upcoming'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Progress Indicator */}
          <div className="mt-12 flex justify-center gap-2">
            {milestones.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index >= currentMilestoneIndex && index < currentMilestoneIndex + (isMobile ? 1 : 4)
                    ? 'w-8 bg-red-500'
                    : 'w-2 bg-white/20'
                }`}
              ></div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-black mb-8">The Team</h2>
          <p className="text-xl text-gray-700 leading-relaxed mb-8">
            CivicCommit is a student research project developed in Poland. We&apos;re passionate about using technology 
            to strengthen democracy and create tools that empower citizens.
          </p>
          <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-2xl p-8 border border-red-200">
            <p className="text-lg text-gray-700 leading-relaxed mb-4">
              <strong>Student Project Disclaimer:</strong> CivicCommit is operated as an educational research initiative 
              without a registered legal entity. We&apos;re learning, experimenting, and building in public.
            </p>
            <p className="text-gray-600">
              Want to contribute or collaborate? Reach out to us at{' '}
              <a href="mailto:civiccommit@gmail.com" className="text-red-600 hover:text-red-700 underline font-semibold">
                civiccommit@gmail.com
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-red-600 to-orange-600 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 right-20 w-64 h-64 bg-white rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 left-20 w-96 h-96 bg-white rounded-full blur-3xl"></div>
        </div>
        
        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Join the Movement</h2>
          <p className="text-xl text-white/90 mb-8">
            Be part of building a more transparent, accountable democracy
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login">
              <button className="bg-white text-red-600 px-8 py-4 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300">
                Get Verified
              </button>
            </Link>
            <Link href="/public-directory">
              <button className="bg-white/20 text-white px-8 py-4 rounded-xl font-bold text-lg backdrop-blur-sm border-2 border-white/30 hover:bg-white/30 transition-all duration-300">
                View Statements
              </button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutUsPage;