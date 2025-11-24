'use client';

import React, { useRef, useState, useEffect } from 'react';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { getIPFSUrl } from '@/lib/ipfs';
import { useGolemClient } from '@/hooks/useGolemClient';
// Update import path to new operations file
import { getStatementVerifications } from '@/lib/arkiv-operations'; 

const roleLabels = {
  politician: "Politician",
  organization: "Organization",
  dev: "Developer",
  citizen: "Citizen",
  activist: "Activist",
  journalist: "Journalist",
  ngo: "NGO",
  anonymous: "Anonymous"
};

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

const statusColors = {
  verified: "green",
  rejected: "red",
  pending: "yellow"
} as const;

interface StatementModalProps {
  statement: any;
  isOpen: boolean;
  onClose: () => void;
}

const StatementModal: React.FC<StatementModalProps> = ({ statement, isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [verifications, setVerifications] = useState<any[]>([]);
  const [loadingVerifications, setLoadingVerifications] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  // golemClient is the ArkivPublicClient (read)
  const { golemClient } = useGolemClient(); 
  
  // Load verifications when modal opens
  useEffect(() => {
    const loadVerifications = async () => {
      // golemClient (ArkivPublicClient) is used here
      if (isOpen && statement?.entityKey && golemClient) {
        setLoadingVerifications(true);
        try {
          const statementVerifications = await getStatementVerifications(golemClient, statement.entityKey);
          setVerifications(statementVerifications);
        } catch (error) {
          console.error('Error loading verifications:', error);
        } finally {
          setLoadingVerifications(false);
        }
      }
    };

    loadVerifications();  
  }, [isOpen, statement?.entityKey, golemClient]);

  if (!isOpen) return null;

  // Function to export statement as JSON
  const exportAsJSON = () => {
    const dataStr = JSON.stringify(statement, null, 2);
    const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`;
    
    const exportFileDefaultName = `statement-${statement.entityKey || Date.now()}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  // Function to copy statement content to clipboard
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  // Close modal when clicking outside
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  // Get current verification status from verifications
  const getCurrentVerificationStatus = () => {
    if (verifications.length === 0) return 'pending';
    
    // Get the most recent verification
    const latestVerification = verifications.reduce((latest, current) => {
      const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
      const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
      return currentTime > latestTime ? current : latest;
    });
    
    return latestVerification.metadata?.stringAnnotations?.status || 'pending';
  };

  const currentStatus = getCurrentVerificationStatus();

  return (
    <div 
      className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="max-w-4xl w-full max-h-[90vh] border-glow-2 rounded-2xl" ref={modalRef}>
        <div className="modal-content overflow-y-auto bg-white rounded-2xl shadow-elegant">
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl md:text-3xl font-bold text-black">Statement Details</h2>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200"
                aria-label="Close modal"
              >
                &times;
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-sm font-medium text-gray-500">Statement</h3>
                  <button
                    onClick={() => copyToClipboard(statement.content)}
                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center"
                  >
                    {copied ? 'Copied!' : 'Copy Text'}
                  </button>
                </div>
                <div className="max-h-40 overflow-y-auto bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-800 text-lg whitespace-pre-wrap">{statement.content}</p>
                </div>
              </div>

              <div>
                <p className="text-gray-800 text-m text-right px-10 italic">
                  - {statement.metadata.stringAnnotations.author || 'Anonymous'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Role</h3>
                  <Badge 
                    color={roleColors[statement.metadata.stringAnnotations.role as keyof typeof roleColors] as any || 'gray'}
                    className="text-xs"
                  >
                    {roleLabels[statement.metadata.stringAnnotations.role as keyof typeof roleLabels] || statement.metadata.stringAnnotations.role}
                  </Badge>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Expiry Date</h3>
                  <p className="text-gray-800">
                    {statement.metadata.numericAnnotations.expiry 
                      ? new Date(statement.metadata.numericAnnotations.expiry).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })
                      : 'No expiry'
                    }
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Submitted On</h3>
                  <p className="text-gray-800">
                    {statement.metadata.numericAnnotations.timestamp 
                      ? new Date(statement.metadata.numericAnnotations.timestamp).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : 'N/A'
                    }
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Verification Status</h3>
                  <Badge 
                    color={statusColors[currentStatus as keyof typeof statusColors] as any} 
                    className="text-xs"
                  >
                    {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
                  </Badge>
                </div>
              </div>

              {/* Verification History */}
              {verifications.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Verification History</h3>
                  <div className="bg-gray-50 rounded-lg p-4 max-h-32 overflow-y-auto">
                    {loadingVerifications ? (
                      <p className="text-gray-600 text-sm">Loading verification history...</p>
                    ) : (
                      verifications.map((verification, index) => (
                        <div key={verification.entityKey} className="mb-2 last:mb-0 pb-2 last:pb-0 border-b last:border-b-0 border-gray-200">
                          <div className="flex justify-between items-start">
                            <div>
                              <Badge 
                                color={statusColors[verification.metadata?.stringAnnotations?.status as keyof typeof statusColors] as any} 
                                className="text-xs mr-2"
                              >
                                {verification.metadata?.stringAnnotations?.status}
                              </Badge>
                              <span className="text-xs text-gray-600">
                                by {verification.metadata?.stringAnnotations?.verifier_addr?.substring(0, 8)}...
                              </span>
                            </div>
                            <span className="text-xs text-gray-500">
                              {verification.metadata?.numericAnnotations?.timestamp 
                                ? new Date(verification.metadata.numericAnnotations.timestamp).toLocaleDateString()
                                : 'N/A'
                              }
                            </span>
                          </div>
                          {verification.metadata?.stringAnnotations?.verification_reason && (
                            <p className="text-xs text-gray-700 mt-1">
                              {verification.metadata.stringAnnotations.verification_reason}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Submitter Address</h3>
                <div className="flex items-center gap-2">
                  <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg flex-1">
                    {statement.metadata.stringAnnotations.submitter_addr || statement.metadata.owner || 'N/A'}
                  </p>
                  <button
                    onClick={() => copyToClipboard(statement.metadata.stringAnnotations.submitter_addr || statement.metadata.owner || '')}
                    className="p-2 text-gray-500 hover:text-gray-700"
                    aria-label="Copy address"
                  >
                    ⎘
                  </button>
                </div>
              </div>

              {statement.metadata.stringAnnotations.ipfs_hash && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">IPFS Hash</h3>
                  <div className="flex items-center gap-2">
                    <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg flex-1">
                      {statement.metadata.stringAnnotations.ipfs_hash}
                    </p>
                    <button
                      onClick={() => window.open(getIPFSUrl(statement.metadata.stringAnnotations.ipfs_hash,statement.metadata.stringAnnotations.ipfs_hash), '_blank')}
                      className="p-2 text-gray-500 hover:text-gray-700"
                      aria-label="Copy IPFS hash"
                    >
                      ⎘
                    </button>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Entity Key</h3>
                <div className="flex items-center gap-2">
                  <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg flex-1">
                    {statement.entityKey}
                  </p>
                  <button
                    onClick={() => copyToClipboard(statement.entityKey)}
                    className="p-2 text-gray-500 hover:text-gray-700"
                    aria-label="Copy entity key"
                  >
                    ⎘
                  </button>
                </div>
              </div>

              <div className="pt-6 border-t border-gray-200 flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={exportAsJSON}
                  variant="outline"
                  className="flex-1 sm:flex-none"
                >
                  Export as JSON
                </Button>
                <Button
                  onClick={onClose}
                  variant="primary"
                  className="flex-1"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatementModal;