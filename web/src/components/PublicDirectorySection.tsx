import React from "react";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";

const PublicDirectorySection: React.FC = () => {
  const statements = [
    {
      id: "1",
      statement: '"I will increase total schooling access in cantonment by 30% by 2026" - Ansh Raul',
      expiry: "27-10-2026",
      label: "Politician",
      color: "purple",
      status: "Verified",
      progress: "Not Started"
    },
    {
      id: "2",
      statement: '"My administration will push for a moratorium on commercial rent increases for 24 months." - Emily Dahn',
      expiry: "03-04-2027",
      label: "City Council",
      color: "green",
      status: "In Progress",
      progress: "Legislation Drafted"
    },
    {
      id: "3",
      statement: '"I categorically deny the allegations made against me this week. They are baseless." - Matt Veil',
      expiry: "15-12-2026",
      label: "Public Figure",
      color: "yellow",
      status: "Verified",
      progress: "Statement Recorded"
    },
    {
      id: "4",
      statement: '"I am introducing the Clean Commute Act to subsidize 75% of public transport costs." - Martin White',
      expiry: "31-01-2026",
      label: "Legislator",
      color: "teal",
      status: "In Progress",
      progress: "Bill Introduced"
    },
    {
      id: "5",
      statement: '"In response to recent droughts, emergency funds will support agriculture to ensure food security." - Li Wei',
      expiry: "13-12-2025",
      label: "Minister",
      color: "purple",
      status: "Completed",
      progress: "Funds Allocated"
    },
  ];

  const stats = {
    total: "500+",
    verified: "427",
    inProgress: "68",
    completed: "42"
  };

  return (
    <section className="w-full py-20 bg-gradient-to-b from-[#EEEEEE] to-gray-100 shadow-inset-1" id="PublicDirectorySection">
      <div className="max-w-7xl mx-auto px-4">
        {/* Title */}
        <div className="text-center mb-16 fade-in">
          <h2 className="text-4xl md:text-5xl font-bold text-black">
            Public Directory*
          </h2>
          <p className="text-lg text-gray-600 mt-4">
            Explore verified political promises and track their progress**
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12 fade-in">
          <div className="bg-white rounded-xl p-6 text-center shadow-elegant border-glow">
            <div className="text-2xl md:text-3xl font-bold text-black">{stats.total}</div>
            <div className="text-sm text-gray-600 mt-2">Total Promises</div>
          </div>
          <div className="bg-white rounded-xl p-6 text-center shadow-elegant border-glow">
            <div className="text-2xl md:text-3xl font-bold text-green-600">{stats.verified}</div>
            <div className="text-sm text-gray-600 mt-2">Verified</div>
          </div>
          <div className="bg-white rounded-xl p-6 text-center shadow-elegant border-glow">
            <div className="text-2xl md:text-3xl font-bold text-yellow-600">{stats.inProgress}</div>
            <div className="text-sm text-gray-600 mt-2">In Progress</div>
          </div>
          <div className="bg-white rounded-xl p-6 text-center shadow-elegant border-glow">
            <div className="text-2xl md:text-3xl font-bold text-blue-600">{stats.completed}</div>
            <div className="text-sm text-gray-600 mt-2">Completed</div>
          </div>
        </div>

        {/* Directory List */}
        <div className="bg-white rounded-2xl shadow-elegant p-8 space-y-6 border-glow mb-8">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-2xl font-bold text-black">Recently Added Promises</h3>
            <div className="text-sm text-gray-600">
              Showing 5 of {stats.total} promises
            </div>
          </div>
          
          {statements.map((entry, index) => (
            <div
              key={entry.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-xl border border-gray-100 hover:border-red-200/50 transition-all duration-300 shadow-hover cursor-pointer group slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="flex-1">
                <p className="text-lg text-black flex-1 group-hover:text-red-700 transition-colors duration-300 mb-2">
                  {entry.statement}
                </p>
                <div className="flex items-center gap-4 flex-wrap">
                  <span className={`text-sm px-3 py-1 rounded-full ${
                    entry.status === "Verified" ? "bg-green-100 text-green-800" :
                    entry.status === "In Progress" ? "bg-yellow-100 text-yellow-800" :
                    "bg-blue-100 text-blue-800"
                  }`}>
                    {entry.status}
                  </span>
                  <span className="text-sm text-gray-600">
                    Progress: {entry.progress}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge color={entry.color as "purple" | "green" | "yellow" | "teal" | "gray"} className="group-hover:scale-105 transition-transform duration-300">
                  {entry.label}
                </Badge>
                <span className="text-sm text-gray-600 bg-gray-50 px-3 py-1 rounded-full">
                  Due: {entry.expiry}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8 fade-in">
          <div className="flex items-start gap-4">
            <div className="text-2xl">💡</div>
            <div>
              <h4 className="font-semibold text-black mb-2">Want to see more?</h4>
              <p className="text-gray-700">
                Connect your wallet to access the full directory, submit new promises for verification, 
                and join our community of civic-minded validators. Help us build a more accountable political system.
              </p>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex justify-center gap-6 flex-wrap fade-in" style={{ animationDelay: "0.4s" }}>
          <Link href="/public-directory">
            <Button 
              size="lg" 
              variant="primary"
              className="shadow-button-1 hover:shadow-hover transform hover:scale-105 transition-all duration-300"
            >
              View Full Directory
            </Button>
          </Link>
          <Link href="/submit-statement">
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
      <p className="text-gray-700 flex justify-center gap-6 flex-wrap fade-in p-6">
          *  - Example of Public Directory <br/>
          ** - Includes Features Coming Soon
      </p>
    </section>
  );
};

export default PublicDirectorySection;