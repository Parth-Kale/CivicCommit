import React from "react";
import Button from "./ui/Button";
import Link from "next/link";

const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      title: "Discover & Explore",
      description: "Browse political promises from public figures. See real examples like 'Create 10 million jobs by 2024' with their current status and verification level.",
      icon: "🔍",
      examples: ["Job creation promises", "Healthcare reforms", "Climate commitments"]
    },
    {
      title: "Submit & Verify",
      description: "Community members can submit new political statements with sources. Our network of volunteers verifies the accuracy and context of each submission.",
      icon: "✅",
      examples: ["Source verification", "Context validation", "Fact-checking"]
    },
    {
      title: "Track & Hold Accountable",
      description: "Monitor promise fulfillment over time. See which commitments are kept, broken, or in progress with transparent tracking. [COMING SOON!]",
      icon: "📊",
      examples: ["Progress tracking", "Outcome monitoring", "Accountability scoring"]
    },
  ];

  const realExamples = [
    {
      promise: "\"I will create 10 million new jobs in my first term\"",
      politician: "National Leader",
      status: "In Progress",
      progress: "4.2M jobs created",
      verified: true
    },
    {
      promise: "\"We will achieve net-zero emissions by 2050\"",
      politician: "Environmental Minister",
      status: "On Track",
      progress: "Policy framework established",
      verified: true
    }
  ];

  return (
    <section className="w-full py-20 bg-[#FFFFFF] relative overflow-hidden" id="HowItWorksSection">
      {/* Background elements for consistency */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div className="absolute top-1/4 right-1/4 w-48 h-48 rounded-full bg-red-100 opacity-10 animate-pulse-soft"></div>
        <div className="absolute bottom-1/4 left-1/4 w-32 h-32 rounded-full bg-red-200 opacity-10 animate-pulse-soft" style={{ animationDelay: "1.5s" }}></div>
        
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.2]"
             style={{
               backgroundImage: `linear-gradient(to right, gray 1px, transparent 1px),
                                 linear-gradient(to bottom, gray 1px, transparent 1px)`,
               backgroundSize: '50px 50px'
             }}>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 relative z-10">
        {/* Title */}
        <div className="text-center mb-16 fade-in">
          <h2 className="text-4xl md:text-5xl font-bold text-black">
            How CivicCommit Works
          </h2>
          <p className="mt-4 text-lg md:text-xl text-black/70 max-w-3xl mx-auto">
            Transforming how citizens track political accountability through community-powered verification
          </p>
        </div>


        <div className="flex flex-col lg:flex-row items-center gap-20">
          {/* Steps */}
          <div className="flex-1 space-y-12">
            {steps.map((step, index) => (
              <div 
                key={index} 
                className="flex items-start gap-6 p-6 rounded-xl bg-white/80 backdrop-blur-sm border-glow shadow-elegant hover:shadow-hover transition-all duration-300 slide-up"
                style={{ animationDelay: `${index * 0.2}s` }}
              >
                <div className="w-14 h-14 flex items-center justify-center rounded-full bg-white shadow-elegant text-2xl pulse-soft">
                  {step.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl md:text-3xl font-semibold text-black mb-2">
                    {step.title}
                  </h3>
                  <p className="text-lg md:text-xl text-black/80 leading-relaxed mb-3">
                    {step.description}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {step.examples.map((example, i) => (
                      <span key={i} className="text-sm bg-gray-100 text-gray-700 px-3 py-1 rounded-full">
                        {example}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Illustration */}
          <div className="flex-1 space-y-10">
            <div className="text-center p-8 bg-gradient-to-br from-red-50 to-white rounded-2xl shadow-elegant slide-up" style={{ animationDelay: "0.6s" }}>
              <h4 className="text-2xl font-bold text-black mb-4">Community Powered</h4>
              <p className="text-lg text-gray-700 mb-6">
                Join thousands of citizens ensuring political accountability through collective verification
              </p>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-black">500+</div>
                  <div className="text-sm text-gray-600">Active Verifiers</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-black">89%</div>
                  <div className="text-sm text-gray-600">Accuracy Rate</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-black">24h</div>
                  <div className="text-sm text-gray-600">Avg. Verification</div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-black">2K+</div>
                  <div className="text-sm text-gray-600">Monthly Contributions</div>
                </div>
              </div>
            </div>

                {/* Real Examples Preview */}
            <div className="mb-16 fade-in">
              <h3 className="text-2xl font-bold text-center mb-8 text-black/60">Real-Time Promise Tracking [COMING SOON!]</h3>
              <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                {realExamples.map((example, index) => (
                  <div 
                    key={index}
                    className="p-6 rounded-xl bg-white border border-gray-200 shadow-elegant hover:shadow-hover transition-all duration-300"
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-3 h-3 rounded-full mt-2 ${
                        example.status === "On Track" ? "bg-green-500" : 
                        example.status === "In Progress" ? "bg-yellow-500" : "bg-red-500"
                      }`}></div>
                      <div className="flex-1">
                        <p className="text-lg font-semibold text-black mb-2">{example.promise}</p>
                        <div className="flex justify-between items-center text-sm text-gray-600">
                          <span>{example.politician}</span>
                          <span className={`px-2 py-1 rounded-full ${
                            example.status === "On Track" ? "bg-green-100 text-green-800" : 
                            example.status === "In Progress" ? "bg-yellow-100 text-yellow-800" : "bg-red-100 text-red-800"
                          }`}>
                            {example.status}
                          </span>
                        </div>
                        {example.progress && (
                          <div className="mt-2 text-sm text-gray-700">
                            Progress: {example.progress}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

          <div className="flex gap-6 flex-wrap justify-center slide-up p-8" style={{ animationDelay: "0.4s" }}>
            <Link href="/how-verification-works" className="shadow-hover" scroll={true}>
              <Button size="lg" variant="primary" className="shadow-button-1">
                How Verification Works
              </Button>
            </Link>
          </div>
      </div>

    </section>
  );
};

export default HowItWorksSection;