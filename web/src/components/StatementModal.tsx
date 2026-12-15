'use client';

import React, { useRef, useState, useEffect } from 'react';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { getIPFSUrl } from '@/lib/ipfs';
import { useGolemClient } from '@/hooks/useArkivClient';
import { ArkivEntity, getStatementVerifications } from '@/lib/arkiv-operations';
import { getRoleColor, getRoleLabel } from '@/lib/roles';

const statusColors = {
  verified: 'green',
  rejected: 'red',
  pending: 'yellow',
} as const;

interface StatementModalProps {
  statement: ArkivEntity | null;
  isOpen: boolean;
  onClose: () => void;
}

type CopiedField = 'content' | 'address' | 'ipfs' | 'entityKey' | null;

const StatementModal: React.FC<StatementModalProps> = ({
  statement,
  isOpen,
  onClose,
}) => {
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const [verifications, setVerifications] = useState<ArkivEntity[]>([]);
  const [loadingVerifications, setLoadingVerifications] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const { golemClient } = useGolemClient();

  useEffect(() => {
    let cancelled = false;
    setVerifications([]);

    const loadVerifications = async () => {
      if (isOpen && statement?.entityKey && golemClient) {
        setLoadingVerifications(true);
        try {
          const statementVerifications = await getStatementVerifications(
            golemClient,
            statement.entityKey
          );
          if (!cancelled) {
            setVerifications(statementVerifications);
          }
        } catch (error) {
          console.error('Error loading verifications:', error);
        } finally {
          if (!cancelled) {
            setLoadingVerifications(false);
          }
        }
      }
    };

    loadVerifications();

    return () => {
      cancelled = true;
    };
  }, [isOpen, statement?.entityKey, golemClient]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !statement) return null;

  const exportAsJSON = () => {
    const dataStr = JSON.stringify(statement, null, 2);
    const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`;
    const exportFileDefaultName = `statement-${statement.entityKey || Date.now()}.json`;

    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const copyToClipboard = async (text: string, field: Exclude<CopiedField, null>) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((prev) => (prev === field ? null : prev));
      }, 2000);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
      onClose();
    }
  };

  const getCurrentVerificationStatus = (): 'verified' | 'rejected' | 'pending' => {
    if (verifications.length > 0) {
      const latestVerification = verifications.reduce((latest, current) => {
        const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
        const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
        return currentTime > latestTime ? current : latest;
      });

      const status = latestVerification.metadata?.stringAnnotations?.status;
      if (status === 'verified' || status === 'rejected') return status;
      return 'pending';
    }

    const fallbackStatus = statement.metadata?.stringAnnotations?.verification_status;
    if (fallbackStatus === 'verified' || fallbackStatus === 'rejected') {
      return fallbackStatus;
    }
    return 'pending';
  };

  const currentStatus = getCurrentVerificationStatus();
  const role = statement.metadata?.stringAnnotations?.role;
  const ipfsHash = statement.metadata?.stringAnnotations?.ipfs_hash;
  const submitterAddr =
    statement.metadata?.stringAnnotations?.submitter_addr ||
    statement.metadata?.owner ||
    'N/A';

  return (
    <div
      className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-label="Statement Details"
    >
      <div
        className="max-w-4xl w-full max-h-[90vh] border-glow-2 rounded-2xl"
        ref={modalRef}
      >
        <div className="modal-content overflow-y-auto max-h-[88vh] bg-white rounded-2xl shadow-elegant">
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl md:text-3xl font-bold text-black">
                Statement Details
              </h2>
              <button
                type="button"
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
                    type="button"
                    onClick={() => copyToClipboard(statement.content, 'content')}
                    className="text-xs text-blue-600 hover:text-blue-800 flex items-center"
                  >
                    {copiedField === 'content' ? 'Copied!' : 'Copy Text'}
                  </button>
                </div>
                <div className="max-h-40 overflow-y-auto bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-800 text-lg whitespace-pre-wrap">
                    {statement.content}
                  </p>
                </div>
              </div>

              <div>
                <p className="text-gray-800 text-base text-right px-10 italic">
                  - {statement.metadata?.stringAnnotations?.author || 'Anonymous'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Role</h3>
                  <Badge color={getRoleColor(role)} className="text-xs">
                    {getRoleLabel(role)}
                  </Badge>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Expiry Date
                  </h3>
                  <p className="text-gray-800">
                    {statement.metadata?.numericAnnotations?.expiry
                      ? new Date(
                          statement.metadata.numericAnnotations.expiry
                        ).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })
                      : 'No expiry'}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Submitted On
                  </h3>
                  <p className="text-gray-800">
                    {statement.metadata?.numericAnnotations?.timestamp
                      ? new Date(
                          statement.metadata.numericAnnotations.timestamp
                        ).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'N/A'}
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Verification Status
                  </h3>
                  <Badge color={statusColors[currentStatus]} className="text-xs">
                    {currentStatus.charAt(0).toUpperCase() + currentStatus.slice(1)}
                  </Badge>
                </div>
              </div>

              {(loadingVerifications || verifications.length > 0) && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Verification History
                  </h3>
                  <div className="bg-gray-50 rounded-lg p-4 max-h-32 overflow-y-auto">
                    {loadingVerifications ? (
                      <p className="text-gray-600 text-sm">
                        Loading verification history...
                      </p>
                    ) : (
                      verifications.map((verification) => {
                        const vStatus =
                          (verification.metadata?.stringAnnotations?.status as
                            | 'verified'
                            | 'rejected'
                            | 'pending') || 'pending';
                        return (
                          <div
                            key={verification.entityKey}
                            className="mb-2 last:mb-0 pb-2 last:pb-0 border-b last:border-b-0 border-gray-200"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <Badge
                                  color={statusColors[vStatus] || 'yellow'}
                                  className="text-xs mr-2"
                                >
                                  {vStatus}
                                </Badge>
                                <span className="text-xs text-gray-600">
                                  by{' '}
                                  {verification.metadata?.stringAnnotations?.verifier_addr?.substring(
                                    0,
                                    8
                                  )}
                                  ...
                                </span>
                              </div>
                              <span className="text-xs text-gray-500">
                                {verification.metadata?.numericAnnotations?.timestamp
                                  ? new Date(
                                      verification.metadata.numericAnnotations.timestamp
                                    ).toLocaleDateString()
                                  : 'N/A'}
                              </span>
                            </div>
                            {verification.metadata?.stringAnnotations
                              ?.verification_reason && (
                              <p className="text-xs text-gray-700 mt-1">
                                {
                                  verification.metadata.stringAnnotations
                                    .verification_reason
                                }
                              </p>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Submitter Address
                </h3>
                <div className="flex items-center gap-2">
                  <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg flex-1">
                    {submitterAddr}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(submitterAddr, 'address')}
                    className="p-2 text-gray-500 hover:text-gray-700 text-sm"
                    aria-label="Copy address"
                  >
                    {copiedField === 'address' ? '✓' : '⎘'}
                  </button>
                </div>
              </div>

              {ipfsHash && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">
                    Supporting Document (IPFS)
                  </h3>
                  <div className="flex items-center gap-2">
                    <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg flex-1">
                      {ipfsHash}
                    </p>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(ipfsHash, 'ipfs')}
                      className="p-2 text-gray-500 hover:text-gray-700 text-sm"
                      aria-label="Copy IPFS hash"
                    >
                      {copiedField === 'ipfs' ? '✓' : '⎘'}
                    </button>
                    <a
                      href={getIPFSUrl(ipfsHash)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 text-xs font-medium text-blue-600 hover:text-blue-800 bg-blue-50 rounded-lg border border-blue-200 whitespace-nowrap"
                    >
                      Open ↗
                    </a>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">
                  Entity Key
                </h3>
                <div className="flex items-center gap-2">
                  <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg flex-1">
                    {statement.entityKey}
                  </p>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(statement.entityKey, 'entityKey')}
                    className="p-2 text-gray-500 hover:text-gray-700 text-sm"
                    aria-label="Copy entity key"
                  >
                    {copiedField === 'entityKey' ? '✓' : '⎘'}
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
                <Button onClick={onClose} variant="primary" className="flex-1">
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
