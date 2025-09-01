import React from "react";

const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      title: "Submit",
      description:
        "Connect to the chain, and submit your statement with role and a link to the source document.",
      icon: "📤",
    },
    {
      title: "Verification",
      description:
        "Once submitted, the statement is verified by volunteers. Verified submissions appear in the Directory.",
      icon: "✅",
    },
    {
      title: "Repeat",
      description:
        "Keep submitting new commitments or responses. The registry grows stronger with every entry.",
      icon: "🔄",
    },
  ];

  return (
    <section className="w-full py-20 bg-[#FFFFFF]">
      <div className="max-w-7xl mx-auto px-4">
        {/* Title */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-black">
            How it Works
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row items-center gap-16">
          {/* Steps */}
          <div className="flex-1 space-y-12">
            {steps.map((step, index) => (
              <div key={index} className="flex items-start gap-6">
                <div className="w-14 h-14 flex items-center justify-center rounded-full bg-white shadow-md text-2xl">
                  {step.icon}
                </div>
                <div>
                  <h3 className="text-2xl md:text-3xl font-semibold text-black mb-2">
                    {step.title}
                  </h3>
                  <p className="text-lg md:text-xl text-black/80 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Illustration */}
          <div className="flex-1 space-y-8">
            <img
              className="w-full max-w-lg rounded-2xl object-cover shadow-lg"
              src="https://placehold.co/600x350/eeeeee/000000?text=Submit+Process"
              alt="Submit process illustration"
            />
            <img
              className="w-full max-w-lg rounded-2xl object-cover shadow-lg"
              src="https://placehold.co/600x350/eeeeee/000000?text=Verification+Flow"
              alt="Verification process illustration"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
