'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useAccount, useConnect, useDisconnect, useBalance } from 'wagmi';
import { uploadFileToIPFS, getIPFSUrl } from '@/lib/ipfs';
import Button from '@/components/ui/Button';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Badge from '@/components/ui/Badge';
import { useGolemClient } from '@/hooks/useGolemClient';
// FIX: Update import path to new operations file
import { submitVerificationQuery } from '@/lib/arkiv-operations'; 
import { VALID_ROLES, getRoleConfig } from '@/lib/roles';

const roleColors = {
  politician: "purple",
  organization: "teal",
  dev: "green",
  citizen: "yellow",
  activist: "gray",
  journalist: "blue",
  ngo: "orange",
  anonymous: "red"
} as const;

// Proof prompts for each role
const proofPrompts = {
  politician: "Provide official documentation proving your political position (e.g., government ID, official website link, or election certificate)",
  organization: "Provide business registration documents or official organization verification",
  dev: "Provide GitHub profile, portfolio, or other developer credentials",
  citizen: "Optional: Provide any identification or community involvement proof",
  activist: "Provide evidence of activism work (e.g., organization membership, event participation, social media)",
  journalist: "Provide press credentials, publication links, or media affiliation proof",
  ngo: "Provide NGO registration documents or official non-profit verification"
};

const LoginPage: React.FC = () => {
  const { address, isConnected } = useAccount();
  const { connect, connectors, error: connectError, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { data: balance } = useBalance({ address });
  // Destructure arkivWalletClient for submission
  const { golemClient, arkivWalletClient, loading: clientLoading, error: clientError } = useGolemClient(); 

  // Role selection state
  const [selectedRole, setSelectedRole] = useState('');
  const [durationDays, setDurationDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  // Proof submission state
  const [proofText, setProofText] = useState('');
  const [proofLink, setProofLink] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofType, setProofType] = useState<'text' | 'link' | 'file'>('text');

  const metaMaskConnector = connectors[0];

  // Generate role options from roles.ts
  const roleOptions = useMemo(() => 
    Object.values(VALID_ROLES).map(role => ({
      value: role.id,
      label: role.label,
      description: role.description
    })), []
  );

  // Get proof prompt for selected role
  const currentProofPrompt = useMemo(() => {
    return proofPrompts[selectedRole as keyof typeof proofPrompts] || 
           "Provide supporting documentation for your role verification";
  }, [selectedRole]);

  function isABIError(error: unknown): error is Error & { code?: string } {
    return error instanceof Error && 
           error.message.includes('ABI');
  }

  // Form validation
  const validationError = useMemo(() => {
    if (!isConnected || !address) return 'Please connect your wallet first';
    // Use the WalletClient for submission availability check
    if (!arkivWalletClient) return 'Please wait for blockchain connection'; 
    if (!selectedRole) return 'Please select your role';
    if (durationDays < 30 || durationDays > 365) return 'Duration must be between 30 and 365 days';
    
    // Validate proof based on selected type
    if (proofType === 'text' && !proofText.trim()) return 'Please provide proof description';
    if (proofType === 'link' && !proofLink.trim()) return 'Please provide a valid link';
    if (proofType === 'file' && !proofFile) return 'Please upload a proof file';
    
    // Updated dependencies to include arkivWalletClient
    return null;
  }, [isConnected, address, arkivWalletClient, selectedRole, durationDays, proofType, proofText, proofLink, proofFile]);

  const handleRoleSelection = (role: string) => {
    setSelectedRole(role);
    setSubmitError('');
  };

  const handlePreviewVerification = () => {
    if (!validationError) {
      setShowConfirmation(true);
    } else {
      setSubmitError(validationError);
    }
  };

  const handleSubmitVerification = async () => {
    setSubmitError('');
    setIsSubmitting(true);
    setShowConfirmation(false);

    let proofIpfsHash: string | undefined = undefined;
    let proofContent = '';

    try {
      // Handle file upload if proof type is file
      if (proofType === 'file' && proofFile) {
        console.log('Uploading proof file to IPFS...');
        proofIpfsHash = await uploadFileToIPFS(proofFile);
        console.log('Proof file uploaded to IPFS successfully!');
        proofContent = `File uploaded: ${proofFile.name}`;
      } else if (proofType === 'link') {
        proofContent = `Verification link: ${proofLink}`;
      } else if (proofType === 'text') {
        proofContent = proofText;
      }

      // Use arkivWalletClient for the write operation
      await submitVerificationQuery(
        arkivWalletClient!,
        address!,
        selectedRole,
        durationDays,
        proofContent,
        proofIpfsHash
      );
      
      setShowSuccess(true);
      
      // Reset form after success
      setTimeout(() => {
        setSelectedRole('');
        setDurationDays(30);
        setProofText('');
        setProofLink('');
        setProofFile(null);
        setProofType('text');
        setShowSuccess(false);
      }, 3000);
      
    } catch (error) {
      if(isABIError(error)) {
        setShowSuccess(true);
        setTimeout(() => {
          setSelectedRole('');
          setDurationDays(30);
          setProofText('');
          setProofLink('');
          setProofFile(null);
          setProofType('text');
          setShowSuccess(false);
        }, 3000);
      } else {
      console.error('Verification submission error:', error);
        const errorMsg = error instanceof Error ? error.message : 'Failed to submit verification query';
        setSubmitError(errorMsg);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Alert Component
  const Alert = ({ type, title, message, action }: { 
    type: 'warning' | 'info' | 'success' | 'error'; 
    title: string; 
    message: string; 
    action?: { label: string; onClick: () => void } 
  }) => {
    const styles = {
      warning: { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-800', icon: 'text-orange-400' },
      info: { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', icon: 'text-blue-400' },
      success: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', icon: 'text-green-400' },
      error: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', icon: 'text-red-400' }
    };
    const style = styles[type];

    const icons = {
      warning: "M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z",
      info: "M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z",
      success: "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z",
      error: "M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
    };

    return (
      <div className={`mt-4 p-4 ${style.bg} border ${style.border} rounded-lg`}>
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className={`h-5 w-5 ${style.icon}`} viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d={icons[type]} clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3 flex-1">
            <p className={`text-sm font-medium ${style.text} mb-2`}>{title}</p>
            <p className={`text-sm ${style.text}`}>{message}</p>
            {action && (
              <div className="mt-3">
                <Button onClick={action.onClick} variant="secondary" size="sm">
                  {action.label}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Confirmation Modal
  const ConfirmationModal = () => {
    if (!showConfirmation) return null;

    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + durationDays);
    const selectedRoleConfig = roleOptions.find(opt => opt.value === selectedRole);

    return (
      <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
        <div className="max-w-md w-full max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-elegant p-6 border-glow-2">
          <div className="flex justify-between items-start mb-6">
            <h2 className="text-2xl font-bold text-black">Confirm Role Verification</h2>
            <button
              onClick={() => setShowConfirmation(false)}
              className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200"
            >
              &times;
            </button>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Wallet Address</h3>
              <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg">
                {address}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Selected Role</h3>
              <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg">
                <Badge 
                  color={roleColors[selectedRole as keyof typeof roleColors] || 'gray'} 
                  className="text-xs"
                >
                  {selectedRoleConfig?.label || selectedRole}
                </Badge>
                <span className="text-gray-800 text-sm">{selectedRoleConfig?.description}</span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Verification Period</h3>
              <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">
                {expiryDate.toLocaleDateString()} ({durationDays} days)
              </p>
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Proof Type</h3>
              <p className="text-gray-800 bg-gray-50 p-3 rounded-lg capitalize">{proofType}</p>
            </div>

            {proofType === 'text' && proofText && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Proof Description</h3>
                <p className="text-gray-800 text-sm bg-gray-50 p-3 rounded-lg">{proofText}</p>
              </div>
            )}

            {proofType === 'link' && proofLink && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Proof Link</h3>
                <p className="text-gray-800 text-sm bg-gray-50 p-3 rounded-lg break-all">{proofLink}</p>
              </div>
            )}

            {proofType === 'file' && proofFile && (
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Proof File</h3>
                <p className="text-gray-800 text-sm bg-gray-50 p-3 rounded-lg">
                  {proofFile.name} ({(proofFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              </div>
            )}

            <div>
              <h3 className="text-sm font-medium text-gray-500 mb-2">Network</h3>
              <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">Arkiv Network</p>
            </div>

            <div className="pt-4 border-t border-gray-200 flex gap-3">
              <Button
                onClick={() => setShowConfirmation(false)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmitVerification}
                disabled={isSubmitting}
                variant="primary"
                className="flex-1"
              >
                {isSubmitting ? 'Processing...' : 'Confirm Verification'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Success Overlay
  const SuccessOverlay = () => {
    if (!showSuccess) return null;

    return (
      <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-elegant p-8 text-center border-glow-2">
          <div className="text-6xl mb-6">✅</div>
          <h2 className="text-2xl font-bold text-black mb-4">Verification Submitted!</h2>
          <p className="text-gray-600 mb-6">
            Your role verification request has been submitted to the blockchain. 
            Please wait for verification approval.
          </p>
          <div className="animate-pulse text-sm text-gray-500">
            Redirecting in a few seconds...
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />
      
      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center relative overflow-hidden py-12">
        {/* Background Animation */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-red-100 opacity-20 animate-pulse-soft"></div>
          <div className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full bg-red-200 opacity-15 animate-pulse-soft" style={{ animationDelay: "1s" }}></div>
          <div className="absolute top-1/3 right-1/4 w-32 h-32 rounded-full bg-red-300 opacity-10 animate-pulse-soft" style={{ animationDelay: "2s" }}></div>
          
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                              linear-gradient(to bottom, gray 1px, transparent 1px)`,
            backgroundSize: '50px 50px'
          }} />
          
          {[...Array(15)].map((_, i) => (
            <div key={i} className="absolute w-2 h-2 bg-red-400 rounded-full opacity-30"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                animation: `float 20s infinite ease-in-out`,
                animationDelay: `${Math.random() * 5}s`,
              }} />
          ))}
        </div>

        {/* Main Content */}
        <div className="flex-1 flex items-center justify-center p-8 relative z-10">
          <div className="max-w-2xl w-full space-y-6 slide-up">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-4">
                {isConnected ? "Role Verification" : "Welcome to CivicCommit"}
              </h1>
              <p className="text-lg text-gray-600 mb-8">
                {isConnected 
                  ? "Verify your role to submit statements on the platform." 
                  : "Connect your wallet and verify your role to get started."
                }
              </p>
            </div>

            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow">
              {!isConnected ? (
                <>
                  <Button
                    size="lg"
                    variant="primary"
                    className="w-full justify-center py-6 text-lg shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300"
                    onClick={() => connect({ connector: metaMaskConnector })}
                    disabled={isPending}
                  >
                    {isPending ? (
                      <span className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Connecting...
                      </span>
                    ) : (
                      <>
                        <span className="mr-3">🦊</span>
                        Connect MetaMask
                      </>
                    )}
                  </Button>

                  {connectError && (
                    <Alert type="error" title="Connection Error" message={connectError.message} />
                  )}
                </>
              ) : (
                <>
                  {/* Wallet Info */}
                  <div className="bg-gray-50 rounded-lg p-4 mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">Connected Wallet</span>
                      <Badge color="green" className="text-xs">Connected</Badge>
                    </div>
                    <p className="font-mono text-sm text-black break-all mb-2">
                      {address?.substring(0, 10)}...{address?.substring(address.length - 8)}
                    </p>
                    {balance && (
                      <p className="text-sm text-gray-600">
                        Balance: {parseFloat(balance.formatted).toFixed(4)} {balance.symbol}
                      </p>
                    )}
                  </div>

                  {/* Role Selection */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Select Your Role *
                    </label>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {roleOptions.map((role) => (
                        <div
                          key={role.value}
                          className={`p-3 border rounded-lg cursor-pointer transition-all duration-200 ${
                            selectedRole === role.value
                              ? 'border-red-500 bg-red-50'
                              : 'border-gray-300 hover:border-gray-400'
                          }`}
                          onClick={() => handleRoleSelection(role.value)}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-gray-800">{role.label}</span>
                            {selectedRole === role.value && (
                              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mt-1">{role.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Proof Section - Only shown when role is selected */}
                  {selectedRole && (
                    <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <h3 className="text-lg font-semibold text-blue-800 mb-3">Verification Proof</h3>
                      <p className="text-sm text-blue-700 mb-4">{currentProofPrompt}</p>
                      
                      {/* Proof Type Selection */}
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-blue-700 mb-2">
                          Proof Type *
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {(['text', 'link', 'file'] as const).map((type) => (
                            <button
                              key={type}
                              type="button"
                              className={`p-2 text-sm rounded border transition-all duration-200 ${
                                proofType === type
                                  ? 'bg-blue-100 border-blue-500 text-blue-700'
                                  : 'bg-white border-gray-300 text-gray-700 hover:border-gray-400'
                              }`}
                              onClick={() => setProofType(type)}
                            >
                              {type.charAt(0).toUpperCase() + type.slice(1)}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Proof Input based on type */}
                      <div className="space-y-4">
                        {proofType === 'text' && (
                          <div>
                            <label htmlFor="proofText" className="block text-sm font-medium text-blue-700 mb-2">
                              Proof Description *
                            </label>
                            <textarea
                              id="proofText"
                              rows={4}
                              className="w-full px-4 py-3 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 resize-none text-gray-700"
                              placeholder="Describe your proof in detail..."
                              value={proofText}
                              onChange={(e) => setProofText(e.target.value)}
                            />
                          </div>
                        )}

                        {proofType === 'link' && (
                          <div>
                            <label htmlFor="proofLink" className="block text-sm font-medium text-blue-700 mb-2">
                              Proof Link *
                            </label>
                            <input
                              type="url"
                              id="proofLink"
                              className="w-full px-4 py-3 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                              placeholder="https://example.com/proof"
                              value={proofLink}
                              onChange={(e) => setProofLink(e.target.value)}
                            />
                          </div>
                        )}

                        {proofType === 'file' && (
                          <div>
                            <label htmlFor="proofFile" className="block text-sm font-medium text-blue-700 mb-2">
                              Proof Document *
                            </label>
                            <input
                              type="file"
                              id="proofFile"
                              accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                              className="w-full px-4 py-3 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                              onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                            />
                            {proofFile && (
                              <p className="text-sm text-blue-600 mt-2">
                                Selected: {proofFile.name} ({(proofFile.size / 1024 / 1024).toFixed(2)} MB)
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Duration Selection */}
                  {selectedRole && (
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Verification Duration: {durationDays} days
                      </label>
                      <div className="space-y-2">
                        <input
                          type="range"
                          min="30"
                          max="365"
                          value={durationDays}
                          onChange={(e) => setDurationDays(parseInt(e.target.value))}
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600"
                        />
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>30 days</span>
                          <span>1 year</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="space-y-3">
                    <Button
                      size="lg"
                      variant="primary"
                      className="w-full justify-center"
                      onClick={handlePreviewVerification}
                      disabled={!!validationError || isSubmitting}
                    >
                      {isSubmitting ? 'Processing...' : 'Submit Verification'}
                    </Button>

                    <Button
                      size="md"
                      variant="outline"
                      className="w-full justify-center"
                      onClick={() => disconnect()}
                    >
                      Disconnect Wallet
                    </Button>
                  </div>

                  {submitError && (
                    <Alert type="error" title="Submission Error" message={submitError} />
                  )}
                </>
              )}

              <div className="mt-6 text-center">
                <p className="text-sm text-gray-600">
                  Already verified?{" "}
                  <Link href="/submit" className="text-red-600 hover:text-red-700 font-medium">
                    Submit a statement
                  </Link>
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  By verifying your role, you agree to our{" "}
                  <Link href="/terms" className="text-red-600 hover:underline">
                    Terms of Service
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      
      {/* Modals */}
      <ConfirmationModal />
      <SuccessOverlay />

      <style jsx global>{`
        @keyframes float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-10px) rotate(5deg); }
        }
        
        @keyframes pulse-soft {
          0%, 100% { opacity: 0.2; }
          50% { opacity: 0.3; }
        }
        
        .animate-pulse-soft {
          animation: pulse-soft 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};

export default LoginPage;