'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Button from '@/components/ui/Button';

const SubmitPage: React.FC = () => {
  const [statement, setStatement] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [expiryDays, setExpiryDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      console.log({
        statement,
        label: selectedLabel,
        expiryDays
      });
      setIsSubmitting(false);
      alert('Statement submitted successfully!');
    }, 2000);
  };

  const labelOptions = [
    { value: 'politician', label: 'Politician' },
    { value: 'organization', label: 'Organization' },
    { value: 'dev', label: 'Developer' },
    { value: 'journalist', label: 'Journalist' },
    { value: 'ngo', label: 'NGO' }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />
      
      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center relative overflow-hidden py-12">
        {/* Background Animation */}
        <div className="absolute inset-0 z-0 overflow-hidden">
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

        {/* Left Content - Form */}
        <div className="flex-1 flex items-center justify-center p-8 relative z-10">
          <div className="max-w-md w-full space-y-6 slide-up">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-4">
                Submit a Statement
              </h1>
              <p className="text-lg text-gray-600 mb-8">
                Add your commitment to the decentralized registry for political transparency.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow">
              {/* Statement Text Area */}
              <div className="mb-6">
                <label htmlFor="statement" className="block text-sm font-medium text-gray-700 mb-2">
                  Your Statement
                </label>
                <textarea
                  id="statement"
                  rows={5}
                  className="text-gray-600 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 resize-none"
                  placeholder="Enter your political commitment or statement here..."
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  required
                />
              </div>

              {/* Label Select Dropdown */}
              <div className="mb-6">
                <label htmlFor="label" className="block text-sm font-medium text-gray-700 mb-2">
                  Your Role
                </label>
                <select
                  id="label"
                  className="text-gray-600 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white"
                  value={selectedLabel}
                  onChange={(e) => setSelectedLabel(e.target.value)}
                  required
                >
                  <option value="">Select your role</option>
                  {labelOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Expiry Date Selector */}
              <div className="mb-8">
                <label htmlFor="expiry" className="block text-sm font-medium text-gray-700 mb-2">
                  Expiry Period (Days)
                </label>
                <div className="flex items-center">
                  <input
                    type="range"
                    id="expiry"
                    min="1"
                    max="365"
                    value={expiryDays}
                    onChange={(e) => setExpiryDays(parseInt(e.target.value))}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600"
                  />
                  <span className="ml-4 text-lg font-semibold text-gray-800 min-w-[3rem]">
                    {expiryDays}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>1 day</span>
                  <span>1 year</span>
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                size="lg"
                variant="primary"
                className="w-full justify-center py-6 text-lg shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Submitting...
                  </span>
                ) : (
                  <>
                    <span className="mr-3">📝</span>
                    Submit Statement
                  </>
                )}
              </Button>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  By submitting a statement, you agree to our{" "}
                  <Link href="/terms" className="text-red-600 hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and confirm that your statement is truthful and verifiable.
                </p>
              </div>
            </form>
          </div>
        </div>

        {/* Right Content - Placeholder Image */}
        <div className="flex-1 hidden lg:flex items-center justify-center p-12 relative z-10">
          <div className="max-w-md w-full slide-up" style={{ animationDelay: "0.3s" }}>
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow">
              <div className="aspect-square bg-gradient-to-br from-red-100 to-red-200 rounded-xl flex items-center justify-center">
                <div className="text-center p-6">
                  <div className="text-6xl mb-4">📋</div>
                  <h3 className="text-2xl font-bold text-black mb-2">Transparent Commitments</h3>
                  <p className="text-gray-600 mb-4">
                    Submit your political commitments to the decentralized registry for permanent, verifiable record keeping.
                  </p>
                  <ul className="text-left text-gray-600 text-sm space-y-2">
                    <li className="flex items-start">
                      <span className="text-red-600 mr-2">✓</span>
                      Immutable record on Golem DB
                    </li>
                    <li className="flex items-start">
                      <span className="text-red-600 mr-2">✓</span>
                      Transparent and verifiable
                    </li>
                    <li className="flex items-start">
                      <span className="text-red-600 mr-2">✓</span>
                      Set custom expiration period
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      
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
      `}</style>
    </div>
  );
};

export default SubmitPage;