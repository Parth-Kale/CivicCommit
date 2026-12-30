'use client';

import React, { useEffect, useMemo, useState } from "react";
import { Download, FileSearch, PlusCircle, RefreshCw } from "lucide-react";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import Button from "@/components/ui/Button";
import Alert from "@/components/ui/Alert";
import { Skeleton } from "@/components/ui/Skeleton";
import StatementModal from "@/components/StatementModal";
import {
  DirectoryFilters,
  DirectoryStats,
  Pagination,
  StatementCardList,
  StatementTable,
  type DirectoryFilterState,
} from "@/components/directory/DirectoryComponents";
import { useRetrieveStatements } from "@/hooks/useRetrieveStatements";
import type { StatementRecord } from "@/lib/arkiv-operations";

const INITIAL_FILTERS: DirectoryFilterState = {
  searchQuery: "",
  searchField: "all",
  roles: [],
  statuses: [],
  categories: [],
  outcomes: [],
  expiry: "all",
  dateStart: "",
  dateEnd: "",
  sortOrder: "newest",
};

const EXPIRING_SOON_MS = 14 * 24 * 60 * 60 * 1000;

export default function DirectoryPage() {
  const { statements, loading, isFetching, error, refetch } =
    useRetrieveStatements();

  const [filters, setFilters] = useState<DirectoryFilterState>(INITIAL_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [selectedStatement, setSelectedStatement] =
    useState<StatementRecord | null>(null);

  const updateFilters = (patch: Partial<DirectoryFilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setCurrentPage(1);
  };

  const statusCounts = useMemo(() => {
    let verified = 0;
    let pending = 0;
    let rejected = 0;
    for (const s of statements) {
      if (s.verificationStatus === "verified") verified++;
      else if (s.verificationStatus === "rejected") rejected++;
      else pending++;
    }
    return { total: statements.length, verified, pending, rejected };
  }, [statements]);

  const activeFilterCount = useMemo(() => {
    return (
      filters.roles.length +
      filters.statuses.length +
      filters.categories.length +
      filters.outcomes.length +
      (filters.expiry !== "all" ? 1 : 0) +
      (filters.dateStart ? 1 : 0) +
      (filters.dateEnd ? 1 : 0) +
      (filters.searchQuery.trim() ? 1 : 0)
    );
  }, [filters]);

  const filteredStatements = useMemo(() => {
    const q = filters.searchQuery.trim().toLowerCase();
    const now = Date.now();
    const startMs = filters.dateStart
      ? new Date(`${filters.dateStart}T00:00:00`).getTime()
      : null;
    const endMs = filters.dateEnd
      ? new Date(`${filters.dateEnd}T23:59:59.999`).getTime()
      : null;

    if (startMs && endMs && startMs > endMs) {
      return [];
    }

    const filtered = statements.filter((s) => {
      if (q) {
        const matchContent = s.content.toLowerCase().includes(q);
        const matchAuthor = s.author.toLowerCase().includes(q);
        const matchAddr = s.submitterAddr.toLowerCase().includes(q);
        const matchKey = s.entityKey.toLowerCase().includes(q);
        const matched =
          filters.searchField === "content"
            ? matchContent
            : filters.searchField === "author"
            ? matchAuthor
            : filters.searchField === "address"
            ? matchAddr
            : filters.searchField === "entityKey"
            ? matchKey
            : matchContent || matchAuthor || matchAddr || matchKey;
        if (!matched) return false;
      }

      if (
        filters.roles.length > 0 &&
        !filters.roles.includes(s.role.toLowerCase())
      ) {
        return false;
      }

      if (
        filters.statuses.length > 0 &&
        !filters.statuses.includes(s.verificationStatus)
      ) {
        return false;
      }

      if (
        filters.categories.length > 0 &&
        !filters.categories.includes((s.category || "general").toLowerCase())
      ) {
        return false;
      }

      if (filters.outcomes.length > 0) {
        const currentOutcome = s.latestOutcome?.outcome?.toLowerCase() || "";
        if (!filters.outcomes.includes(currentOutcome)) return false;
      }

      if (filters.expiry !== "all" && s.expiresAtMs !== undefined) {
        const remaining = s.expiresAtMs - now;
        if (filters.expiry === "expired" && remaining > 0) return false;
        if (filters.expiry === "active" && remaining <= 0) return false;
        if (
          filters.expiry === "expiring" &&
          (remaining <= 0 || remaining > EXPIRING_SOON_MS)
        ) {
          return false;
        }
      }

      if (startMs && s.timestamp < startMs) return false;
      if (endMs && s.timestamp > endMs) return false;

      return true;
    });

    return filtered.sort((a, b) => {
      if (filters.sortOrder === "oldest") return a.timestamp - b.timestamp;
      if (filters.sortOrder === "expiry-asc") {
        const ea = a.expiresAtMs;
        const eb = b.expiresAtMs;
        if (ea === undefined && eb === undefined) return 0;
        if (ea === undefined) return 1;
        if (eb === undefined) return -1;
        return ea - eb;
      }
      return b.timestamp - a.timestamp;
    });
  }, [statements, filters]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredStatements.length / itemsPerPage)
  );

  // Clamp pagination whenever filters or live refreshes shrink the dataset
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedStatements = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredStatements.slice(start, start + itemsPerPage);
  }, [filteredStatements, currentPage, itemsPerPage]);

  const handleExportCsv = () => {
    const header = [
      "Entity Key",
      "Author",
      "Submitter Address",
      "Role",
      "Category",
      "Jurisdiction",
      "Verification Status",
      "Outcome",
      "Submitted At",
      "Statement",
    ];
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = filteredStatements.map((s) =>
      [
        s.entityKey,
        s.author,
        s.submitterAddr,
        s.role,
        s.category,
        s.jurisdiction,
        s.verificationStatus,
        s.latestOutcome?.outcome || "",
        new Date(s.timestamp).toISOString(),
        s.content,
      ]
        .map((val) => escape(String(val)))
        .join(",")
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `civiccommit-directory-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)] overflow-x-clip">
      <Navigation />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)] dark:text-[var(--signal)] mb-1.5">
              On-Chain Registry
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Public Directory
            </h1>
            <p className="mt-1.5 text-sm sm:text-base text-[var(--fg-muted)] max-w-2xl">
              Audit commitments, inspect cryptographic verification provenance,
              and track real-world promise outcomes on Arkiv Rabdi.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              loading={isFetching && !loading}
              onClick={() => refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </Button>
            {filteredStatements.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleExportCsv}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV
              </Button>
            )}
            <Button href="/submit" variant="primary" size="sm">
              <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Submit
            </Button>
          </div>
        </div>

        {error && !loading && (
          <Alert
            type="error"
            title="Could not sync with Arkiv Rabdi"
            message={error}
            action={{ label: "Retry", onClick: () => refetch() }}
            className="mb-6"
          />
        )}

        <DirectoryStats
          total={statusCounts.total}
          verified={statusCounts.verified}
          pending={statusCounts.pending}
          rejected={statusCounts.rejected}
          activeStatus={filters.statuses}
          onSelectStatus={(status) =>
            updateFilters({ statuses: status ? [status] : [] })
          }
        />

        <DirectoryFilters
          filters={filters}
          onChange={updateFilters}
          onReset={() => {
            setFilters(INITIAL_FILTERS);
            setCurrentPage(1);
          }}
          showFilters={showFilters}
          onToggleFilters={() => setShowFilters((v) => !v)}
          activeFilterCount={activeFilterCount}
        />

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : filteredStatements.length === 0 ? (
          <div className="card-elevated rounded-xl p-12 text-center">
            <FileSearch
              className="h-9 w-9 mx-auto text-[var(--fg-subtle)] mb-3"
              aria-hidden="true"
            />
            <h2 className="font-display text-2xl font-semibold mb-1.5">
              No matching commitments
            </h2>
            <p className="text-sm text-[var(--fg-muted)] mb-5 max-w-md mx-auto">
              {statements.length === 0
                ? "No v2 statements have been submitted yet on Arkiv Rabdi."
                : "Try broadening your search terms or clearing active filters."}
            </p>
            {activeFilterCount > 0 ? (
              <Button
                variant="outline"
                onClick={() => {
                  setFilters(INITIAL_FILTERS);
                  setCurrentPage(1);
                }}
              >
                Clear All Filters
              </Button>
            ) : (
              <Button href="/submit" variant="primary">
                Submit First Statement
              </Button>
            )}
          </div>
        ) : (
          <>
            <StatementTable
              statements={paginatedStatements}
              onSelect={setSelectedStatement}
            />
            <StatementCardList
              statements={paginatedStatements}
              onSelect={setSelectedStatement}
            />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredStatements.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onItemsPerPageChange={(size) => {
                setItemsPerPage(size);
                setCurrentPage(1);
              }}
            />
          </>
        )}
      </main>

      <Footer />

      <StatementModal
        statement={selectedStatement}
        isOpen={Boolean(selectedStatement)}
        onClose={() => setSelectedStatement(null)}
      />
    </div>
  );
}
