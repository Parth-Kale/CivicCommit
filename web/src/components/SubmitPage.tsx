'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAccount } from 'wagmi';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Button from '@/components/ui/Button';

const SubmitPage: React.FC = () => {
  const { address, isConnected } = useAccount();
  const [statement, setStatement] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [expiryDays, setExpiryDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Reset previous messages
    setSubmitMessage('');
    setSubmitError('');
    
    // Check if wallet is connected
    if (!isConnected || !address) {
      setSubmitError('Please connect your wallet first');
      return;
    }
    
    // Validate form
    if (!statement.trim()) {
      setSubmitError('Please enter a statement');
      return;
    }
    
    if (!selectedLabel) {
      setSubmitError('Please select your role');
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const response = await fetch('/api/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          statement: statement.trim(),
          role: selectedLabel,
          expiryDays,
          walletAddress: address,
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.success) {
        setSubmitMessage('Statement submitted successfully to the blockchain!');
        // Clear form
        setStatement('');
        setSelectedLabel('');
        setExpiryDays(30);
      } else {
        setSubmitError(data.error || 'Failed to submit statement');
      }
    } catch (error) {
      console.error('Submit error:', error);
      setSubmitError('Network error. Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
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
                disabled={isSubmitting || !isConnected}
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

              {/* Success/Error Messages */}
              {submitMessage && (
                <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-green-800">{submitMessage}</p>
                    </div>
                  </div>
                </div>
              )}

              {submitError && (
                <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-red-800">{submitError}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Wallet Connection Warning */}
              {!isConnected && (
                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <p className="text-sm font-medium text-yellow-800">
                        Please connect your MetaMask wallet to submit a statement
                      </p>
                    </div>
                  </div>
                </div>
              )}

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