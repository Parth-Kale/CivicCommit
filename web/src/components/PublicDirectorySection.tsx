'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { useGolemClient } from '@/hooks/useArkivClient';
import {
  ArkivEntity,
  buildStatementVerificationStatusMap,
  getAllStatementVerifications,
  getAuthorizedStatementVerifiers,
  getProjectEntities,
} from '@/lib/arkiv-operations';
import { getRoleColor, getRoleLabel } from '@/lib/roles';

interface DirectoryPreviewEntry extends ArkivEntity {
  verificationStatus: 'verified' | 'rejected' | 'pending';
}

const PublicDirectorySection: React.FC = () => {
  const { golemClient } = useGolemClient();
  const [recentStatements, setRecentStatements] = useState<DirectoryPreviewEntry[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    verified: 0,
    pending: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadPreview = async () => {
      if (!golemClient) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const [rawStatements, allVerifications, allowedVerifiers] =
          await Promise.all([
            getProjectEntities(golemClient, 'CivicCommit', 'statement'),
            getAllStatementVerifications(golemClient),
            getAuthorizedStatementVerifiers(golemClient),
          ]);

        if (cancelled) return;

        const statusMap = buildStatementVerificationStatusMap(
          allVerifications,
          allowedVerifiers
        );

        const enriched: DirectoryPreviewEntry[] = rawStatements
          .map((stmt) => ({
            ...stmt,
            verificationStatus: statusMap.get(stmt.entityKey) || 'pending',
          }))
          .sort(
            (a, b) =>
              (b.metadata?.numericAnnotations?.timestamp || 0) -
              (a.metadata?.numericAnnotations?.timestamp || 0)
          );

        const verified = enriched.filter(
          (s) => s.verificationStatus === 'verified'
        ).length;
        const pending = enriched.filter(
          (s) => s.verificationStatus === 'pending'
        ).length;
        const rejected = enriched.filter(
          (s) => s.verificationStatus === 'rejected'
        ).length;

        setStats({
          total: enriched.length,
          verified,
          pending,
          rejected,
        });
        setRecentStatements(enriched.slice(0, 5));
      } catch (err) {
        console.error('Failed to load live commitments:', err);
        if (!cancelled) {
          setError('Unable to reach the Arkiv network right now.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadPreview();

    return () => {
      cancelled = true;
    };
  }, [golemClient]);

  return (
    <section
      className="w-full py-20 bg-gradient-to-b from-[#EEEEEE] to-gray-100 shadow-inset-1"
      id="PublicDirectorySection"
    >
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center mb-16 fade-in">
          <h2 className="text-4xl md:text-5xl font-bold text-black">
            Live Commitments from the CivicCommit Network
          </h2>
          <p className="text-lg text-gray-600 mt-4 max-w-3xl mx-auto">
            Browse real on-chain political commitments directly from the Arkiv network. Anyone can read the public directory; connect your wallet to submit statements or participate in verification.
          </p>
        </div>

        {/* Live Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12 fade-in">
          <div className="bg-white rounded-xl p-6 text-center shadow-elegant border-glow">
            <div className="text-2xl md:text-3xl font-bold text-black">
              {loading ? '—' : stats.total}
            </div>
            <div className="text-sm text-gray-600 mt-2">Total Promises</div>
          </div>
          <div className="bg-white rounded-xl p-6 text-center shadow-elegant border-glow">
            <div className="text-2xl md:text-3xl font-bold text-green-600">
              {loading ? '—' : stats.verified}
            </div>
            <div className="text-sm text-gray-600 mt-2">Verified</div>
          </div>
          <div className="bg-white rounded-xl p-6 text-center shadow-elegant border-glow">
            <div className="text-2xl md:text-3xl font-bold text-yellow-600">
              {loading ? '—' : stats.pending}
            </div>
            <div className="text-sm text-gray-600 mt-2">Pending</div>
          </div>
          <div className="bg-white rounded-xl p-6 text-center shadow-elegant border-glow">
            <div className="text-2xl md:text-3xl font-bold text-red-600">
              {loading ? '—' : stats.rejected}
            </div>
            <div className="text-sm text-gray-600 mt-2">Rejected</div>
          </div>
        </div>

        {/* Live Directory List */}
        <div className="bg-white rounded-2xl shadow-elegant p-8 space-y-6 border-glow mb-8">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-bold text-black">
              Recently Added Promises
            </h3>
            <div className="text-sm text-gray-600">
              {loading
                ? 'Syncing with Arkiv...'
                : `Showing ${recentStatements.length} of ${stats.total} promises`}
            </div>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-24 bg-gray-100 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : error ? (
            <div className="text-center py-8 text-gray-600">
              <p className="mb-2">{error}</p>
              <Link
                href="/public-directory"
                className="text-red-600 hover:underline font-medium"
              >
                Open Public Directory →
              </Link>
            </div>
          ) : recentStatements.length === 0 ? (
            <div className="text-center py-8 text-gray-600">
              <p className="mb-4">No commitments recorded on this network yet.</p>
              <Link href="/submit">
                <Button variant="primary" size="sm">
                  Submit the First Statement
                </Button>
              </Link>
            </div>
          ) : (
            recentStatements.map((entry, index) => {
              const role = entry.metadata?.stringAnnotations?.role;
              const author =
                entry.metadata?.stringAnnotations?.author || 'Anonymous';
              const expiry = entry.metadata?.numericAnnotations?.expiry;

              return (
                <div
                  key={entry.entityKey}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-xl border border-gray-100 transition-all duration-300 slide-up"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="flex-1">
                    <p className="text-lg text-black flex-1 mb-2">
                      &ldquo;{entry.content}&rdquo; — {author}
                    </p>
                    <div className="flex items-center gap-4 flex-wrap">
                      <span
                        className={`text-sm px-3 py-1 rounded-full capitalize ${
                          entry.verificationStatus === 'verified'
                            ? 'bg-green-100 text-green-800'
                            : entry.verificationStatus === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {entry.verificationStatus}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge
                      color={getRoleColor(role)}
                      className="transition-transform duration-300"
                    >
                      {getRoleLabel(role)}
                    </Badge>
                    <span className="text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded-full">
                      {expiry
                        ? `Due: ${new Date(expiry).toLocaleDateString()}`
                        : 'No expiry'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8 fade-in">
          <div className="flex items-start gap-4">
            <div className="text-2xl">💡</div>
            <div>
              <h4 className="font-semibold text-black mb-2">
                Want to explore or contribute?
              </h4>
              <p className="text-gray-700">
                Browse the full public directory anytime, or connect your wallet to
                verify your role, submit new promises, and participate in
                community verification.
              </p>
            </div>
          </div>
        </div>

        <div
          className="flex justify-center gap-6 flex-wrap fade-in"
          style={{ animationDelay: '0.4s' }}
        >
          <Link href="/public-directory">
            <Button
              size="lg"
              variant="primary"
              className="shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300"
            >
              View Full Directory
            </Button>
          </Link>
          <Link href="/login">
            <Button
              size="lg"
              variant="secondary"
              className="border-glow hover:shadow-hover transform hover:scale-105 transition-all duration-300"
            >
              Connect Wallet to Submit
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default PublicDirectorySection;
