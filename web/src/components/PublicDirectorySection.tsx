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
    <section className="w-full py-20 bg-gradient-to-b from-[#EEEEEE] to-gray-100 shadow-inset-1">
      <div className="max-w-7xl mx-auto px-4">
        {/* Title */}
        <div className="text-center mb-16 fade-in">
          <h2 className="text-4xl md:text-5xl font-bold text-black">
            Public Directory
          </h2>
          <p className="text-lg text-gray-600 mt-4">Explore verified commitments from public figures</p>
        </div>

        {/* Directory List */}
        <div className="bg-white rounded-2xl shadow-elegant p-8 space-y-6 border-glow">
          {statements.map((entry, index) => (
            <div
              key={entry.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-xl border border-gray-100 hover:border-red-200/50 transition-all duration-300 shadow-hover cursor-pointer group slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <p className="text-lg text-black flex-1 group-hover:text-red-700 transition-colors duration-300">
                {entry.statement}
              </p>
              <div className="flex items-center gap-4">
                <Badge color={entry.color as "purple" | "green" | "yellow" | "teal" | "gray"} className="group-hover:scale-105 transition-transform duration-300">
                  {entry.label}
                </Badge>
                <span className="text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded-full">
                  {entry.expiry}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Button */}
        <div className="flex justify-center mt-12 fade-in" style={{ animationDelay: "0.4s" }}>
          <Link href="/public-directory">
            <Button 
              size="lg" 
              variant="primary"
              className="shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300"
            >
              View All Statements
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default PublicDirectorySection;