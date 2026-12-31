import React from "react";
import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";
import { Highlighter } from "@/components/ui/Editorial";

const CTASection: React.FC = () => {
  return (
    <section className="py-8 sm:py-10 bg-[var(--bg)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="paper-card px-5 py-5 sm:px-8 sm:py-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
              Put public promises{" "}
              <Highlighter delayMs={150}>on the record</Highlighter>.
            </h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              Verify your public role in minutes, or browse every entry open to
              audit.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button href="/login" variant="primary" size="md">
              Verify Your Role
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button href="/public-directory" variant="outline" size="md">
              Directory
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
