'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Shield, FileCheck, Users, CheckCircle, XCircle, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Link from 'next/link';

const VerificationProcessPage = () => {
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  const flowchartSteps = [
    {
      step: 1,
      title: "Submit Your Request",
      description: "Choose your role (Citizen, Politician, Activist, Organization, etc.) and connect your wallet.",
      icon: "📝",
      details: ["Select appropriate role", "Connect MetaMask wallet", "Pay verification fee (one-time)", "Submit your request"],
      duration: "Instant"
    },
    {
      step: 2,
      title: "Identity Verification",
      description: "Our verified maintainers review your credentials to confirm your role and identity.",
      icon: "🔍",
      details: ["Staff reviews your submission", "May request additional documents", "Credibility assessment"],
      duration: "2-3 business days"
    },
    {
      step: 3,
      title: "Get Verified",
      description: "Once approved, you can start submitting political statements with your verified role badge.",
      icon: "✅",
      details: ["Receive verification status", "Access statement submission", "Display verified badge(coming soon)", "Join the community(coming soon)"],
      duration: "Instant upon approval"
    },
    {
      step: 4,
      title: "Statement Review",
      description: "Each statement you submit is reviewed for accuracy, source credibility, and compliance.",
      icon: "📊",
      details: ["Source credibility checked", "Statement accuracy verified", "Context validation", "Policy compliance review"],
      duration: "Per statement basis"
    }
  ];

  const verificationCriteria = {
    citizen: {
      title: "Citizen",
      requirements: ["Valid wallet connection", "Basic identity confirmation", "Commitment: 1+ days"],
      icon: "👤"
    },
    politician: {
      title: "Politician / Elected Official",
      requirements: ["Proof of elected position", "Official documentation", "Public records verification", "Commitment: 30+ days"],
      icon: "🏛️"
    },
    activist: {
      title: "Community Activist",
      requirements: ["Evidence of activism work", "Community involvement proof", "References or portfolio", "Commitment: 7+ days"],
      icon: "✊"
    },
    organization: {
      title: "Non-Profit Organization",
      requirements: ["Official registration documents", "Tax-exempt status (if applicable)", "Organization verification", "Commitment: 90+ days"],
      icon: "🏢"
    },
    anonymous: {
      title: "Anonymous Person",
      requirements: ["Wallet connection only", "No identity disclosure", "Limited verification", "Commitment: 14+ days"],
      icon: "🎭"
    }
  };

  const transparencyStrategies = [
    {
      title: "Public Verification Log",
      description: "All verification decisions are logged on the blockchain with timestamps, creating an immutable audit trail anyone can inspect.",
      icon: "📋"
    },
    {
      title: "Maintainer Accountability",
      description: "Our verified maintainers are publicly listed with their credentials. Each verification is attributed to a specific maintainer.",
      icon: "👥"
    },
    {
      title: "Open Criteria",
      description: "All verification requirements are publicly documented. No hidden rules or arbitrary decisions.",
      icon: "📖"
    },
    {
      title: "Feedback",
      description: "Rejected applicants receive specific feedback on why they were rejected",
      icon: "🔄"
    },
    {
      title: "Community Oversight(coming soon)",
      description: "The community can flag suspicious verifications. Regular audits ensure maintainer integrity.",
      icon: "🛡️"
    }
  ];

  const antiFraudMeasures = [
    {
      title: "Manual Document Review",
      description: "Our team carefully examines all submitted documents and proof materials to verify authenticity and catch suspicious submissions.",
      icon: <FileCheck className="w-6 h-6" />
    },
    {
      title: "Public Records Cross-Check",
      description: "We verify politicians and organizations against official government websites, election databases, and public registries.",
      icon: <Shield className="w-6 h-6" />
    },
    {
      title: "Strike System Tracking",
      description: "We can track rejected statements per wallet address. Multiple rejections for fake info or spam result in permanent bans.",
      icon: <AlertCircle className="w-6 h-6" />
    },
    {
      title: "Source Verification",
      description: "All links and sources provided must be verifiable. We check that URLs are legitimate and information is accurate.",
      icon: <CheckCircle className="w-6 h-6" />
    },
    {
      title: "Wallet History Check",
      description: "We review the blockchain history of wallet addresses to identify patterns of suspicious behavior or spam accounts.",
      icon: <Users className="w-6 h-6" />
    },
    {
      title: "Community Reporting(coming soon)",
      description: "Users can flag suspicious accounts or statements. Our maintainer team reviews all reports and takes appropriate action.",
      icon: <XCircle className="w-6 h-6" />
    }
  ];

  const faqs = [
    {
      question: "How long does verification take?",
      answer: "Most verification requests are reviewed within 2-3 business days. Complex cases (politicians, organizations) may take longer if additional documentation is required. You'll receive status updates throughout the process."
    },
    {
      question: "What happens if my verification is rejected?",
      answer: "You'll receive specific feedback explaining why your request was rejected. You can address the issues and resubmit. However, too many rejections (excessive spam or fraudulent attempts) may result in a ban from the platform."
    },
    {
      question: "Can I appeal a rejection?",
      answer: "Yes! We're implementing a formal appeals process. If you believe your rejection was in error, you can submit an appeal with additional evidence. Appeals are reviewed by a different maintainer to ensure fairness."
    },
    {
      question: "Do I need to verify every statement I submit?",
      answer: "No. Once your role is verified, you can submit statements freely. However, each statement is reviewed for accuracy, source credibility, and compliance. Once your statement is verified, it will show up with a verified badge on the public directory."
    },
    {
      question: "How long does my verification last?",
      answer: "Verification lasts as long as you choose when applying. You can select a duration that fits your needs and renew it before expiration. This allows flexibility for different use cases."
    },
    {
      question: "What documents do politicians need to provide?",
      answer: "Politicians must provide proof of elected position (official ID, election records, government website listings, etc.). We verify against public records to prevent impersonation."
    },
    {
      question: "Can anonymous users get verified?",
      answer: "Yes, but with limitations. Anonymous users only need wallet connection and don't disclose identity. However, their statements carry less weight and may face additional scrutiny."
    },
    {
      question: "How do you prevent fake politicians?",
      answer: "We cross-reference multiple sources: official government websites, election databases, public records, and news archives. We also require video verification for high-profile politicians to prevent deepfakes and impersonation."
    },
    {
      question: "Who are the verified maintainers?",
      answer: "Verified maintainers are CivicCommit staff members who have undergone background checks and training. Their identities and credentials are publicly listed on our website for transparency."
    },
    {
      question: "What if I lose my verification status?",
      answer: "Verification can be revoked if you violate our Terms of Service, submit false information, or lose your elected position (for politicians). You can reapply, but violations may result in permanent bans."
    },
    {
      question: "Is there a fee for verification?",
      answer: "Yes, there's a one-time blockchain transaction fee to cover network costs. This is paid directly to the Arkiv network, not to CivicCommit. The fee varies based on network congestion."
    },
    {
      question: "What happens to the personal information I provide?",
      answer: "The personal information you provide is not publicly displayed. It is only used for verification purposes and will be deleted after the verification process is complete."
    }
  ];

  const toggleFAQ = (index: number) => {
    setOpenFAQ(openFAQ === index ? null : index);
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
            <span className="text-sm font-semibold text-gray-700">Trusted Verification Process</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-black">How </span>
            <span className="bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">Verification</span>
            <span className="text-black"> Works</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-700 max-w-3xl mx-auto mb-8">
            We ensure every user and statement is authentic through rigorous verification by our trusted maintainer team
          </p>
          
          <div className="flex flex-wrap justify-center gap-4 text-sm">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow">
              <Clock className="w-4 h-4 text-green-600" />
              <span className="text-gray-700">2-3 Day Review</span>
            </div>
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow">
              <CheckCircle className="w-4 h-4 text-green-600" />
              <span className="text-gray-700">Human-Verified</span>
            </div>
          </div>
        </div>
      </section>

      {/* Flowchart Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">The Verification Journey</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              From submission to verified member - here&apos;s what happens at every step
            </p>
          </div>

          <div className="relative">
            {/* Connecting Line */}
            <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-1 bg-gradient-to-b from-red-200 via-orange-200 to-red-200 transform -translate-x-1/2"></div>

            {flowchartSteps.map((step, index) => (
              <div key={index} className="relative mb-16 last:mb-0">
                <div className={`flex flex-col md:flex-row items-center gap-8 ${index % 2 === 0 ? 'md:flex-row' : 'md:flex-row-reverse'}`}>
                  {/* Content */}
                  <div className={`flex-1 ${index % 2 === 0 ? 'md:text-right' : 'md:text-left'}`}>
                    <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-100 hover:shadow-2xl transition-all duration-300">
                      <div className="flex items-center gap-3 mb-4">
                        <span className="text-4xl">{step.icon}</span>
                        <div className={index % 2 === 0 ? 'md:ml-auto' : ''}>
                          <div className="text-sm font-semibold text-red-600 mb-1">Step {step.step}</div>
                          <h3 className="text-2xl font-bold text-black">{step.title}</h3>
                        </div>
                      </div>
                      <p className="text-gray-700 mb-4 text-lg">{step.description}</p>
                      <ul className="space-y-2">
                        {step.details.map((detail, i) => (
                          <li key={i} className="flex items-center gap-2 text-gray-600">
                            <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                            <span>{detail}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 inline-flex items-center gap-2 bg-gray-50 px-3 py-1 rounded-full text-sm text-gray-700">
                        <Clock className="w-4 h-4" />
                        <span>{step.duration}</span>
                      </div>
                    </div>
                  </div>

                  {/* Step Number Circle */}
                  <div className="hidden md:flex w-16 h-16 rounded-full bg-gradient-to-br from-red-500 to-orange-500 items-center justify-center text-white text-2xl font-bold shadow-lg z-10 flex-shrink-0">
                    {step.step}
                  </div>

                  {/* Spacer */}
                  <div className="flex-1 hidden md:block"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Role Requirements */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">Verification by Role</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Different roles have different requirements to ensure authenticity
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Object.entries(verificationCriteria).map(([key, role]) => (
              <div key={key} className="bg-white rounded-xl p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-4xl">{role.icon}</span>
                  <h3 className="text-xl font-bold text-black">{role.title}</h3>
                </div>
                <ul className="space-y-3">
                  {role.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 text-gray-700">
                      <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transparency Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">Our Transparency Commitment</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Trust is earned through openness. Here&apos;s how we keep verification fair and transparent
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {transparencyStrategies.map((strategy, index) => (
              <div key={index} className="bg-gradient-to-br from-white to-red-50 rounded-xl p-6 shadow-lg border border-red-100 hover:shadow-xl transition-all duration-300">
                <div className="text-3xl mb-3">{strategy.icon}</div>
                <h3 className="text-xl font-bold text-black mb-3">{strategy.title}</h3>
                <p className="text-gray-700 leading-relaxed">{strategy.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Anti-Fraud Measures */}
      <section className="py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">Fighting Fraud & Fake Accounts</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Multiple layers of protection ensure only authentic users and genuine statements make it through
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {antiFraudMeasures.map((measure, index) => (
              <div key={index} className="bg-white rounded-xl p-6 shadow-lg border-2 border-gray-100 hover:border-red-300 transition-all duration-300">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center text-red-600">
                    {measure.icon}
                  </div>
                  <h3 className="text-lg font-bold text-black">{measure.title}</h3>
                </div>
                <p className="text-gray-700 leading-relaxed">{measure.description}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 bg-gradient-to-r from-red-50 to-orange-50 rounded-2xl p-8 border border-red-200">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-8 h-8 text-red-600 flex-shrink-0 mt-1" />
              <div>
                <h4 className="text-xl font-bold text-black mb-2">Zero Tolerance Policy</h4>
                <p className="text-gray-700 leading-relaxed">
                  We take fraud seriously. Attempts to impersonate politicians, submit fake documents, or manipulate the system result in immediate permanent bans. 
                  We work with law enforcement when necessary to prosecute serious cases of identity theft or fraud.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">Frequently Asked Questions</h2>
            <p className="text-xl text-gray-600">Everything you need to know about getting verified</p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-white rounded-xl border-2 border-gray-100 overflow-hidden hover:border-red-200 transition-all duration-300">
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
                >
                  <span className="text-lg font-semibold text-black pr-4">{faq.question}</span>
                  {openFAQ === index ? (
                    <ChevronUp className="w-6 h-6 text-red-600 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-6 h-6 text-gray-400 flex-shrink-0" />
                  )}
                </button>
                {openFAQ === index && (
                  <div className="px-6 pb-5 text-gray-700 leading-relaxed border-t border-gray-100 pt-4">
                    {/* Updated text for fee question (index 10) */}
                    {index === 10 ? (
                      <p>
                        Yes, there&apos;s a one-time blockchain transaction fee to cover network costs. This is paid directly to the <Link href="https://arkiv.network/" target="_blank" rel="noopener noreferrer" className="text-red-600 hover:underline">Arkiv network</Link>, not to CivicCommit. The fee varies based on network congestion.
                      </p>
                    ) : (
                      faq.answer
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-gray-900 via-gray-800 to-black relative overflow-hidden border-t-4 border-red-600">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 left-0 w-full h-full" style={{
            backgroundImage: `linear-gradient(to right, white 1px, transparent 1px),
                              linear-gradient(to bottom, white 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }}></div>
        </div>
        
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 right-20 w-64 h-64 bg-red-600 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 left-20 w-96 h-96 bg-red-700 rounded-full blur-3xl"></div>
        </div>
        
        <div className="max-w-4xl mx-auto px-4 text-center relative z-10">
          <div className="inline-flex items-center gap-2 bg-red-600/20 border border-red-500/30 px-4 py-2 rounded-full mb-6">
            <Shield className="w-4 h-4 text-red-400" />
            <span className="text-sm font-semibold text-red-300">Join the Movement</span>
          </div>
          
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Ready to Get Verified?</h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Join thousands of verified users holding politicians accountable through transparent, blockchain-secured commitments
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/login">
              <button className="bg-red-600 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-xl hover:bg-red-700 hover:shadow-2xl hover:scale-105 transition-all duration-300 border-2 border-red-500">
                Start Verification Process
              </button>
            </Link>
          </div>
          
          <div className="mt-8 flex items-center justify-center gap-6 text-gray-400 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-400" />
              <span>Free to start</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              <span>2-3 day approval</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-purple-400" />
              <span>Secure & private</span>
            </div>
          </div>
          
          <p className="mt-8 text-gray-400">
            Questions? Email us at <a href="mailto:civic-commit@gmail.com" className="text-red-400 hover:text-red-300 underline">civic-commit@gmail.com</a>
          </p>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default VerificationProcessPage;