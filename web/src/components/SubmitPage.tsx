'use client';

import {
  uploadFileToIPFS,
  getIPFSUrl,
  MAX_IPFS_FILE_SIZE_BYTES,
} from '@/lib/ipfs';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAccount, useSwitchChain } from 'wagmi';
import { rabdi } from '@/lib/wagmi';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import FloatingParticles from '@/components/ui/FloatingParticles';
import { useGolemClient } from '@/hooks/useArkivClient';
import { submitStatement } from '@/lib/arkiv-operations';
import {
  MAX_EXPIRY_DAYS,
  VALID_ROLES,
  getRoleConfig,
  getRoleColor,
  getRoleLabel,
} from '@/lib/roles';
import { useVerificationStatus } from '@/hooks/useVerificationStatus';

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

const SubmitPage: React.FC = () => {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const { switchChain } = useSwitchChain();
  const {
    arkivWalletClient,
    loading: clientLoading,
    error: clientError,
    isWrongNetwork,
  } = useGolemClient();

  const {
    isVerified,
    userRole,
    isLoading: isCheckingVerification,
  } = useVerificationStatus();

  const [statement, setStatement] = useState('');
  const [author, setAuthor] = useState('');
  const [expiryDays, setExpiryDays] = useState(30);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const roleOptions = useMemo(
    () =>
      Object.values(VALID_ROLES).map((role) => ({
        value: role.id,
        label: role.label,
        minDays: Math.max(1, role.minExpiryDays),
      })),
    []
  );

  const minExpiryDays = useMemo(() => {
    if (!userRole) return 1;
    try {
      return Math.max(1, getRoleConfig(userRole).minExpiryDays);
    } catch {
      return 1;
    }
  }, [userRole]);

  useEffect(() => {
    if (userRole && expiryDays < minExpiryDays) {
      setExpiryDays(minExpiryDays);
    }
  }, [userRole, minExpiryDays, expiryDays]);

  const switchToNetwork = async (chainId: number) => {
    try {
      await switchChain({ chainId });
    } catch (error) {
      console.error('Failed to switch network:', error);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > MAX_IPFS_FILE_SIZE_BYTES) {
      setSubmitError('Selected file exceeds the 10 MB maximum limit.');
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }
    setSubmitError('');
    setSelectedFile(file);
  };

  const validationError = useMemo(() => {
    if (!isConnected || !address) return 'Please connect your wallet first';
    if (isWrongNetwork)
      return 'Please switch your wallet to Arkiv Rabdi Testnet first';
    if (!arkivWalletClient) return 'Please wait for blockchain connection';
    if (isCheckingVerification) return 'Checking verification status...';
    if (!isVerified)
      return 'You need to be verified to submit statements. Please complete verification first.';
    if (!author.trim()) return 'Please enter author name';
    if (!statement.trim()) return 'Please enter a statement';
    if (!userRole) return 'Unable to determine your verified role';
    if (expiryDays < minExpiryDays)
      return `Minimum ${minExpiryDays} days required for ${userRole} role`;
    if (expiryDays > MAX_EXPIRY_DAYS)
      return `Maximum ${MAX_EXPIRY_DAYS} days allowed on Arkiv Rabdi`;
    return null;
  }, [
    isConnected,
    address,
    isWrongNetwork,
    arkivWalletClient,
    isVerified,
    isCheckingVerification,
    author,
    statement,
    userRole,
    expiryDays,
    minExpiryDays,
  ]);

  const handlePreview = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!validationError) {
      setShowConfirmation(true);
    } else {
      setSubmitError(validationError);
    }
  };

  const handleSubmit = async () => {
    if (!arkivWalletClient || isWrongNetwork) {
      setShowConfirmation(false);
      setSubmitError('Please connect to Arkiv Rabdi Testnet before submitting.');
      setShowError(true);
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);

    try {
      let ipfsHash: string | undefined = undefined;
      if (selectedFile) {
        ipfsHash = await uploadFileToIPFS(selectedFile);
      }

      setShowConfirmation(false);

      await submitStatement(
        arkivWalletClient,
        statement.trim(),
        userRole,
        expiryDays,
        author.trim(),
        ipfsHash
      );

      if (ipfsHash) {
        console.log('File available at:', getIPFSUrl(ipfsHash, selectedFile?.name));
      }

      setShowSuccess(true);
      setStatement('');
      setAuthor('');
      setExpiryDays(minExpiryDays);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

      redirectTimerRef.current = setTimeout(() => {
        setShowSuccess(false);
        router.push('/public-directory');
      }, 2500);
    } catch (error) {
      setShowConfirmation(false);
      console.error('Submit error:', error);
      const errorMsg =
        error instanceof Error ? error.message : 'Failed to submit statement';
      setSubmitError(errorMsg);
      setShowError(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (clientLoading || isCheckingVerification) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto mb-4"></div>
            <p className="text-gray-600">
              {isCheckingVerification
                ? 'Checking verification status...'
                : 'Connecting to blockchain...'}
            </p>
          </div>
        </main>
      </div>
    );
  }

  if (clientError) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
        <Navigation />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center text-red-600 max-w-md mx-auto p-6">
            <h2 className="text-xl font-semibold mb-2">Connection Error</h2>
            <p className="mb-4">Error connecting to blockchain: {clientError}</p>
            <p className="text-sm">
              Please refresh the page and ensure MetaMask is connected
            </p>
          </div>
        </main>
      </div>
    );
  }

  const expiryPreviewDate = new Date();
  expiryPreviewDate.setDate(expiryPreviewDate.getDate() + expiryDays);
  const userRoleConfig = roleOptions.find((opt) => opt.value === userRole);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />

      <main className="flex-1 flex items-center justify-center relative overflow-hidden py-12">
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
            className="absolute inset-0 opacity-[0.2]"
            style={{
              backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                                linear-gradient(to bottom, gray 1px, transparent 1px)`,
              backgroundSize: '50px 50px',
            }}
          />

          <FloatingParticles count={15} colorClass="bg-red-400" />
        </div>

        <div className="flex items-center justify-center p-8 relative z-10 w-full max-w-2xl">
          <div className="w-full">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border-glow-2">
              <div className="backdrop-blur-sm rounded-2xl p-3 shadow-elegant mb-6">
                {isWrongNetwork && (
                  <Alert
                    type="warning"
                    title="Unsupported Network"
                    message="Your wallet is connected to an unsupported network. Switch to Arkiv Rabdi Testnet to submit statements."
                    action={{
                      label: 'Switch to Rabdi',
                      onClick: () => switchToNetwork(rabdi.id),
                    }}
                  />
                )}
                {!isConnected && (
                  <Alert
                    type="info"
                    title="Wallet Disconnected"
                    message="Connect your wallet to submit statements."
                  />
                )}
                {isConnected && !isVerified && !isCheckingVerification && (
                  <Alert
                    type="warning"
                    title="Verification Required"
                    message="You need to be verified before submitting statements. Please complete the verification process first."
                    action={{
                      label: 'Get Verified',
                      onClick: () => router.push('/login'),
                    }}
                  />
                )}
                {isVerified && userRole && (
                  <Alert
                    type="success"
                    title="Verified User"
                    message={`You are verified as: ${getRoleLabel(userRole)}`}
                  />
                )}
              </div>

              <div className="text-center mb-8">
                <h1 className="text-3xl md:text-4xl font-bold text-black mb-2">
                  Submit a Statement
                </h1>
                <div className="pt-6 border-t border-gray-200">
                  <p className="text-sm text-gray-600 text-center">
                    Add your commitment to the decentralized registry for political
                    transparency.
                  </p>
                  <p className="text-sm text-gray-600 text-center mt-1">
                    Submitted statements appear immediately in the Public Directory
                    with a Pending status until reviewed by community verifiers.
                  </p>
                </div>
              </div>

              <form onSubmit={handlePreview} className="space-y-6">
                <div>
                  <label
                    htmlFor="statement"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Your Statement
                  </label>
                  <textarea
                    id="statement"
                    rows={4}
                    className="text-gray-600 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 resize-none"
                    placeholder="Enter your political commitment or statement here..."
                    value={statement}
                    onChange={(e) => setStatement(e.target.value)}
                    required
                  />
                </div>

                <div className="mb-6">
                  <label
                    htmlFor="document"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Supporting Document (Optional, max 10 MB)
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="document"
                    accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg"
                    className="w-full text-gray-600 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                    onChange={handleFileChange}
                  />
                  {selectedFile && (
                    <p className="text-sm text-gray-600 mt-2">
                      Selected: {selectedFile.name} (
                      {(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>

                <div className="mb-8">
                  <div className="text-gray-600">
                    <label
                      htmlFor="author"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      Author Name
                    </label>
                    <input
                      id="author"
                      type="text"
                      className="text-gray-600 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200"
                      placeholder="Enter the author's name"
                      maxLength={120}
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {userRole && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Your Verified Role
                    </label>
                    <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <Badge color={getRoleColor(userRole)} className="text-sm">
                        {getRoleLabel(userRole)}
                      </Badge>
                      <span className="text-green-600 text-sm font-medium">
                        ✓ Verified
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Your role is fixed based on your verification status and
                      cannot be changed.
                    </p>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="expiry"
                    className="block text-sm font-medium text-gray-700 mb-2"
                  >
                    Expiry Period (Days){' '}
                    {minExpiryDays > 1 && (
                      <span className="text-red-600">- Min: {minExpiryDays}</span>
                    )}
                  </label>
                  <div className="flex items-center">
                    <input
                      type="range"
                      id="expiry"
                      min={minExpiryDays}
                      max={MAX_EXPIRY_DAYS}
                      value={expiryDays}
                      onChange={(e) => setExpiryDays(parseInt(e.target.value, 10))}
                      className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-red-600"
                    />
                    <span className="ml-4 text-lg font-semibold text-gray-800 min-w-[3rem]">
                      {expiryDays}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>
                      {minExpiryDays} day{minExpiryDays !== 1 ? 's' : ''}
                    </span>
                    <span>{MAX_EXPIRY_DAYS} days (max)</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  variant="primary"
                  className="w-full justify-center py-4 text-lg"
                  disabled={isSubmitting || !!validationError}
                >
                  {!isConnected
                    ? 'Connect Wallet First'
                    : isWrongNetwork
                    ? 'Switch to Arkiv Network'
                    : isCheckingVerification
                    ? 'Checking Verification...'
                    : !isVerified
                    ? 'Verification Required'
                    : clientLoading
                    ? 'Initializing...'
                    : isSubmitting
                    ? 'Processing...'
                    : 'Preview & Submit'}
                </Button>

                {submitError && (
                  <Alert
                    type="error"
                    title="Submission Error"
                    message={submitError}
                  />
                )}

                <div className="pt-6 border-t border-gray-200">
                  <p className="text-xs text-gray-500 text-center">
                    By submitting a statement, you agree to our{' '}
                    <Link href="/terms" className="text-red-600 hover:underline">
                      Terms of Service
                    </Link>{' '}
                    and confirm that your statement is truthful and verifiable.
                  </p>
                </div>

                <div className="pt-6 border-t border-gray-200">
                  <p className="text-xs text-gray-500 text-center">
                    Note: Statements have an expiration time and are not stored
                    forever. Once submitted, they are tamper-proof until they
                    expire.
                  </p>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      {/* Confirmation Modal */}
      {showConfirmation && (
        <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
          <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-elegant p-6 border-glow-2">
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl md:text-3xl font-bold text-black">
                Confirm Statement Submission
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

            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Statement
                </h3>
                <p className="text-gray-800 text-lg bg-gray-50 p-4 rounded-lg">
                  {statement}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Author
                </h3>
                <p className="text-gray-800 text-lg bg-gray-50 p-4 rounded-lg">
                  {author}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Your Verified Role
                  </h3>
                  <div className="flex items-center gap-2">
                    <Badge color={getRoleColor(userRole)} className="text-xs">
                      {userRoleConfig?.label || getRoleLabel(userRole)}
                    </Badge>
                    <span className="text-green-600 text-sm">✓ Verified</span>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Expiry Date
                  </h3>
                  <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">
                    {expiryPreviewDate.toLocaleDateString()} ({expiryDays} days)
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Submitter Address
                  </h3>
                  <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg">
                    {address}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Network
                  </h3>
                  <p className="text-gray-800 bg-gray-50 p-3 rounded-lg">
                    Arkiv Rabdi Testnet
                  </p>
                </div>
              </div>

              <div className="pt-6 border-t border-gray-200 flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={() => setShowConfirmation(false)}
                  variant="outline"
                  className="flex-1"
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  variant="primary"
                  className="flex-1"
                >
                  {isSubmitting ? 'Processing...' : 'Confirm & Submit'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Result Overlay */}
      {(showSuccess || showError) && (
        <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
          <div className="max-w-md w-full bg-white rounded-2xl shadow-elegant p-8 text-center border-glow-2">
            {showSuccess ? (
              <>
                <div className="text-6xl mb-6">✅</div>
                <h2 className="text-2xl md:text-3xl font-bold text-black mb-4">
                  Submission Successful!
                </h2>
                <p className="text-gray-600 mb-6">
                  Your statement has been successfully submitted to the
                  blockchain.
                </p>
                <div className="animate-pulse text-sm text-gray-500 mb-4">
                  Redirecting to Public Directory...
                </div>
                <Button
                  onClick={() => {
                    if (redirectTimerRef.current) {
                      clearTimeout(redirectTimerRef.current);
                    }
                    setShowSuccess(false);
                    router.push('/public-directory');
                  }}
                  variant="primary"
                >
                  View Public Directory
                </Button>
              </>
            ) : (
              <>
                <div className="text-6xl mb-6">❌</div>
                <h2 className="text-2xl md:text-3xl font-bold text-black mb-4">
                  Submission Failed
                </h2>
                <p className="text-gray-600 mb-4">{submitError}</p>
                <Button onClick={() => setShowError(false)} variant="primary">
                  Try Again
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SubmitPage;
