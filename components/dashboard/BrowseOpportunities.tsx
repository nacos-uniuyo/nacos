"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Briefcase, Calendar, ExternalLink, MapPin, Search } from "lucide-react";
import { CardGridSkeleton, EmptyState, ErrorState } from "@/components/dashboard/DashboardStates";
import { PillTabs } from "@/components/dashboard/PillTabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { opportunityTypes, type OpportunityType } from "@/lib/enums";
import { formatDate, opportunityTypeLabels } from "@/lib/format";
import { trpc } from "@/lib/trpc/client";
import { isHttpUrl } from "@/lib/utils";

type TypeFilter = "all" | OpportunityType;

/** Every approved opportunity, whoever posted it. */
export function BrowseOpportunities() {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [search, setSearch] = useState("");
  const { data: opportunities, isLoading, error } = trpc.opportunity.list.useQuery();
  const { data: departments } = trpc.department.list.useQuery();

  const departmentNames = useMemo(
    () => new Map((departments ?? []).map((d) => [d.slug, d.shortName])),
    [departments],
  );

  const tabs = useMemo(() => {
    const list = opportunities ?? [];
    return [
      { value: "all" as const, label: "All", count: list.length },
      ...opportunityTypes
        .map((type) => ({
          value: type,
          label: opportunityTypeLabels[type],
          count: list.filter((o) => o.type === type).length,
        }))
        .filter((tab) => tab.count > 0),
    ];
  }, [opportunities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (opportunities ?? []).filter((opp) => {
      if (typeFilter !== "all" && opp.type !== typeFilter) return false;
      if (!q) return true;
      return (
        opp.title.toLowerCase().includes(q) ||
        opp.orgName.toLowerCase().includes(q) ||
        opp.location.toLowerCase().includes(q)
      );
    });
  }, [opportunities, typeFilter, search]);

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <PillTabs
          label="Filter opportunities by type"
          value={typeFilter}
          onValueChange={setTypeFilter}
          tabs={tabs}
          className="md:flex-wrap"
        />
        <div className="relative w-full shrink-0 lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search opportunities"
            placeholder="Search opportunities..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 rounded-xl bg-card pl-9 text-xs"
          />
        </div>
      </div>

      {isLoading ? (
        <CardGridSkeleton count={4} />
      ) : error ? (
        <ErrorState title="Could not load opportunities" message={error.message} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="size-5" />}
          title={opportunities?.length ? "No matching openings" : "No open opportunities yet"}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((opp) => (
            <article
              key={opp.slug}
              className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl border bg-card p-5 shadow-2xs transition-colors hover:border-primary/25"
            >
              <div className="flex flex-col gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-xs font-semibold text-sky-600 dark:text-sky-400">
                    {opp.orgName.slice(0, 2).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-muted-foreground">
                      {opp.orgName}
                    </p>
                    <h2 className="line-clamp-2 text-sm font-semibold text-foreground">
                      {opp.title}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="rounded-full text-[11px] font-normal">
                    {opportunityTypeLabels[opp.type]}
                  </Badge>
                  <Badge variant="outline" className="rounded-full text-[11px] font-normal">
                    {opp.departmentSlug
                      ? (departmentNames.get(opp.departmentSlug) ?? "Department")
                      : "Faculty-wide"}
                  </Badge>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3 shrink-0" />
                    {opp.location}
                  </span>
                  {opp.deadline ? (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3 shrink-0" />
                      {formatDate(opp.deadline)}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t pt-3">
                <Button asChild variant="outline" size="sm" className="h-8 rounded-xl px-3 text-xs">
                  <Link href={`/opportunities/${opp.slug}`} aria-label={`Details for ${opp.title}`}>
                    Details
                  </Link>
                </Button>
                {isHttpUrl(opp.applyUrl) ? (
                  <Button asChild size="sm" className="h-8 rounded-xl px-3.5 text-xs">
                    <a
                      href={opp.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Apply to ${opp.title}`}
                    >
                      <ExternalLink className="size-3" />
                      Apply
                    </a>
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
