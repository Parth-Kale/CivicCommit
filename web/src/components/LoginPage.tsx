'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useAccount,
  useConnect,
  useDisconnect,
  useBalance,
  useSwitchChain,
} from 'wagmi';
import { uploadFileToIPFS, MAX_IPFS_FILE_SIZE_BYTES } from '@/lib/ipfs';
import Button from '@/components/ui/Button';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Badge from '@/components/ui/Badge';
import FloatingParticles from '@/components/ui/FloatingParticles';
import { useGolemClient } from '@/hooks/useArkivClient';
import { submitVerificationQuery } from '@/lib/arkiv-operations';
import { MAX_EXPIRY_DAYS, VALID_ROLES, getRoleColor } from '@/lib/roles';
import { rabdi } from '@/lib/wagmi';

const proofPrompts: Record<string, string> = {
  politician:
    'Provide official documentation proving your political position (e.g., government ID, official website link, or election certificate)',
  organization:
    'Provide business registration documents or official organization verification',
  dev: 'Provide GitHub profile, portfolio, or other developer credentials',
  citizen:
    'Optional: Provide any identification or community involvement proof',
  activist:
    'Provide evidence of activism work (e.g., organization membership, event participation, social media)',
  journalist:
    'Provide press credentials, publication links, or media affiliation proof',
  anonymous:
    'Provide a brief statement of purpose or pseudonymous affiliation note (no personal identity required)',
};

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface AlertProps {
  type: 'warning' | 'info' | 'success' | 'error';
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
  secondaryAction?: { label: string; onClick: () => void };
}

const Alert: React.FC<AlertProps> = ({
  type,
  title,
  message,
  action,
  secondaryAction,
}) => {
  const styles = {
    warning: {
      bg: 'bg-orange-50',
      border: 'border-orange-200',
      text: 'text-orange-800',
      icon: 'text-orange-400',
    },
    info: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-800',
      icon: 'text-blue-400',
    },
    success: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      text: 'text-green-800',
      icon: 'text-green-400',
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-800',
      icon: 'text-red-400',
    },
  };
  const style = styles[type];

  const icons = {
    warning:
      'M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z',
    info: 'M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z',
    success:
      'M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z',
    error:
      'M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z',
  };

  return (
    <div className={`mt-4 p-4 ${style.bg} border ${style.border} rounded-lg`}>
      <div className="flex">
        <div className="flex-shrink-0">
          <svg
            className={`h-5 w-5 ${style.icon}`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path fillRule="evenodd" d={icons[type]} clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3 flex-1">
          <p className={`text-sm font-medium ${style.text} mb-2`}>{title}</p>
          <p className={`text-sm ${style.text}`}>{message}</p>
          {(action || secondaryAction) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {action && (
                <Button onClick={action.onClick} variant="secondary" size="sm">
                  {action.label}
                </Button>
              )}
              {secondaryAction && (
                <Button
                  onClick={secondaryAction.onClick}
                  variant="outline"
                  size="sm"
                >
                  {secondaryAction.label}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const LoginPage: React.FC = () => {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { connect, connectors, error: connectError, isPending } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain } = useSwitchChain();
  const { data: balance } = useBalance({ address });
  const { arkivWalletClient, isWrongNetwork } = useGolemClient();

  const [selectedRole, setSelectedRole] = useState('');
  const [durationDays, setDurationDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const [proofText, setProofText] = useState('');
  const [proofLink, setProofLink] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofType, setProofType] = useState<'text' | 'link' | 'file'>('text');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const metaMaskConnector = connectors[0];

  const roleOptions = useMemo(
    () =>
      Object.values(VALID_ROLES).map((role) => ({
        value: role.id,
        label: role.label,
        description: role.description,
      })),
    []
  );

  const currentProofPrompt = useMemo(() => {
    return (
      proofPrompts[selectedRole] ||
      'Provide supporting documentation for your role verification'
    );
  }, [selectedRole]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > MAX_IPFS_FILE_SIZE_BYTES) {
      setSubmitError('Selected proof file exceeds the 10 MB maximum limit.');
      setProofFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }
    setSubmitError('');
    setProofFile(file);
  };

  const validationError = useMemo(() => {
    if (!isConnected || !address) return 'Please connect your wallet first';
    if (isWrongNetwork)
      return 'Please switch your wallet to Arkiv Rabdi Testnet first';
    if (!arkivWalletClient) return 'Please wait for blockchain connection';
    if (!selectedRole) return 'Please select your role';
    if (durationDays < 30 || durationDays > MAX_EXPIRY_DAYS)
      return `Duration must be between 30 and ${MAX_EXPIRY_DAYS} days`;

    if (proofType === 'text' && !proofText.trim())
      return 'Please provide proof description';
    if (proofType === 'link') {
      if (!proofLink.trim()) return 'Please provide a valid link';
      if (!isValidHttpUrl(proofLink))
        return 'Proof link must be a valid http:// or https:// URL';
    }
    if (proofType === 'file' && !proofFile)
      return 'Please upload a proof file';

    return null;
  }, [
    isConnected,
    address,
    isWrongNetwork,
    arkivWalletClient,
    selectedRole,
    durationDays,
    proofType,
    proofText,
    proofLink,
    proofFile,
  ]);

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
    if (!arkivWalletClient || !address || isWrongNetwork) {
      setShowConfirmation(false);
      setSubmitError('Please connect to Arkiv Rabdi Testnet before submitting.');
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);

    let proofIpfsHash: string | undefined = undefined;
    let proofContent = '';

    try {
      if (proofType === 'file' && proofFile) {
        proofIpfsHash = await uploadFileToIPFS(proofFile);
        proofContent = `File uploaded: ${proofFile.name}`;
      } else if (proofType === 'link') {
        proofContent = `Verification link: ${proofLink.trim()}`;
      } else if (proofType === 'text') {
        proofContent = proofText;
      }

      setShowConfirmation(false);

      await submitVerificationQuery(
        arkivWalletClient,
        address,
        selectedRole,
        durationDays,
        proofContent,
        proofIpfsHash
      );

      setShowSuccess(true);
      setSelectedRole('');
      setDurationDays(30);
      setProofText('');
      setProofLink('');
      setProofFile(null);
      setProofType('text');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      redirectTimerRef.current = setTimeout(() => {
        setShowSuccess(false);
        router.push('/profile');
      }, 2500);
    } catch (error) {
      setShowConfirmation(false);
      console.error('Verification submission error:', error);
      const errorMsg =
        error instanceof Error
          ? error.message
          : 'Failed to submit verification query';
      setSubmitError(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmationExpiryDate = new Date();
  confirmationExpiryDate.setDate(confirmationExpiryDate.getDate() + durationDays);
  const selectedRoleConfig = roleOptions.find(
    (opt) => opt.value === selectedRole
  );

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />

      <main className="flex-1 flex flex-col lg:flex-row items-center justify-center relative overflow-hidden py-12">
        <div className="absolute inset-0 z-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-red-100 opacity-20 animate-pulse-soft"></div>
          <div
            className="absolute bottom-1/3 right-1/3 w-48 h-48 rounded-full bg-red-200 opacity-15 animate-pulse-soft"
            style={{ animationDelay: '1s' }}
          ></div>
          <div
            className="absolute top-1/3 right-1/4 w-32 h-32 rounded-full bg-red-300 opacity-10 animate-pulse-soft"
            style={{ animationDelay: '2s' }}
          ></div>

          <div
            className="absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                                linear-gradient(to bottom, gray 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
            }}
          />

          <FloatingParticles count={15} colorClass="bg-red-400" />
        </div>

        <div className="flex-1 flex items-center justify-center p-8 relative z-10">
          <div className="max-w-2xl w-full space-y-6 slide-up">
            <div className="text-center">
              <h1 className="text-4xl md:text-5xl font-bold text-black mb-4">
                {isConnected ? 'Role Verification' : 'Welcome to CivicCommit'}
              </h1>
              <p className="text-lg text-gray-600 mb-8">
                {isConnected
                  ? 'Verify your role to submit statements on the platform.'
                  : 'Connect your wallet and verify your role to get started.'}
              </p>
            </div>

            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow">
              {!isConnected ? (
                <>
                  <Button
                    size="lg"
                    variant="primary"
                    className="w-full justify-center py-6 text-lg shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300"
                    onClick={() =>
                      metaMaskConnector && connect({ connector: metaMaskConnector })
                    }
                    disabled={isPending || !metaMaskConnector}
                  >
                    {isPending ? (
                      <span className="flex items-center">
                        <svg
                          className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          ></circle>
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          ></path>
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
                    <Alert
                      type="error"
                      title="Connection Error"
                      message={connectError.message}
                    />
                  )}
                </>
              ) : (
                <>
                  {isWrongNetwork && (
                    <div className="mb-6">
                      <Alert
                        type="warning"
                        title="Unsupported Network"
                        message="Switch your wallet to Arkiv Rabdi Testnet to submit a verification request."
                        action={{
                          label: 'Switch to Rabdi',
                          onClick: () => switchChain({ chainId: rabdi.id }),
                        }}
                      />
                    </div>
                  )}

                  {/* Wallet Info */}
                  <div className="bg-gray-50 rounded-lg p-4 mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-gray-600">
                        Connected Wallet
                      </span>
                      <Badge color="green" className="text-xs">
                        Connected
                      </Badge>
                    </div>
                    <p className="font-mono text-sm text-black break-all mb-2">
                      {address?.substring(0, 10)}...
                      {address?.substring(address.length - 8)}
                    </p>
                    {balance && (
                      <p className="text-sm text-gray-600">
                        Balance: {parseFloat(balance.formatted).toFixed(4)}{' '}
                        {balance.symbol}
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
                            <span className="font-medium text-gray-800">
                              {role.label}
                            </span>
                            {selectedRole === role.value && (
                              <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                            )}
                          </div>
                          <p className="text-sm text-gray-600 mt-1">
                            {role.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Proof Section */}
                  {selectedRole && (
                    <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <h3 className="text-lg font-semibold text-blue-800 mb-3">
                        Verification Proof
                      </h3>
                      <p className="text-sm text-blue-700 mb-4">
                        {currentProofPrompt}
                      </p>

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

                      <div className="space-y-4">
                        {proofType === 'text' && (
                          <div>
                            <label
                              htmlFor="proofText"
                              className="block text-sm font-medium text-blue-700 mb-2"
                            >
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
                            <label
                              htmlFor="proofLink"
                              className="block text-sm font-medium text-blue-700 mb-2"
                            >
                              Proof Link *
                            </label>
                            <input
                              type="url"
                              id="proofLink"
                              className="w-full px-4 py-3 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-700"
                              placeholder="https://example.com/proof"
                              value={proofLink}
                              onChange={(e) => setProofLink(e.target.value)}
                            />
                          </div>
                        )}

                        {proofType === 'file' && (
                          <div>
                            <label
                              htmlFor="proofFile"
                              className="block text-sm font-medium text-blue-700 mb-2"
                            >
                              Proof Document * (max 10 MB)
                            </label>
                            <input
                              ref={fileInputRef}
                              type="file"
                              id="proofFile"
                              accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                              className="w-full px-4 py-3 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 text-gray-700"
                              onChange={handleFileChange}
                            />
                            {proofFile && (
                              <p className="text-sm text-blue-600 mt-2">
                                Selected: {proofFile.name} (
                                {(proofFile.size / 1024 / 1024).toFixed(2)} MB)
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
                          max={MAX_EXPIRY_DAYS}
                          value={durationDays}
                          onChange={(e) =>
                            setDurationDays(parseInt(e.target.value, 10))
                          }
                          className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600"
                        />
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>30 days</span>
                          <span>{MAX_EXPIRY_DAYS} days (max)</span>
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
                      {isWrongNetwork
                        ? 'Switch to Arkiv Network'
                        : isSubmitting
                        ? 'Processing...'
                        : 'Submit Verification'}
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
                    <Alert
                      type="error"
                      title="Submission Error"
                      message={submitError}
                    />
                  )}
                </>
              )}

              <div className="mt-6 text-center">
                <p className="text-sm text-gray-600">
                  Already verified?{' '}
                  <Link
                    href="/submit"
                    className="text-red-600 hover:text-red-700 font-medium"
                  >
                    Submit a statement
                  </Link>
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-gray-200">
                <p className="text-xs text-gray-500 text-center">
                  By verifying your role, you agree to our{' '}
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

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
          <div className="max-w-md w-full max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-elegant p-6 border-glow-2">
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl font-bold text-black">
                Confirm Role Verification
              </h2>
              <button
                type="button"
                onClick={() => !isSubmitting && setShowConfirmation(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200"
                disabled={isSubmitting}
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Wallet Address
                </h3>
                <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg">
                  {address}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Selected Role
                </h3>
                <div className="flex items-center gap-3 bg-gray-50 p-3 rounded-lg">
                  <Badge color={getRoleColor(selectedRole)} className="text-xs">
                    {selectedRoleConfig?.label || selectedRole}
                  </Badge>
                  <span className="text-gray-800 text-sm">
                    {selectedRoleConfig?.description}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Verification Period
                </h3>
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">
                  {confirmationExpiryDate.toLocaleDateString()} ({durationDays}{' '}
                  days)
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Proof Type
                </h3>
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg capitalize">
                  {proofType}
                </p>
              </div>

              {proofType === 'text' && proofText && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Proof Description
                  </h3>
                  <p className="text-gray-800 text-sm bg-gray-50 p-3 rounded-lg">
                    {proofText}
                  </p>
                </div>
              )}

              {proofType === 'link' && proofLink && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Proof Link
                  </h3>
                  <p className="text-gray-800 text-sm bg-gray-50 p-3 rounded-lg break-all">
                    {proofLink}
                  </p>
                </div>
              )}

              {proofType === 'file' && proofFile && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Proof File
                  </h3>
                  <p className="text-gray-800 text-sm bg-gray-50 p-3 rounded-lg">
                    {proofFile.name} ({(proofFile.size / 1024 / 1024).toFixed(2)}{' '}
                    MB)
                  </p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Network
                </h3>
                <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">
                  Arkiv Rabdi Testnet
                </p>
              </div>

              <div className="pt-4 border-t border-gray-200 flex gap-3">
                <Button
                  onClick={() => setShowConfirmation(false)}
                  variant="outline"
                  className="flex-1"
                  disabled={isSubmitting}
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
      )}

      {/* Success Overlay */}
      {showSuccess && (
        <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-elegant p-8 text-center border-glow-2">
            <div className="text-6xl mb-6">✅</div>
            <h2 className="text-2xl font-bold text-black mb-4">
              Verification Submitted!
            </h2>
            <p className="text-gray-600 mb-6">
              Your role verification request has been submitted to the
              blockchain. Please wait for verification approval.
            </p>
            <div className="animate-pulse text-sm text-gray-500 mb-4">
              Redirecting to your Profile...
            </div>
            <Button
              onClick={() => {
                if (redirectTimerRef.current) {
                  clearTimeout(redirectTimerRef.current);
                }
                setShowSuccess(false);
                router.push('/profile');
              }}
              variant="primary"
            >
              Go to Profile
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
