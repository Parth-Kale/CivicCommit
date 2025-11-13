import React from "react";
import Link from "next/link";

const PoweredByArkiv: React.FC = () => {
  const features = [
    {
      icon: "🔗",
      title: "Immutable Records",
      description: "Every statement is permanently stored on-chain, creating an unchangeable historical record."
    },
    {
      icon: "🌐",
      title: "Decentralized Trust",
      description: "No single authority controls the data. The network ensures transparency and accountability."
    },
    {
      icon: "⚡",
      title: "Real-Time Verification",
      description: "Instant validation and tracking of political commitments across the blockchain."
    },
    {
      icon: "🔒",
      title: "Secure & Private",
      description: "Cryptographic security ensures data integrity while protecting user privacy."
    }
  ];

  return (
    <section className="w-full py-24 bg-gradient-to-b from-white via-gray-50 to-white relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0">
        {/* Animated grid */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: `
            linear-gradient(to right, #000 2px, transparent 2px),
            linear-gradient(to bottom, #000 2px, transparent 2px)
          `,
          backgroundSize: '80px 80px',
          animation: 'gridSlide 20s linear infinite'
        }} />
        
        {/* Glowing orbs */}
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full opacity-20 blur-3xl animate-pulse-soft"></div>
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-purple-200 rounded-full opacity-20 blur-3xl animate-pulse-soft" style={{ animationDelay: "2s" }}></div>
        
        {/* Floating particles */}
        {[...Array(12)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-blue-500 rounded-full opacity-30"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animation: `float ${12 + Math.random() * 8}s infinite ease-in-out`,
              animationDelay: `${Math.random() * 5}s`,
            }}
          />
        ))}
      </div>

      <div className="max-w-7xl mx-auto px-4 relative z-10">
        {/* Header */}
        <div className="text-center mb-16 fade-in">
          <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-gradient-to-r from-blue-50 to-purple-50 rounded-full border border-blue-200 mb-6">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-semibold text-blue-700">Infrastructure</span>
          </div>
          
          <h2 className="text-5xl md:text-6xl font-bold mb-6">
            <span className="bg-gradient-to-r from-gray-900 via-blue-900 to-purple-900 bg-clip-text text-transparent">
              Powered by
            </span>
            <br />
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent text-6xl md:text-7xl">
              Arkiv
            </span>
          </h2>
          
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Built on a decentralized blockchain database that ensures transparency, 
            immutability, and trust in political accountability
          </p>
        </div>

        {/* Main Content Card */}
        <div className="max-w-5xl mx-auto mb-16">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl border border-gray-200 p-8 md:p-12 relative overflow-hidden group hover:shadow-3xl transition-all duration-500">
            {/* Decorative corner gradients */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-100 to-purple-100 opacity-30 rounded-full blur-3xl -mr-32 -mt-32 group-hover:opacity-50 transition-opacity duration-500"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-purple-100 to-blue-100 opacity-30 rounded-full blur-3xl -ml-32 -mb-32 group-hover:opacity-50 transition-opacity duration-500"></div>
            
            <div className="relative z-10">
              {/* Vision Statement */}
              <div className="flex items-start gap-6 mb-10">
                <div className="flex-shrink-0 w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <span className="text-3xl">🚀</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                    The Future of Political Transparency
                  </h3>
                  <p className="text-lg text-gray-700 leading-relaxed">
                    Web3 technology empowers citizens with unprecedented access to political data. 
                    Arkiv&apos;s blockchain infrastructure creates a permanent, tamper-proof ledger where 
                    every political commitment lives forever-accessible, verifiable, and accountable 
                    to the people it serves.
                  </p>
                </div>
              </div>

              {/* Tech Stack Visual */}
              <div className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-2xl p-6 border border-gray-200">
                <div className="flex flex-wrap items-center justify-center gap-4 md:gap-8">
                  <div className="flex items-center gap-3 px-6 py-3 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="font-semibold text-gray-800">Blockchain</span>
                  </div>
                  <div className="text-2xl text-gray-400">→</div>
                  <div className="flex items-center gap-3 px-6 py-3 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                    <span className="font-semibold text-gray-800">Arkiv DB</span>
                  </div>
                  <div className="text-2xl text-gray-400">→</div>
                  <div className="flex items-center gap-3 px-6 py-3 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="font-semibold text-gray-800">Civic Commit</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {features.map((feature, index) => (
            <div
              key={index}
              className="group bg-white/90 backdrop-blur-sm rounded-2xl p-6 shadow-elegant border border-gray-200 hover:border-blue-300 hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 slide-up"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="text-5xl mb-4 group-hover:scale-110 transition-transform duration-300">
                {feature.icon}
              </div>
              <h4 className="text-lg font-bold text-gray-900 mb-3">
                {feature.title}
              </h4>
              <p className="text-sm text-gray-600 leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        {/* Stats Row */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-3xl p-8 md:p-10 shadow-2xl mb-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center text-white">
            <div>
              <div className="text-4xl md:text-5xl font-bold mb-2">1000+</div>
              <div className="text-sm md:text-base text-blue-100">Statements aimed to track </div>
            </div>
            <div>
              <div className="text-4xl md:text-5xl font-bold mb-2">24/7</div>
              <div className="text-sm md:text-base text-blue-100">Network Uptime</div>
            </div>
            <div>
              <div className="text-4xl md:text-5xl font-bold mb-2">∞</div>
              <div className="text-sm md:text-base text-blue-100">Data Permanence</div>
            </div>
            <div>
              <div className="text-4xl md:text-5xl font-bold mb-2">100%</div>
              <div className="text-sm md:text-base text-blue-100">Transparency</div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center fade-in">
          <div className="inline-block bg-white/90 backdrop-blur-sm rounded-2xl p-8 shadow-elegant border border-gray-200">
            <p className="text-lg text-gray-700 mb-6 max-w-2xl">
              Experience the power of decentralized political accountability. 
              Built on cutting-edge blockchain technology for a transparent future.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <a
                href="https://arkiv.network/"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              >
                Learn More About Arkiv
                <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </a>
              <Link href="https://arkiv.network/docs">
              <button className="inline-flex items-center gap-3 px-8 py-4 bg-white text-gray-800 font-semibold rounded-xl border-2 border-gray-300 hover:border-blue-600 shadow-md hover:shadow-lg transform hover:scale-105 transition-all duration-300">
                <span className="text-2xl">📖</span>
                View Documentation
              </button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes float {
          0%, 100% { 
            transform: translateY(0) translateX(0); 
          }
          50% { 
            transform: translateY(-20px) translateX(10px); 
          }
        }
        
        @keyframes pulse-soft {
          0%, 100% { opacity: 0.2; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.05); }
        }
        
        @keyframes gridSlide {
          0% { transform: translateY(0); }
          100% { transform: translateY(80px); }
        }
        
        .animate-pulse-soft {
          animation: pulse-soft 6s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        
        .slide-up {
          animation: slideUp 0.6s ease-out backwards;
        }
        
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .fade-in {
          animation: fadeIn 0.8s ease-out;
        }
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        .shadow-elegant {
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08), 0 0 0 1px rgba(0, 0, 0, 0.05);
        }
        
        .shadow-2xl {
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
        }
        
        .shadow-3xl {
          box-shadow: 0 35px 60px -15px rgba(0, 0, 0, 0.3);
        }
      `}</style>
    </section>
  );
};

export default PoweredByArkiv;