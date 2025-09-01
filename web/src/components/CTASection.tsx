import React from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";

const CTASection: React.FC = () => {
  return (
    <section className="w-full bg-black text-white py-32 flex flex-col items-center justify-center text-center">
      <h2 className="text-5xl md:text-6xl font-bold leading-tight max-w-4xl">
        Be part of a transparent Democracy today.
        <br />
        Submit your Statement.
      </h2>

      <div className="mt-12">
        <Link href="/submit">
          <Button size="lg" variant="secondary" className="bg-white text-black">
            Get Started Now →
          </Button>
        </Link>
      </div>
    </section>
  );
};

export default CTASection;
