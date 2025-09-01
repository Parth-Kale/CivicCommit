import React from "react";

const WhyCivicCommitSection: React.FC = () => {
  const features = [
    {
      title: "Trust through Decentralization",
      description: "Built on blockchain to ensure transparency and remove single points of failure.",
      icon: "🔒"
    },
    {
      title: "Immutable Commitments",
      description: "Once recorded, statements cannot be altered or deleted, creating a permanent record.",
      icon: "📜"
    },
    {
      title: "Public Accountability",
      description: "All commitments are accessible, allowing citizens to track and hold figures accountable.",
      icon: "👥"
    },
  ];

  return (
    <section className="w-full py-20 bg-gradient-to-b from-white to-[#EEEEEE] shadow-inset-1 relative overflow-hidden">
      {/* Background elements for consistency */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div className="absolute top-1/3 left-1/4 w-56 h-56 rounded-full bg-red-100 opacity-10 animate-pulse-soft" style={{ animationDelay: "1s" }}></div>
        <div className="absolute bottom-1/3 right-1/4 w-40 h-40 rounded-full bg-red-200 opacity-10 animate-pulse-soft" style={{ animationDelay: "2s" }}></div>
        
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
          <h2 className="text-4xl md:text-5xl font-bold">
            <span className="text-black">Why </span>
            <span className="gradient-text">CivicCommit</span>
            <span className="text-black">?</span>
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row gap-16 items-center">
          {/* Images */}
          <div className="flex-1 space-y-8">
            <img
              className="w-full max-w-lg rounded-2xl shadow-elegant hover:shadow-hover transition-all duration-500 slide-up"
              style={{ animationDelay: "0.2s" }}
              src="https://placehold.co/600x350/f6f6f6/000000?text=Decentralization"
              alt="Decentralization"
            />
            <img
              className="w-full max-w-lg rounded-2xl shadow-elegant hover:shadow-hover transition-all duration-500 slide-up"
              style={{ animationDelay: "0.4s" }}
              src="https://placehold.co/600x350/f6f6f6/000000?text=Transparency"
              alt="Transparency"
            />
          </div>

          {/* Features */}
          <div className="flex-1 space-y-8">
            {features.map((f, i) => (
              <div 
                key={i}
                className="p-6 rounded-xl bg-white/80 backdrop-blur-sm border-glow shadow-elegant hover:shadow-hover transition-all duration-300 slide-up"
                style={{ animationDelay: `${0.3 + i * 0.1}s` }}
              >
                <div className="flex items-center gap-4 mb-3">
                  <div className="w-12 h-12 flex items-center justify-center rounded-full bg-white shadow-elegant text-xl pulse-soft">
                    {f.icon}
                  </div>
                  <h3 className="text-2xl md:text-3xl font-semibold text-black">
                    {f.title}
                  </h3>
                </div>
                <p className="text-lg text-gray-700 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyCivicCommitSection;