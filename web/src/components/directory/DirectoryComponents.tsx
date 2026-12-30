'use client';

import React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Search,
  X,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AddressChip from "@/components/ui/AddressChip";
import {
  PROMISE_OUTCOMES,
  STATEMENT_CATEGORIES,
  VALID_ROLES,
  getCategoryLabel,
  getOutcomeConfig,
  getRoleColor,
  getRoleLabel,
} from "@/lib/roles";
import type { StatementRecord } from "@/lib/arkiv-operations";
import { cn } from "@/lib/utils";

export const STATUS_DISPLAY = {
  verified: { label: "Verified", color: "green" },
  pending: { label: "Pending", color: "yellow" },
  rejected: { label: "Rejected", color: "red" },
} as const;

export function DirectoryStats({
  total,
  verified,
  pending,
  rejected,
  activeStatus,
  onSelectStatus,
}: {
  total: number;
  verified: number;
  pending: number;
  rejected: number;
  activeStatus: string[];
  onSelectStatus: (status: string | null) => void;
}) {
  const cards = [
    { key: null, label: "All Commitments", value: total, tone: "text-[var(--fg)]" },
    { key: "verified", label: "Verified", value: verified, tone: "text-[var(--signal)]" },
    { key: "pending", label: "Pending Review", value: pending, tone: "text-amber-600 dark:text-amber-400" },
    { key: "rejected", label: "Rejected", value: rejected, tone: "text-red-700 dark:text-red-400" },
  ] as const;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
      {cards.map((card) => {
        const isActive =
          card.key === null
            ? activeStatus.length === 0
            : activeStatus.length === 1 && activeStatus[0] === card.key;
        return (
          <button
            key={card.label}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectStatus(card.key)}
            className={cn(
              "card-elevated rounded-xl p-4 sm:p-5 text-left transition-colors cursor-pointer",
              isActive
                ? "border-[var(--accent)] dark:border-[var(--signal)] ring-1 ring-[var(--accent)]/30 dark:ring-[var(--signal)]/30"
                : "hover:border-[var(--border-strong)]"
            )}
          >
            <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
              {card.label}
            </span>
            <span className={cn("mt-1 block font-mono text-2xl sm:text-3xl font-semibold", card.tone)}>
              {card.value}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export interface DirectoryFilterState {
  searchQuery: string;
  searchField: "all" | "content" | "author" | "address" | "entityKey";
  roles: string[];
  statuses: string[];
  categories: string[];
  outcomes: string[];
  expiry: "all" | "active" | "expiring" | "expired";
  dateStart: string;
  dateEnd: string;
  sortOrder: "newest" | "oldest" | "expiry-asc";
}

export function DirectoryFilters({
  filters,
  onChange,
  onReset,
  showFilters,
  onToggleFilters,
  activeFilterCount,
}: {
  filters: DirectoryFilterState;
  onChange: (patch: Partial<DirectoryFilterState>) => void;
  onReset: () => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  activeFilterCount: number;
}) {
  const toggleInArray = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const invertedDateRange =
    Boolean(filters.dateStart && filters.dateEnd) &&
    filters.dateStart > filters.dateEnd;

  return (
    <div className="card-elevated rounded-xl p-4 sm:p-5 mb-6 space-y-4">
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex-1 flex flex-col sm:flex-row gap-2 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-subtle)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search commitments"
              placeholder="Search statements, authors, wallet addresses, or entity keys…"
              value={filters.searchQuery}
              onChange={(e) => onChange({ searchQuery: e.target.value })}
              className="w-full h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--accent)] dark:focus:border-[var(--signal)] focus:outline-none"
            />
          </div>
          <select
            aria-label="Search field"
            value={filters.searchField}
            onChange={(e) =>
              onChange({
                searchField: e.target.value as DirectoryFilterState["searchField"],
              })
            }
            className="h-10 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)] focus:border-[var(--accent)] dark:focus:border-[var(--signal)] focus:outline-none"
          >
            <option value="all">All fields</option>
            <option value="content">Statement text</option>
            <option value="author">Author</option>
            <option value="address">Wallet address</option>
            <option value="entityKey">Entity key</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant={showFilters ? "secondary" : "outline"}
            size="md"
            onClick={onToggleFilters}
            aria-expanded={showFilters}
          >
            <Filter className="h-4 w-4" aria-hidden="true" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </Button>
          {activeFilterCount > 0 && (
            <Button variant="ghost" size="md" onClick={onReset}>
              <X className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
            Sort:
          </span>
          {(
            [
              { id: "newest", label: "Newest" },
              { id: "oldest", label: "Oldest" },
              { id: "expiry-asc", label: "Expiring Soon" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={filters.sortOrder === opt.id}
              onClick={() => onChange({ sortOrder: opt.id })}
              className={cn(
                "rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer",
                filters.sortOrder === opt.id
                  ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                  : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)] hover:text-[var(--fg)]"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {showFilters && (
        <div className="pt-4 border-t border-[var(--border)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
              Role
            </p>
            <div className="flex flex-wrap gap-1.5">
              {Object.values(VALID_ROLES).map((r) => {
                const active = filters.roles.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({ roles: toggleInArray(filters.roles, r.id) })
                    }
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                      active
                        ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]"
                        : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
              Category
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STATEMENT_CATEGORIES.map((c) => {
                const active = filters.categories.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        categories: toggleInArray(filters.categories, c.id),
                      })
                    }
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                      active
                        ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]"
                        : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
              Promise Outcome
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PROMISE_OUTCOMES.map((o) => {
                const active = filters.outcomes.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      onChange({
                        outcomes: toggleInArray(filters.outcomes, o.id),
                      })
                    }
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                      active
                        ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]"
                        : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"
                    )}
                  >
                    {o.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-2">
              Expiry Status
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "active", label: "Active" },
                  { id: "expiring", label: "Expiring ≤14d" },
                  { id: "expired", label: "Expired" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={filters.expiry === opt.id}
                  onClick={() => onChange({ expiry: opt.id })}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                    filters.expiry === opt.id
                      ? "bg-[var(--fg)] text-[var(--bg)] border-[var(--fg)]"
                      : "bg-[var(--bg)] text-[var(--fg-muted)] border-[var(--border)] hover:border-[var(--border-strong)]"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="filter-date-start"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
              >
                From Date
              </label>
              <input
                id="filter-date-start"
                type="date"
                value={filters.dateStart}
                onChange={(e) => onChange({ dateStart: e.target.value })}
                className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              />
            </div>
            <div>
              <label
                htmlFor="filter-date-end"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] mb-1.5"
              >
                To Date
              </label>
              <input
                id="filter-date-end"
                type="date"
                value={filters.dateEnd}
                onChange={(e) => onChange({ dateEnd: e.target.value })}
                className="w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--fg)]"
              />
            </div>
            {invertedDateRange && (
              <p className="sm:col-span-2 text-xs font-medium text-amber-700 dark:text-amber-300">
                Start date is after end date — adjust range to view matching commitments.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function StatementTable({
  statements,
  onSelect,
}: {
  statements: StatementRecord[];
  onSelect: (stmt: StatementRecord) => void;
}) {
  const now = Date.now();
  return (
    <div className="hidden md:block card-elevated rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[var(--bg-subtle)] border-b border-[var(--border)]">
            <tr>
              <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Commitment
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Author
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Role
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Status
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)]">
                Expiry
              </th>
              <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--fg-subtle)] text-right">
                Inspect
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {statements.map((stmt) => {
              const st = STATUS_DISPLAY[stmt.verificationStatus];
              const outcome = stmt.latestOutcome
                ? getOutcomeConfig(stmt.latestOutcome.outcome)
                : null;
              const isExpired =
                stmt.expiresAtMs !== undefined && stmt.expiresAtMs <= now;
              return (
                <tr
                  key={stmt.entityKey}
                  tabIndex={0}
                  onClick={() => onSelect(stmt)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelect(stmt);
                    }
                  }}
                  className="hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
                >
                  <td className="px-4 py-3.5 max-w-md">
                    <p className="text-sm font-medium text-[var(--fg)] line-clamp-2">
                      {stmt.content}
                    </p>
                    <p className="mt-1 text-xs text-[var(--fg-subtle)]">
                      {getCategoryLabel(stmt.category)}
                      {stmt.jurisdiction ? ` · ${stmt.jurisdiction}` : ""}
                      {" · "}
                      {new Date(stmt.timestamp).toLocaleDateString()}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <p className="text-sm font-semibold text-[var(--fg)]">
                      {stmt.author}
                    </p>
                    <AddressChip
                      value={stmt.submitterAddr}
                      linkToProfile
                      showExplorer={false}
                      className="mt-0.5"
                    />
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <Badge color={getRoleColor(stmt.role)}>
                      {getRoleLabel(stmt.role)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <div className="flex flex-col items-start gap-1">
                      <Badge color={st.color}>{st.label}</Badge>
                      {outcome && (
                        <Badge color={outcome.color}>{outcome.label}</Badge>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 font-mono text-xs",
                        isExpired
                          ? "text-red-700 dark:text-red-400 font-semibold"
                          : "text-[var(--fg-muted)]"
                      )}
                    >
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {stmt.expiresAtMs
                        ? new Date(stmt.expiresAtMs).toLocaleDateString()
                        : `Block ${stmt.expiresAtBlock.toLocaleString()}`}
                    </span>
                    {isExpired && (
                      <span className="block text-[11px] font-semibold text-red-700 dark:text-red-400">
                        Expired
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-right">
                    <Link
                      href={`/statement/${stmt.entityKey}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
                    >
                      Details →
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatementCardList({
  statements,
  onSelect,
}: {
  statements: StatementRecord[];
  onSelect: (stmt: StatementRecord) => void;
}) {
  return (
    <div className="md:hidden grid gap-3">
      {statements.map((stmt) => {
        const st = STATUS_DISPLAY[stmt.verificationStatus];
        const outcome = stmt.latestOutcome
          ? getOutcomeConfig(stmt.latestOutcome.outcome)
          : null;
        return (
          <article
            key={stmt.entityKey}
            className="card-elevated rounded-xl p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge color={getRoleColor(stmt.role)}>
                {getRoleLabel(stmt.role)}
              </Badge>
              <Badge color={st.color}>{st.label}</Badge>
              {outcome && <Badge color={outcome.color}>{outcome.label}</Badge>}
            </div>
            <p className="text-sm text-[var(--fg)] leading-relaxed line-clamp-3">
              {stmt.content}
            </p>
            <div className="flex items-center justify-between gap-2 text-xs text-[var(--fg-muted)] pt-2 border-t border-[var(--border)]">
              <span className="truncate font-medium text-[var(--fg)]">
                {stmt.author}
              </span>
              <span className="font-mono shrink-0">
                {new Date(stmt.timestamp).toLocaleDateString()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelect(stmt)}
                className="text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] cursor-pointer"
              >
                Quick Inspect
              </button>
              <Link
                href={`/statement/${stmt.entityKey}`}
                className="text-xs font-medium text-[var(--fg-muted)]"
              >
                Full Record →
              </Link>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (size: number) => void;
}) {
  if (totalItems === 0) return null;
  const start = (currentPage - 1) * itemsPerPage + 1;
  const end = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="mt-5 card-elevated rounded-xl px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="flex items-center gap-3 text-xs text-[var(--fg-muted)]">
        <span>
          Showing <strong className="text-[var(--fg)]">{start}</strong>–
          <strong className="text-[var(--fg)]">{end}</strong> of{" "}
          <strong className="text-[var(--fg)]">{totalItems}</strong>
        </span>
        <select
          aria-label="Items per page"
          value={itemsPerPage}
          onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
          className="h-8 rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 text-xs text-[var(--fg)]"
        >
          <option value={10}>10 / page</option>
          <option value={25}>25 / page</option>
          <option value={50}>50 / page</option>
        </select>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Prev
        </Button>
        <span className="font-mono text-xs text-[var(--fg-muted)] px-2">
          Page {currentPage} of {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          aria-label="Next page"
        >
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
