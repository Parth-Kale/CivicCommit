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
              src="https://blog.qasource.com/hs-fs/hubfs/image/qe-organizations.jpg?width=640&name=qe-organizations.jpg"
              alt="Decentralization"
            />
            <img
              className="w-full max-w-lg rounded-2xl shadow-elegant hover:shadow-hover transition-all duration-500 slide-up"
              style={{ animationDelay: "0.4s" }}
              src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTrrMtScSIdavU7n7GMRbQIOpy-6f0XUz03eA&s"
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