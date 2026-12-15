'use client';

import React, { useState } from 'react';
import { useAccount } from 'wagmi';
import { useVerificationStatus } from '@/hooks/useVerificationStatus';
import { useUserStatements } from '@/hooks/useUserStatements';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import StatementModal from '@/components/StatementModal';
import Link from 'next/link';
import { ArkivEntity } from '@/lib/arkiv-operations';
import { getRoleColor, getRoleLabel } from '@/lib/roles';

export default function ProfilePage() {
  const { address, isConnected } = useAccount();
  const {
    isVerified,
    userRole,
    isLoading: verificationLoading,
  } = useVerificationStatus();
  const { userStatements, loading: statementsLoading, error } =
    useUserStatements();

  const [selectedStatement, setSelectedStatement] = useState<ArkivEntity | null>(
    null
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = (statement: ArkivEntity) => {
    setSelectedStatement(statement);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedStatement(null);
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
        <Navigation />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Connect Your Wallet
            </h2>
            <p className="text-gray-600 mb-6">
              Please connect your wallet to view your profile.
            </p>
            <div className="flex justify-center gap-3">
              <Link href="/login">
                <Button variant="primary">Connect / Verify</Button>
              </Link>
              <Link href="/">
                <Button variant="outline">Go Home</Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#F6F6F6] to-white">
      <Navigation />

      <main className="flex-1 relative overflow-hidden py-12">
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
        </div>

        <div className="container mx-auto px-4 relative z-10 max-w-4xl">
          <div className="text-center mb-8">
            <h1 className="text-4xl md:text-5xl font-bold text-black mb-2">
              My Profile
            </h1>
            <p className="text-lg text-gray-600">
              View your verification status and submitted statements
            </p>
          </div>

          {/* User Info Card */}
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border-glow-2 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                  Verification Status
                </h3>
                {verificationLoading ? (
                  <div className="animate-pulse bg-gray-200 h-12 rounded-lg"></div>
                ) : isVerified ? (
                  <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <Badge color={getRoleColor(userRole)} className="text-sm">
                      {getRoleLabel(userRole)}
                    </Badge>
                    <span className="text-green-600 text-sm font-medium">
                      ✓ Verified
                    </span>
                  </div>
                ) : (
                  <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-yellow-800 text-sm">Not verified</p>
                    <Link href="/login">
                      <Button variant="primary" size="sm" className="mt-2">
                        Get Verified
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* My Statements Section */}
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-elegant border-glow-2 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">My Statements</h2>
              <p className="text-gray-600 mt-1">
                {statementsLoading
                  ? 'Loading...'
                  : `${userStatements.length} statement${userStatements.length !== 1 ? 's' : ''} submitted`}
              </p>
            </div>

            {statementsLoading ? (
              <div className="p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading your statements...</p>
              </div>
            ) : error ? (
              <div className="p-6 text-center text-red-600">
                <p>Error loading statements: {error}</p>
              </div>
            ) : userStatements.length === 0 ? (
              <div className="p-8 text-center">
                <div className="text-gray-400 text-6xl mb-4">📝</div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No statements yet
                </h3>
                <p className="text-gray-500 mb-4">
                  You haven&apos;t submitted any statements yet.
                </p>
                <Link href="/submit">
                  <Button variant="primary">Submit Your First Statement</Button>
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-[#CECECE] border-b border-black">
                    <tr>
                      <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                        Statement
                      </th>
                      <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                        Submitted
                      </th>
                      <th className="px-6 py-4 text-left text-base font-semibold text-black/80 uppercase tracking-wider">
                        Expiry
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {userStatements.map((statement, index) => {
                      const status =
                        statement.metadata?.stringAnnotations
                          ?.verification_status || 'pending';
                      return (
                        <tr
                          key={statement.entityKey}
                          className={`cursor-pointer transition-all duration-150 group ${
                            index % 2 === 0 ? 'bg-white' : 'bg-[#EEEEEE]'
                          } hover:bg-[#BA0C0C] border-b border-black/50`}
                          onClick={() => openModal(statement)}
                        >
                          <td className="px-6 py-4 text-base text-black/80 max-w-md">
                            <p className="line-clamp-2 group-hover:text-white transition-colors duration-300">
                              {statement.content}
                            </p>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <Badge
                              color={
                                status === 'verified'
                                  ? 'green'
                                  : status === 'rejected'
                                  ? 'red'
                                  : 'yellow'
                              }
                            >
                              {status}
                            </Badge>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-black/60 group-hover:text-white">
                            {statement.metadata?.numericAnnotations?.timestamp
                              ? new Date(
                                  statement.metadata.numericAnnotations.timestamp
                                ).toLocaleDateString()
                              : 'Unknown'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-black/60 group-hover:text-white">
                            {statement.metadata?.numericAnnotations?.expiry
                              ? new Date(
                                  statement.metadata.numericAnnotations.expiry
                                ).toLocaleDateString()
                              : 'No expiry'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="mt-6 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/submit" className="flex-1">
              <Button variant="primary" className="w-full justify-center">
                Submit New Statement
              </Button>
            </Link>
            <Link href="/public-directory" className="flex-1">
              <Button variant="outline" className="w-full justify-center">
                View Public Directory
              </Button>
            </Link>
          </div>
        </div>
      </main>

      <StatementModal
        statement={selectedStatement}
        isOpen={isModalOpen}
        onClose={closeModal}
      />

      <Footer />
    </div>
  );
}
