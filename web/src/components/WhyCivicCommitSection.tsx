import React from "react";

const WhyCivicCommitSection: React.FC = () => {
  const features = [
    {
      title: "Trust through Decentralization",
      description:
        "Built on blockchain to ensure transparency and remove single points of failure.",
    },
    {
      title: "Immutable Commitments",
      description:
        "Once recorded, statements cannot be altered or deleted, creating a permanent record.",
    },
    {
      title: "Public Accountability",
      description:
        "All commitments are accessible, allowing citizens to track and hold figures accountable.",
    },
  ];

  return (
    <section className="w-full py-20 bg-[#EEEEEE]">
      <div className="max-w-7xl mx-auto px-4">
        {/* Title */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold">
            <span className="text-black">Why </span>
            <span className="text-red-600">CivicCommit</span>
            <span className="text-black">?</span>
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row gap-16 items-center">
          {/* Images */}
          <div className="flex-1 space-y-8">
            <img
              className="w-full max-w-lg rounded-2xl shadow-md"
              src="https://placehold.co/600x350/f6f6f6/000000?text=Decentralization"
              alt="Decentralization"
            />
            <img
              className="w-full max-w-lg rounded-2xl shadow-md"
              src="https://placehold.co/600x350/f6f6f6/000000?text=Transparency"
              alt="Transparency"
            />
          </div>

          {/* Features */}
          <div className="flex-1 space-y-8">
            {features.map((f, i) => (
              <div key={i}>
                <h3 className="text-2xl md:text-3xl font-semibold text-black mb-2">
                  {f.title}
                </h3>
                <p className="text-lg text-black/80">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyCivicCommitSection;
