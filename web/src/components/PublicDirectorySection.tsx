import React from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

const PublicDirectorySection: React.FC = () => {
  const statements = [
    {
      id: "1",
      statement:
        '"I will increase total schooling access in cantonment by 30% by 2026" - Ansh Raul',
      expiry: "27-10-2026",
      label: "Politician",
      color: "purple",
    },
    {
      id: "2",
      statement:
        '"My administration will push for a moratorium on commercial rent increases for 24 months." - Emily Dahn',
      expiry: "03-04-2027",
      label: "Anonymous",
      color: "green",
    },
    {
      id: "3",
      statement:
        '"I categorically deny the allegations made against me this week. They are baseless." - Matt Veil',
      expiry: "15-12-2026",
      label: "NGO",
      color: "yellow",
    },
    {
      id: "4",
      statement:
        '"I am introducing the Clean Commute Act to subsidize 75% of public transport costs." - Martin White',
      expiry: "31-01-2026",
      label: "Journalist",
      color: "teal",
    },
    {
      id: "5",
      statement:
        '"In response to recent droughts, emergency funds will support agriculture to ensure food security." - Li Wei',
      expiry: "13-12-2025",
      label: "Politician",
      color: "purple",
    },
  ];

  return (
    <section className="w-full py-20 bg-[#EEEEEE]">
      <div className="max-w-7xl mx-auto px-4">
        {/* Title */}
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold text-black">
            Public Directory
          </h2>
        </div>

        {/* Directory List */}
        <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6">
          {statements.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b last:border-b-0 pb-4 last:pb-0 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg cursor-pointer"
            >
              <p className="text-lg text-black flex-1">{entry.statement}</p>
              <div className="flex items-center gap-4">
                <Badge color={entry.color}>{entry.label}</Badge>
                <span className="text-sm text-gray-600">{entry.expiry}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Button */}
        <div className="flex justify-center mt-10">
          <Link href="/directory">
            <Button size="lg" variant="primary">
              View All
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default PublicDirectorySection;
