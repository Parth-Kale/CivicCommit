'use client';

import React, { useState } from 'react';
import { Download, Wallet, Upload, Search, ChevronDown, ChevronUp, AlertCircle, CheckCircle} from 'lucide-react';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Link from 'next/link';

const UserGuidePage = () => {
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  const toggleFAQ = (index: number) => {
    setOpenFAQ(openFAQ === index ? null : index);
  };

  const faqs = [
    {
      question: "Do I need to pay for MetaMask?",
      answer: "MetaMask itself is free to download and use. However, you will need to pay blockchain transaction fees (gas fees) when submitting verification requests or statements. These fees go to the Arkiv network, not to MetaMask or CivicCommit."
    },
    {
      question: "What if I lose my MetaMask password?",
      answer: "If you lose your password, you can recover your wallet using your 12-word Secret Recovery Phrase. This is why it is CRITICAL to write it down and store it safely offline. Never share it with anyone, and never store it digitally where it could be hacked."
    },
    {
      question: "How much do gas fees cost?",
      answer: "Gas fees vary depending on network congestion. Typically, submitting a verification or statement costs a small amount (usually equivalent to a few cents to a few dollars). MetaMask will show you the exact cost before you confirm any transaction."
    },
    {
      question: "Can I edit or delete a statement after submitting?",
      answer: "No. Once a statement is submitted to the blockchain, it is permanent and cannot be edited or deleted. This immutability is a core feature of CivicCommit - it ensures accountability and prevents politicians from changing or removing their commitments."
    },
    {
      question: "What if my verification is rejected?",
      answer: "You will receive feedback explaining why your verification was rejected. You can address the issues and resubmit. However, multiple rejections may result in a ban, so please ensure your information is accurate and your proof is legitimate."
    },
    {
      question: "How long does verification take?",
      answer: "Most verifications are reviewed within 2-3 business days. Complex cases (politicians, organizations) may take longer if additional documentation is required."
    },
    {
      question: "Can I use CivicCommit without MetaMask?",
      answer: "Currently, MetaMask is required to interact with CivicCommit. We may add support for other Web3 wallets in the future, but for now, MetaMask is the only supported wallet."
    },
    {
      question: "What blockchain network does CivicCommit use?",
      answer: "CivicCommit uses the Arkiv network. You will need to add this network to MetaMask (instructions are provided in Section 1 of this guide)."
    },
    {
      question: "Are my statements public?",
      answer: "Yes, all statements are public and visible to anyone. This is intentional - the purpose of CivicCommit is to create transparent, public records of political commitments. If you want privacy, consider using the Anonymous role."
    },
    {
      question: "Can I submit statements for other people?",
      answer: "No. Each wallet address represents one user. You cannot submit statements on behalf of politicians or other individuals unless you are verified as that person. Impersonation is strictly prohibited and will result in a permanent ban."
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
            <AlertCircle className="w-5 h-5 text-blue-600" />
            <span className="text-sm font-semibold text-gray-700">Complete Guide</span>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="text-black">User </span>
            <span className="bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">Guide</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-700 max-w-3xl mx-auto">
            Everything you need to know to get started with CivicCommit - from setting up MetaMask to submitting your first statement
          </p>
        </div>
      </section>

      {/* Quick Navigation */}
      <section className="py-12 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-wrap justify-center gap-4">
            <a href="#metamask" className="px-6 py-3 bg-blue-50 text-blue-700 rounded-lg font-semibold hover:bg-blue-100 transition-colors">
              1. MetaMask Setup
            </a>
            <a href="#verification" className="px-6 py-3 bg-purple-50 text-purple-700 rounded-lg font-semibold hover:bg-purple-100 transition-colors">
              2. Login & Verification
            </a>
            <a href="#submit" className="px-6 py-3 bg-green-50 text-green-700 rounded-lg font-semibold hover:bg-green-100 transition-colors">
              3. Submit Statements
            </a>
            <a href="#directory" className="px-6 py-3 bg-orange-50 text-orange-700 rounded-lg font-semibold hover:bg-orange-100 transition-colors">
              4. Public Directory
            </a>
            <a href="#faq" className="px-6 py-3 bg-red-50 text-red-700 rounded-lg font-semibold hover:bg-red-100 transition-colors">
              5. FAQ
            </a>
          </div>
        </div>
      </section>

      {/* Section 1: MetaMask Setup */}
      <section id="metamask" className="py-20 bg-gradient-to-b from-white to-blue-50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
              1
            </div>
            <div>
              <h2 className="text-4xl font-bold text-black">MetaMask Setup</h2>
              <p className="text-gray-600">Install and configure your Web3 wallet</p>
            </div>
          </div>

          {/* Step 1.1 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 mb-8">
            <div className="flex items-center gap-3 mb-6">
              <Download className="w-6 h-6 text-blue-600" />
              <h3 className="text-2xl font-bold text-black">Step 1.1: Install MetaMask Extension</h3>
            </div>
            
            <ol className="space-y-4 mb-6">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                <div>
                  <p className="text-gray-700">Open your browser (Chrome, Firefox, Brave, or Edge) and go to <a href="https://metamask.io" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-semibold">metamask.io</a></p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                <div>
                  <p className="text-gray-700">Click &quot;Download&quot; and select your browser</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                <div>
                  <p className="text-gray-700">Click &quot;Add to [Browser]&quot; and confirm the installation</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">4</span>
                <div>
                  <p className="text-gray-700">Pin the extension to your browser toolbar for easy access</p>
                </div>
              </li>
            </ol>
          </div>

          {/* Step 1.2 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 mb-8">
            <div className="flex items-center gap-3 mb-6">
              <Wallet className="w-6 h-6 text-blue-600" />
              <h3 className="text-2xl font-bold text-black">Step 1.2: Create Your Wallet</h3>
            </div>
            
            <ol className="space-y-4 mb-6">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                <div>
                  <p className="text-gray-700">Click the MetaMask icon in your browser toolbar</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                <div>
                  <p className="text-gray-700">Click &quot;Create a new wallet&quot;</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                <div>
                  <p className="text-gray-700">Agree to the terms and set a strong password (you&apos;ll need this to unlock MetaMask)</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">4</span>
                <div>
                  <p className="text-gray-700 font-semibold">CRITICAL: Write down your 12-word Secret Recovery Phrase on paper and store it safely offline</p>
                  <p className="text-sm text-red-600 mt-2">Never share this phrase with anyone! Anyone with this phrase can access your wallet and funds.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">5</span>
                <div>
                  <p className="text-gray-700">Confirm your recovery phrase by selecting the words in the correct order</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">6</span>
                <div>
                  <p className="text-gray-700">Click &quot;Congratulations&quot; - your wallet is now created! </p>
                </div>
              </li>
            </ol>

            <div className="bg-red-50 border border-red-300 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-red-800 mb-1">Security Warning:</p>
                  <p className="text-sm text-red-700">MetaMask will NEVER ask for your Secret Recovery Phrase after setup. Any website or person asking for it is a scammer trying to steal your funds.</p>
                </div>
              </div>
            </div>
          </div>    
        </div>
      </section>

      {/* Section 2: Login & Verification */}
      <section id="verification" className="py-20 bg-gradient-to-b from-purple-50 to-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
              2
            </div>
            <div>
              <h2 className="text-4xl font-bold text-black">Login & Verification</h2>
              <p className="text-gray-600">Connect your wallet and get verified</p>
            </div>
          </div>

          {/* Step 2.1 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 mb-8">
            <div className="flex items-center gap-3 mb-6">
              <Wallet className="w-6 h-6 text-purple-600" />
              <h3 className="text-2xl font-bold text-black">Step 2.1: Connect MetaMask</h3>
            </div>
            
            <ol className="space-y-4 mb-6">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                <div>
                  <p className="text-gray-700">Go to <span className="font-semibold">civiccommit.com/login</span></p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                <div>
                  <p className="text-gray-700">Click the &quot;Connect MetaMask&quot; button (with the 🦊 fox icon)</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                <div>
                  <p className="text-gray-700">A MetaMask popup will appear asking to connect - click &quot;Next&quot; then &quot;Connect&quot;</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">4</span>
                <div>
                  <p className="text-gray-700">Your wallet address will now appear on the page with a green &quot;Connected&quot; badge</p>
                </div>
              </li>
            </ol>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-blue-900">
                <span className="font-semibold">Note:</span> CivicCommit is built on top of the Arkiv Rabdi test network. 
                You&apos;ll need testnet tGLM tokens to pay for transactions - you can get them for free from the{' '}
                <a 
                  href="https://hub.arkiv.network/faucet" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 underline font-medium"
                >
                  Arkiv faucet
                </a>
                . Learn more at{' '}
                <a 
                  href="https://arkiv.network" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-800 underline font-medium"
                >
                  arkiv.network
                </a>
                .
              </p>
            </div>
          </div>

          {/* Step 2.2 */}
          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <CheckCircle className="w-6 h-6 text-purple-600" />
              <h3 className="text-2xl font-bold text-black">Step 2.2: Submit Verification Request</h3>
            </div>
            
            <ol className="space-y-4 mb-6">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                <div>
                  <p className="text-gray-700 mb-2">Select your role from the dropdown:</p>
                  <ul className="text-sm text-gray-600 ml-4 space-y-1">
                    <li>• Citizen (1+ days commitment)</li>
                    <li>• Politician (30+ days commitment)</li>
                    <li>• Journalist (30+ days commitment)</li>
                    <li>• Activist (7+ days commitment)</li>
                    <li>• Organization (90+ days commitment)</li>
                    <li>• Anonymous (14+ days commitment)</li>
                    <li>• Developer (1+ days - for testing)</li>
                  </ul>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                <div>
                  <p className="text-gray-700">Choose your proof type (Text, Link, or File)</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                <div>
                  <p className="text-gray-700 mb-2">Provide proof of your role:</p>
                  <ul className="text-sm text-gray-600 ml-4 space-y-1">
                    <li>• <strong>Text:</strong> Describe your credentials in detail</li>
                    <li>• <strong>Link:</strong> Provide URL to official website, LinkedIn, etc.</li>
                    <li>• <strong>File:</strong> Upload documents (ID, certificates, registration)</li>
                  </ul>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">4</span>
                <div>
                  <p className="text-gray-700">Set verification duration (30-182 days using the slider)</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">5</span>
                <div>
                  <p className="text-gray-700">Click &quot;Submit Verification&quot; - a confirmation modal will appear</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">6</span>
                <div>
                  <p className="text-gray-700">Review your details and click &quot;Confirm Verification&quot;</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">7</span>
                <div>
                  <p className="text-gray-700 font-semibold">⚡ MetaMask will popup asking you to approve the transaction and pay gas fees</p>
                  <p className="text-sm text-gray-600 mt-1">This is normal! Review the gas fee amount and click &quot;Confirm&quot;</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">8</span>
                <div>
                  <p className="text-gray-700">Wait for the transaction to complete (usually 10-30 seconds)</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-purple-100 text-purple-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">9</span>
                <div>
                  <p className="text-gray-700">Success! Your verification request is submitted </p>
                  <p className="text-sm text-gray-600 mt-1">You&apos;ll receive a decision within 2-3 business days</p>
                </div>
              </li>
            </ol>


            <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-yellow-800 mb-1">Gas Fee Notice:</p>
                  <p className="text-sm text-yellow-700">You&apos;ll need to pay a small blockchain transaction fee (gas fee) to submit your verification. This goes to the network, not to CivicCommit. Make sure you have enough funds in your wallet!</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Submit Statement */}
      <section id="submit" className="py-20 bg-gradient-to-b from-white to-green-50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
              3
            </div>
            <div>
              <h2 className="text-4xl font-bold text-black">Submit Statements</h2>
              <p className="text-gray-600">Create permanent political commitments on-chain</p>
            </div>
          </div>

          <div className="bg-green-50 border border-green-300 rounded-lg p-4 mb-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-green-800 mb-1">Prerequisite:</p>
                <p className="text-sm text-green-700">You must be verified before you can submit statements. Complete Section 2 first!</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <Upload className="w-6 h-6 text-green-600" />
              <h3 className="text-2xl font-bold text-black">Submit Your Statement</h3>
            </div>
            
            <ol className="space-y-4 mb-6">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                <div>
                  <p className="text-gray-700">Go to <span className="font-semibold"><Link href="/submit" className="text-blue-600 hover:underline font-semibold">civiccommit.com/submit</Link></span></p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                <div>
                  <p className="text-gray-700">Connect your wallet (if not already connected)</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                <div>
                  <p className="text-gray-700 mb-2">Fill in the statement form:</p>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Statement Text (Required)</p>
                      <p className="text-xs text-gray-600">The political commitment you&apos;re making. Be clear and specific.</p>
                      <p className="text-xs text-gray-500 italic mt-1">Example: &quot;I commit to reducing carbon emissions by 50% by 2030&quot;</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Author</p>
                      <p className="text-xs text-gray-600">The author of the statement</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Role (Auto-filled)</p>
                      <p className="text-xs text-gray-600">Your verified role badge will be displayed automatically</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">Expiry Days (Required)</p>
                      <p className="text-xs text-gray-600">How long this statement remains active (minimum based on your role)</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">IPFS Hash (Optional)</p>
                      <p className="text-xs text-gray-600">For additional supporting documents stored on IPFS</p>
                    </div>
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">4</span>
                <div>
                  <p className="text-gray-700">Review your statement carefully - remember, it&apos;s permanent!</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">5</span>
                <div>
                  <p className="text-gray-700">Click &quot;Submit Statement&quot;</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">6</span>
                <div>
                  <p className="text-gray-700 font-semibold">⚡ MetaMask popup appears - APPROVE THE TRANSACTION</p>
                  <div className="mt-2 bg-blue-50 rounded-lg p-3 border border-blue-200">
                    <p className="text-sm text-blue-800 font-semibold mb-2">What you&apos;ll see in MetaMask:</p>
                    <ul className="text-xs text-blue-700 space-y-1">
                      <li>• Transaction type: Contract Interaction</li>
                      <li>• Gas fee estimate (varies by network congestion)</li>
                      <li>• Total amount (gas fee only, no payment to CivicCommit)</li>
                      <li>• &quot;Reject&quot; or &quot;Confirm&quot; buttons</li>
                    </ul>
                    <p className="text-xs text-blue-700 mt-2">Click <strong>&quot;Confirm&quot;</strong> to proceed</p>
                  </div>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">7</span>
                <div>
                  <p className="text-gray-700">Wait for blockchain confirmation (10-30 seconds)</p>
                  <p className="text-sm text-gray-600 mt-1">You&apos;ll see a loading animation while the transaction processes</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">8</span>
                <div>
                  <p className="text-gray-700 font-semibold">Success! 🎉 Your statement is now permanently on the blockchain</p>
                  <p className="text-sm text-gray-600 mt-1">You&apos;ll receive a transaction ID and can view your statement in the public directory</p>
                </div>
              </li>
            </ol>


            <div className="bg-red-50 border border-red-300 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-red-800 mb-1">Critical Reminder:</p>
                  <p className="text-sm text-red-700">Once submitted, your statement CANNOT be edited or deleted. Make sure everything is correct before confirming!</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Public Directory */}
      <section id="directory" className="py-20 bg-gradient-to-b from-orange-50 to-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
              4
            </div>
            <div>
              <h2 className="text-4xl font-bold text-black">Public Directory</h2>
              <p className="text-gray-600">Browse, search, and filter all statements</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 mb-8">
            <div className="flex items-center gap-3 mb-6">
              <Search className="w-6 h-6 text-orange-600" />
              <h3 className="text-2xl font-bold text-black">Accessing the Directory</h3>
            </div>
            
            <ol className="space-y-4 mb-6">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">1</span>
                <div>
                  <p className="text-gray-700">Go to <span className="font-semibold"><Link href="/public-directory" className="text-blue-600 hover:underline font-semibold">civiccommit.org/public-directory</Link></span> or click &quot;Browse Statements&quot; in the navigation</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">2</span>
                <div>
                  <p className="text-gray-700">No wallet connection is required to browse statements (connect a wallet to submit or verify)</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 bg-orange-100 text-orange-700 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">3</span>
                <div>
                  <p className="text-gray-700">You&apos;ll see a list of all submitted statements with key information displayed</p>
                </div>
              </li>
            </ol>
          </div>

          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 mb-8">
            <div className="flex items-center gap-3 mb-6">
              <Search className="w-6 h-6 text-orange-600" />
              <h3 className="text-2xl font-bold text-black">Search Features</h3>
            </div>
            
            <div className="space-y-6">
              <div>
                <h4 className="text-lg font-semibold text-black mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded text-sm flex items-center justify-center">1</span>
                  Filter by Role
                </h4>
                <p className="text-gray-700 mb-2">Click the &quot;Filter by Role&quot; dropdown to show only statements from specific roles:</p>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">Citizen</span>
                  <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">Politician</span>
                  <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm">Activist</span>
                  <span className="px-3 py-1 bg-teal-100 text-teal-800 rounded-full text-sm">Organization</span>
                  <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">Anonymous</span>
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-black mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded text-sm flex items-center justify-center">2</span>
                  Sort Options
                </h4>
                <p className="text-gray-700 mb-2">Click the &quot;Sort&quot; dropdown to organize statements:</p>
                <ul className="text-sm text-gray-600 space-y-1 ml-6">
                  <li>• <strong>Newest First:</strong> Most recent statements appear first</li>
                  <li>• <strong>Oldest First:</strong> Historical statements from earliest submissions</li>
                  <li>• <strong>Expiry Ascending:</strong> Statements expiring soonest first</li>
                  <li>• <strong>Expiry Descending:</strong> Statements with longest duration first</li>
                </ul>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-black mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded text-sm flex items-center justify-center">3</span>
                  Filter by Submitter
                </h4>
                <p className="text-gray-700 mb-2">Search for statements from a specific wallet address:</p>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-sm text-gray-700">Enter the full wallet address (0x...) in the submitter filter field</p>
                  <p className="text-xs text-gray-500 mt-1">Useful for tracking specific politicians or organizations</p>
                </div>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-black mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded text-sm flex items-center justify-center">4</span>
                  Date Range Filter
                </h4>
                <p className="text-gray-700 mb-2">Filter statements by submission date:</p>
                <ul className="text-sm text-gray-600 space-y-1 ml-6">
                  <li>• Select <strong>Start Date</strong> (dd-mm-yyyy format)</li>
                  <li>• Select <strong>End Date</strong> (dd-mm-yyyy format)</li>
                  <li>• Click &quot;Apply&quot; to filter statements within that timeframe</li>
                  <li>• Great for tracking promises during election periods!</li>
                </ul>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-black mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 bg-orange-500 text-white rounded text-sm flex items-center justify-center">5</span>
                  Keyword Search
                </h4>
                <p className="text-gray-700 mb-2">Use the search bar to find specific topics or keywords:</p>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-sm text-gray-700">Type keywords like &quot;climate&quot;, &quot;healthcare&quot;, &quot;jobs&quot; to find relevant statements</p>
                  <p className="text-xs text-gray-500 mt-1">Search looks through statement text and metadata</p>
                </div>
              </div>
            </div>

          </div>

          <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
            <div className="flex items-center gap-3 mb-6">
              <CheckCircle className="w-6 h-6 text-orange-600" />
              <h3 className="text-2xl font-bold text-black">Statement Card Information</h3>
            </div>
            
            <p className="text-gray-700 mb-4">Each statement card displays:</p>
            <div className="bg-gray-50 rounded-lg p-6 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="font-semibold text-black">Statement Text</p>
                  <p className="text-sm text-gray-600">The full political commitment or promise</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="font-semibold text-black">Author</p>
                  <p className="text-sm text-gray-600">The person/organization who made the statement and would be held accountable for it.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="font-semibold text-black">Role Badge</p>
                  <p className="text-sm text-gray-600">Color-coded badge showing submitter&apos;s role</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="font-semibold text-black">Submitter Address</p>
                  <p className="text-sm text-gray-600">Wallet address of the person who made the statement</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="font-semibold text-black">Submission Date</p>
                  <p className="text-sm text-gray-600">When the statement was recorded on-chain</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="font-semibold text-black">Expiry Date</p>
                  <p className="text-sm text-gray-600">When the commitment period ends</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="font-semibold text-black">Entity ID</p>
                  <p className="text-sm text-gray-600">Unique blockchain identifier for this statement</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 bg-orange-500 rounded-full mt-2 flex-shrink-0"></div>
                <div>
                  <p className="font-semibold text-black">Blockchain Explorer Link</p>
                  <p className="text-sm text-gray-600">View the transaction on the blockchain (if available)</p>
                </div>
              </div>
            </div>


          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-16">
            <div className="flex items-center justify-center gap-4 mb-4">
              <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-pink-500 rounded-xl flex items-center justify-center text-white font-bold text-xl">
                5
              </div>
              <h2 className="text-4xl md:text-5xl font-bold text-black">Frequently Asked Questions</h2>
            </div>
            <p className="text-xl text-gray-600">Common questions about using CivicCommit</p>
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
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-12 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-2xl p-8 border border-blue-200 text-center">
            <h3 className="text-2xl font-bold text-black mb-4">Still Have Questions?</h3>
            <p className="text-gray-700 mb-6">
              Our team is here to help! Reach out if you need assistance or have feedback.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="mailto:civiccommit@gmail.com" className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
                Email Support
              </a>
              <Link href="/how-verification-works" className="px-6 py-3 bg-white text-blue-600 border-2 border-blue-600 rounded-lg font-semibold hover:bg-blue-50 transition-colors">
                Learn About Verification
              </Link>
            </div>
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
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Ready to Get Started?</h2>
          <p className="text-xl text-white/90 mb-8">
            Set up your wallet and join the movement for transparent democracy
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login">
            <button className="bg-white text-red-600 px-8 py-4 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300">
              Connect Wallet
            </button>
            </Link>
            <Link href="/public-directory">
            <button className="bg-white/20 text-white px-8 py-4 rounded-xl font-bold text-lg backdrop-blur-sm border-2 border-white/30 hover:bg-white/30 transition-all duration-300">
              View Directory
            </button>
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default UserGuidePage;