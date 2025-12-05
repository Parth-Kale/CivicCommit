import React from "react";
import Link from "next/link"; // Added Link import for the Arkiv link

const WhyCivicCommitSection: React.FC = () => {
  const features = [
    {
      title: "Community-Powered Verification",
      description: "Thousands of citizens work together to verify political statements, ensuring accuracy and reducing bias through collective intelligence.",
      icon: "👥",
      benefit: "More reliable than single-source fact-checking"
    },
    {
      title: "Transparent Progress Tracking",
      description: "Watch promises evolve from commitment to reality with clear status updates and evidence-based progress tracking.",
      icon: "📊",
      benefit: "See the full journey of political promises"
    },
    {
      title: "Permanent, Tamper-Proof Records",
      description: "Once verified, promises are permanently recorded on decentralized infrastructure. They are tamper-proof until their defined expiration date.",
      icon: "🔒",
      benefit: "No more disappearing or altered promises"
    },
  ];

  const valueProps = [
    "Hold leaders accountable with clear evidence",
    "Make informed voting decisions",
    "Join a community dedicated to transparency",
    "Access verified information free from manipulation"
  ];

  return (
    <section className="w-full py-20 bg-gradient-to-b from-white to-[#EEEEEE] shadow-inset-1 relative overflow-hidden">
      
      <div className="max-w-7xl mx-auto px-4 relative z-10">
        {/* Title */}
        <div className="text-center mb-16 fade-in">
          <h2 className="text-4xl md:text-5xl font-bold">
            <span className="text-black">Why Choose </span>
            <span className="gradient-text">CivicCommit</span>
            <span className="text-black">?</span>
          </h2>
          <p className="mt-4 text-lg md:text-xl text-black/70 max-w-3xl mx-auto">
            We&apos;re building the most reliable system for political accountability, powered by people, secured by technology.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-16 items-center">
          {/* Images & Value Props */}
          <div className="flex-1 space-y-8">
            <div className="bg-white rounded-2xl p-6 shadow-elegant border-glow slide-up" style={{ animationDelay: "0.2s" }}>
              <h4 className="text-xl font-bold text-black mb-4">What You Gain:</h4>
              <ul className="space-y-3">
                {valueProps.map((prop, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span className="text-gray-700">{prop}</span>
                  </li>
                ))}
              </ul>
            </div>
            
            {/* Arkiv Powered Block - Retained the spirit of the suggested rewrite for consistency */}
            <div className="bg-gradient-to-r from-red-50 to-orange-50 rounded-xl p-6 border border-red-200 slide-up" style={{ animationDelay: "0.6s" }}>
              <h4 className="text-xl font-bold text-black mb-3">Powered by Arkiv: The Technology Advantage</h4>
              <p className="text-gray-700 mb-4">
                The <Link href="https://arkiv.network/" target="_blank" rel="noopener noreferrer" className="text-red-600 hover:underline font-semibold">Arkiv network</Link> guarantees promises and their evidence can&apos;t be silently altered - that&apos;s important so voters and journalists can verify claims during the election period.
              </p>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  <span className="text-black/60">Immutable records</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  <span className="text-black/60">Transparent verification</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  <span className="text-black/60">No central control</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-green-600">✓</span>
                  <span className="text-black/60">Global accessibility</span>
                </div>
              </div>
            </div>
          </div>

          {/* Features */}
          <div className="flex-1 space-y-8">
            {features.map((f, i) => (
              <div 
                key={i}
                className="p-6 rounded-xl bg-white/80 backdrop-blur-sm border-glow shadow-elegant hover:shadow-hover transition-all duration-300 slide-up"
                style={{ animationDelay: `${0.3 + i * 0.1}s` }}
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-elegant text-xl pulse-soft">
                    {f.icon}
                  </div>
                  <h3 className="text-2xl md:text-3xl font-semibold text-black">
                    {f.title}
                  </h3>
                </div>
                <p className="text-lg text-gray-700 leading-relaxed mb-3">{f.description}</p>
                <div className="flex items-center gap-2 text-sm text-green-700 font-medium">
                  <span>✓</span>
                  <span>{f.benefit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyCivicCommitSection;