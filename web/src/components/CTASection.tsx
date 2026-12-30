import React from "react";
import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";

const CTASection: React.FC = () => {
  return (
    <section className="py-16 sm:py-24 bg-[var(--bg)]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
        <h2 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[var(--fg)]">
          Put public promises on the record.
        </h2>
        <p className="mt-4 text-base sm:text-lg text-[var(--fg-muted)] max-w-2xl mx-auto leading-relaxed">
          Explore verified commitments, verify your public role on Arkiv Rabdi,
          or sponsor preservation for statements that matter.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
          <Button href="/login" variant="primary" size="lg">
            Verify Your Role
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>
          <Button href="/public-directory" variant="outline" size="lg">
            Explore Directory
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
