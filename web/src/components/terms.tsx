'use client';

import React, { useState } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, FileText, Shield, Lock, Globe, UserCheck } from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Link from 'next/link';

const TermsOfServicePage = () => {
  const [openSection, setOpenSection] = useState<number | null>(null);

  const toggleSection = (index: number) => {
    setOpenSection(openSection === index ? null : index);
  };

  const termsSections = [
    {
      title: "1. Introduction and Acceptance",
      content: `CivicCommit is a student research project based in Poland that enables users to submit and view political statements stored on the Golem Base blockchain network. By accessing or using CivicCommit, you agree to be bound by these Terms of Service. You must be at least 16 years of age to use CivicCommit.`
    },
    {
      title: "2. Understanding Blockchain Technology",
      content: `All statements you submit to CivicCommit are stored on the Golem Base blockchain. This means your statements are immutable, public, and cannot be deleted even if your account is banned or you stop using the Service. We have no ability to remove or modify blockchain data once submitted.`
    },
    {
      title: "3. User Accounts and MetaMask Integration",
      content: `To use CivicCommit, you must have a MetaMask wallet connected to the Golem Base network. You are solely responsible for securing your MetaMask wallet and private keys. We are not responsible for lost, stolen, or compromised private keys. If you lose your private keys, your account is permanently inaccessible.`
    },
    {
      title: "4. Transaction Costs and Fees",
      content: `You are responsible for paying all blockchain transaction fees ("gas fees"). All fees are paid directly to the blockchain network, not to CivicCommit, and are non-refundable under any circumstances. If a transaction fails, you may still be charged gas fees.`
    },
    {
      title: "5. Verification System",
      content: `CivicCommit uses a role-based verification system. We reserve the right to reject verification requests without explanation and ban users who submit excessive rejected or inappropriate verification requests. If banned, you lose access to submit new statements but previously submitted statements remain on the blockchain.`
    },
    {
      title: "6. User Content and Conduct",
      content: `You retain ownership of your political statements but grant an irrevocable license for your content to exist on the blockchain. You agree not to submit statements containing credible threats of violence, CSAM, harassment, doxxing, or maliciously false content. We do not actively moderate content - users are responsible for their statements.`
    },
    {
      title: "7. Platform Values and Mission",
      content: `CivicCommit is built on transparency, immutability, democratic accountability, and universal accessibility. All data is public and verifiable, statements cannot be altered or deleted, and the platform is open to all eligible users.`
    },
    {
      title: "8. Privacy and Data Protection (GDPR Compliance)",
      content: `Blockchain data cannot be deleted due to the immutable nature of distributed ledger technology. By using CivicCommit, you acknowledge that your blockchain data will remain public, and the "right to be forgotten" under GDPR does not apply to blockchain data.`
    },
    {
      title: "9. Intellectual Property",
      content: `The CivicCommit codebase, design, and related materials are owned by the project creators. You retain copyright to your political statements but grant an irrevocable public license by publishing to the blockchain.`
    },
    {
      title: "10. Disclaimers and Limitations of Liability",
      content: `CivicCommit is provided "AS-IS" without warranties. As a student research project, we provide no guarantees of uptime or availability. Our total liability shall not exceed €0 as we operate as a non-commercial student project.`
    },
    {
      title: "11. Indemnification",
      content: `You agree to indemnify and hold harmless the CivicCommit team from any claims arising from your use of the Service, your statements, violation of these Terms, or violation of any law or third-party rights.`
    },
    {
      title: "12. Termination",
      content: `We may terminate your access at any time for violation of these Terms. Upon termination, your access to submit new statements is revoked but previously submitted blockchain data remains public.`
    },
    {
      title: "13. Dispute Resolution and Governing Law",
      content: `These Terms are governed by the laws of Poland. Any disputes shall be subject to the exclusive jurisdiction of the courts of Poland. You agree to resolve disputes individually and waive any right to participate in class-action lawsuits.`
    },
    {
      title: "14. Miscellaneous",
      content: `These Terms constitute the entire agreement between you and CivicCommit. If any provision is found unenforceable, the remaining provisions remain in effect. These Terms are provided in English and prevail over any translations.`
    },
    {
      title: "15. Acknowledgment and Consent",
      content: `By using CivicCommit, you acknowledge that you have read and understood these Terms, understand that blockchain data is public, accept that you cannot delete statements, acknowledge GDPR limitations, agree to pay transaction costs, and accept all risks.`
    }
  ];

  const keyPoints = [
    {
      icon: <Globe className="w-6 h-6" />,
      title: "Public  Records",
      description: "All statements are stored publically on blockchain and cannot be deleted"
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Your Responsibility",
      description: "You are solely responsible for your wallet security and statements"
    },
    {
      icon: <Lock className="w-6 h-6" />,
      title: "No Moderation",
      description: "We do not actively moderate content - users bear full responsibility"
    },
    {
      icon: <UserCheck className="w-6 h-6" />,
      title: "Age Requirement",
      description: "You must be at least 16 years old to use CivicCommit"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-gray-50 flex flex-col">
      <Navigation />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-white to-cyan-50 py-20">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 bg-blue-300 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-cyan-300 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center">
          <div className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-lg mb-6">
            <FileText className="w-5 h-5 text-blue-600" />
            <span className="text-sm font-semibold text-gray-700">Legal Documentation</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-black">Terms of </span>
            <span className="bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">Service</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-700 max-w-3xl mx-auto">
            Please read these terms carefully before using CivicCommit. By using our platform, you agree to these terms.
          </p>

          <div className="mt-8 inline-flex items-center gap-2 bg-yellow-50 border border-yellow-200 px-4 py-3 rounded-lg">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <span className="text-sm font-semibold text-yellow-800">Last Updated: [Date]</span>
          </div>
        </div>
      </section>

      {/* Key Points Grid */}
      <section className="py-12 bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {keyPoints.map((point, index) => (
              <div key={index} className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-200 text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mx-auto mb-4">
                  {point.icon}
                </div>
                <h3 className="font-bold text-black mb-2">{point.title}</h3>
                <p className="text-sm text-gray-600">{point.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Terms Content */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          <div className="bg-red-50 border border-red-300 rounded-2xl p-6 mb-12">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-lg font-bold text-red-800 mb-2">Important Notice</h3>
                <p className="text-red-700 mb-3">
                  CivicCommit stores all statements on the blockchain. This means your statements cannot be edited or deleted once submitted, even if your account is banned or you stop using the service.
                </p>
                <p className="text-sm text-red-600">
                  The &quot;right to be forgotten&quot; under GDPR does not apply to blockchain data due to its immutable nature.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            {termsSections.map((section, index) => (
              <div key={index} className="bg-white rounded-xl border-2 border-gray-100 overflow-hidden hover:border-blue-200 transition-all duration-300">
                <button
                  onClick={() => toggleSection(index)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
                >
                  <span className="text-lg font-semibold text-black pr-4">{section.title}</span>
                  {openSection === index ? (
                    <ChevronUp className="w-6 h-6 text-blue-600 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-6 h-6 text-gray-400 flex-shrink-0" />
                  )}
                </button>
                {openSection === index && (
                  <div className="px-6 pb-5 text-gray-700 leading-relaxed border-t border-gray-100 pt-4">
                    {section.content}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Acceptance Section */}
          <div className="mt-12 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-8 border border-green-200">
            <h3 className="text-2xl font-bold text-black mb-4 text-center">Your Acceptance</h3>
            <p className="text-gray-700 mb-6 text-center">
              By using CivicCommit, you explicitly acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
            </p>
            
            <div className="bg-white rounded-lg p-6 border border-green-200 mb-6">
              <h4 className="font-bold text-black mb-4">You acknowledge that you:</h4>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <span>Understand blockchain data is public</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <span>Accept that you cannot delete or modify your statements</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <span>Acknowledge the GDPR limitations regarding blockchain data</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <span>Agree to pay all transaction costs</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <span>Understand the risks of losing your private keys</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <span>Accept that this is a student project with no warranties</span>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                  </div>
                  <span>Agree to take full responsibility for your statements</span>
                </li>
              </ul>
            </div>

            <div className="text-center">
              <p className="text-lg font-bold text-red-600 mb-4">
                IF YOU DO NOT AGREE TO THESE TERMS, DO NOT USE CIVICCOMMIT.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/userguide">
                  <button className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
                    Read User Guide
                  </button>
                </Link>
                <Link href="/public-directory">
                  <button className="px-6 py-3 bg-white text-blue-600 border-2 border-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-colors">
                    Browse Directory
                  </button>
                </Link>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div className="mt-8 bg-gray-50 rounded-2xl p-6 border border-gray-200">
            <h3 className="text-lg font-bold text-black mb-4 text-center">Contact Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-semibold text-black">civiccommit@gmail.com</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Location</p>
                <p className="font-semibold text-black">Poland</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Project Website</p>
                <p className="font-semibold text-black">CivicCommit.com</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default TermsOfServicePage;