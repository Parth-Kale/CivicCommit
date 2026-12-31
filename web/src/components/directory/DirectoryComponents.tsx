'use client';

import React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  LayoutGrid,
  List,
  Search,
  X,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AddressChip from "@/components/ui/AddressChip";
import { InkStamp } from "@/components/ui/Editorial";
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

const CARD_TILTS = [
  "md:rotate-[-0.5deg]",
  "md:rotate-[0.45deg]",
  "md:rotate-[-0.35deg]",
  "md:rotate-[0.5deg]",
  "md:rotate-[-0.4deg]",
  "md:rotate-[0.35deg]",
];

/**
 * Clean inline editorial status strip (replaces bulky 4-card KPI grid).
 */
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
  const tabs = [
    { key: null, label: "All", value: total },
    { key: "verified", label: "Verified", value: verified },
    { key: "pending", label: "Pending", value: pending },
    { key: "rejected", label: "Rejected", value: rejected },
  ] as const;

  return (
    <div
      className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b-2 border-[var(--ink-rule)] pb-3 mb-6"
      role="group"
      aria-label="Filter by verification status"
    >
      {tabs.map((tab) => {
        const isActive =
          tab.key === null
            ? activeStatus.length === 0
            : activeStatus.length === 1 && activeStatus[0] === tab.key;
        return (
          <button
            key={tab.label}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectStatus(tab.key)}
            className={cn(
              "inline-flex items-baseline gap-2 pb-1 text-sm font-semibold transition-colors cursor-pointer border-b-2 -mb-[14px]",
              isActive
                ? "text-[var(--fg)] border-[var(--accent)] dark:border-[var(--signal)]"
                : "text-[var(--fg-muted)] border-transparent hover:text-[var(--fg)]"
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "font-mono text-xs",
                isActive
                  ? "text-[var(--accent)] dark:text-[var(--signal)] font-bold"
                  : "text-[var(--fg-subtle)]"
              )}
            >
              {tab.value}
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
  viewMode,
  onViewModeChange,
}: {
  filters: DirectoryFilterState;
  onChange: (patch: Partial<DirectoryFilterState>) => void;
  onReset: () => void;
  showFilters: boolean;
  onToggleFilters: () => void;
  activeFilterCount: number;
  viewMode: "cards" | "table";
  onViewModeChange: (mode: "cards" | "table") => void;
}) {
  const toggleInArray = (list: string[], value: string) =>
    list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

  const invertedDateRange =
    Boolean(filters.dateStart && filters.dateEnd) &&
    filters.dateStart > filters.dateEnd;

  return (
    <div className="mb-8 space-y-3">
      <div className="flex flex-col lg:flex-row gap-3">
        {/* Search Input */}
        <div className="flex-1 flex flex-col sm:flex-row gap-2 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-subtle)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search commitments"
              placeholder="Search statements, authors, addresses, or keys…"
              value={filters.searchQuery}
              onChange={(e) => onChange({ searchQuery: e.target.value })}
              className="w-full h-10 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--fg)] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>
          <select
            aria-label="Sort order"
            value={filters.sortOrder}
            onChange={(e) =>
              onChange({
                sortOrder: e.target.value as DirectoryFilterState["sortOrder"],
              })
            }
            className="h-10 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--fg)] focus:border-[var(--border-strong)] focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="expiry-asc">Expiring soon</option>
          </select>
        </div>

        {/* Right Controls: Filters + View Mode */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant={showFilters ? "secondary" : "outline"}
            size="md"
            onClick={onToggleFilters}
            aria-expanded={showFilters}
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </Button>

          {activeFilterCount > 0 && (
            <Button variant="ghost" size="md" onClick={onReset}>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </Button>
          )}

          <div
            className="inline-flex rounded-[4px] border border-[var(--border)] bg-[var(--surface)] p-0.5"
            role="group"
            aria-label="View mode"
          >
            <button
              type="button"
              aria-pressed={viewMode === "cards"}
              onClick={() => onViewModeChange("cards")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors",
                viewMode === "cards"
                  ? "bg-[var(--fg)] text-[var(--bg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Cards
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "table"}
              onClick={() => onViewModeChange("table")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors",
                viewMode === "table"
                  ? "bg-[var(--fg)] text-[var(--bg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Ledger
            </button>
          </div>
        </div>
      </div>

      {showFilters && (
        <div className="paper-card p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 stop-reveal">
          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-2">
              Search In
            </p>
            <select
              aria-label="Search field"
              value={filters.searchField}
              onChange={(e) =>
                onChange({
                  searchField: e.target.value as DirectoryFilterState["searchField"],
                })
              }
              className="w-full h-9 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
            >
              <option value="all">All fields</option>
              <option value="content">Statement text</option>
              <option value="author">Author</option>
              <option value="address">Wallet address</option>
              <option value="entityKey">Entity key</option>
            </select>
          </div>

          <div>
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-2">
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
                      "rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-medium cursor-pointer",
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
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-2">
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
                      "rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-medium cursor-pointer",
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
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-2">
              Outcome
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
                      "rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-medium cursor-pointer",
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
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-2">
              Expiry
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "active", label: "Active" },
                  { id: "expiring", label: "≤14d" },
                  { id: "expired", label: "Expired" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={filters.expiry === opt.id}
                  onClick={() => onChange({ expiry: opt.id })}
                  className={cn(
                    "rounded-[3px] border px-2 py-0.5 font-mono text-[11px] font-medium cursor-pointer",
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

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label
                htmlFor="filter-date-start"
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-1.5"
              >
                From
              </label>
              <input
                id="filter-date-start"
                type="date"
                value={filters.dateStart}
                onChange={(e) => onChange({ dateStart: e.target.value })}
                className="w-full h-9 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-2 text-xs"
              />
            </div>
            <div>
              <label
                htmlFor="filter-date-end"
                className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] mb-1.5"
              >
                To
              </label>
              <input
                id="filter-date-end"
                type="date"
                value={filters.dateEnd}
                onChange={(e) => onChange({ dateEnd: e.target.value })}
                className="w-full h-9 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-2 text-xs"
              />
            </div>
            {invertedDateRange && (
              <p className="col-span-2 text-xs text-amber-700 dark:text-amber-300">
                Start date is after end date.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Mood-board newspaper cards view (default on both desktop & mobile).
 */
export function StatementCardGrid({
  statements,
  onSelect,
}: {
  statements: StatementRecord[];
  onSelect: (stmt: StatementRecord) => void;
}) {
  const now = Date.now();
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {statements.map((stmt, idx) => {
        const outcome = stmt.latestOutcome
          ? getOutcomeConfig(stmt.latestOutcome.outcome)
          : null;
        const isExpired =
          stmt.expiresAtMs !== undefined && stmt.expiresAtMs <= now;
        return (
          <article
            key={stmt.entityKey}
            style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
            className={cn(
              "paper-card paper-card-interactive stop-reveal p-5 pt-6 flex flex-col justify-between gap-4",
              CARD_TILTS[idx % CARD_TILTS.length]
            )}
          >
            <span
              className={idx % 2 === 0 ? "paper-tape" : "paper-pin"}
              aria-hidden="true"
            />

            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <Badge color={getRoleColor(stmt.role)}>
                  {getRoleLabel(stmt.role)}
                </Badge>
                <InkStamp
                  status={stmt.verificationStatus}
                  tilt={idx % 2 === 0 ? "-2deg" : "2.5deg"}
                />
              </div>

              <button
                type="button"
                onClick={() => onSelect(stmt)}
                className="text-left w-full cursor-pointer group"
              >
                <p className="font-display text-xl font-medium leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] dark:group-hover:text-[var(--signal)] transition-colors line-clamp-4">
                  “{stmt.content}”
                </p>
              </button>

              <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--fg-subtle)]">
                <span>{getCategoryLabel(stmt.category)}</span>
                {stmt.jurisdiction && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{stmt.jurisdiction}</span>
                  </>
                )}
                {outcome && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[var(--fg)]">
                      {outcome.label}
                    </span>
                  </>
                )}
                {isExpired && (
                  <span className="font-semibold text-red-700 dark:text-red-400">
                    · Expired
                  </span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-dashed border-[var(--border)] flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-semibold text-[var(--fg)] truncate block">
                  {stmt.author}
                </span>
                <span className="font-mono text-[10px] text-[var(--fg-subtle)]">
                  {new Date(stmt.timestamp).toLocaleDateString()}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelect(stmt)}
                  className="font-mono font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline cursor-pointer"
                >
                  Inspect
                </button>
                <Link
                  href={`/statement/${stmt.entityKey}`}
                  aria-label="Open full statement record"
                  className="font-mono text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  Full →
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/**
 * Compact broadsheet ledger table view (toggleable).
 */
export function StatementTable({
  statements,
  onSelect,
}: {
  statements: StatementRecord[];
  onSelect: (stmt: StatementRecord) => void;
}) {
  const now = Date.now();
  return (
    <div className="paper-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-[var(--bg-subtle)] border-b-2 border-[var(--ink-rule)]">
            <tr>
              <th scope="col" className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                Commitment
              </th>
              <th scope="col" className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                Author
              </th>
              <th scope="col" className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                Role
              </th>
              <th scope="col" className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                Status
              </th>
              <th scope="col" className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)]">
                Expiry
              </th>
              <th scope="col" className="px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--fg-subtle)] text-right">
                Record
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {statements.map((stmt) => {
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
                    <p className="font-display text-base font-medium text-[var(--fg)] line-clamp-2">
                      {stmt.content}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[var(--fg-subtle)]">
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
                    <InkStamp status={stmt.verificationStatus} tilt="-1.5deg" />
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
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-right">
                    <Link
                      href={`/statement/${stmt.entityKey}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-xs font-semibold text-[var(--accent)] dark:text-[var(--signal)] hover:underline"
                    >
                      Full →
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
    <div className="mt-8 pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3">
      <div className="flex items-center gap-3 font-mono text-xs text-[var(--fg-muted)]">
        <span>
          {start}–{end} of {totalItems}
        </span>
        <select
          aria-label="Items per page"
          value={itemsPerPage}
          onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
          className="h-8 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2 text-xs"
        >
          <option value={9}>9 / page</option>
          <option value={18}>18 / page</option>
          <option value={36}>36 / page</option>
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
          {currentPage} / {totalPages}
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
