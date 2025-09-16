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
            How it Works
          </h2>
        </div>

        <div className="flex flex-col lg:flex-row items-center gap-16">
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
              className="w-full max-w-lg rounded-2xl object-cover shadow-elegant hover:shadow-hover transition-all duration-500 slide-up"
              style={{ animationDelay: "0.6s" }}
              src="https://media.istockphoto.com/id/1182326712/photo/leadership-and-career-development-concept.jpg?s=612x612&w=0&k=20&c=Z50XHvlnWmjiNBb2Ci8WCmGqfmqomjF7w7JPxKa6FXQ="
              alt="Submit process illustration"
            />
            <img
              className="w-full max-w-lg rounded-2xl object-cover shadow-elegant hover:shadow-hover transition-all duration-500 slide-up"
              style={{ animationDelay: "0.8s" }}
              src="https://lab-training.com/wp-content/uploads/2017/12/Data-Scrutiny-is-important-before-reporting.jpg"
              alt="Verification process illustration"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;