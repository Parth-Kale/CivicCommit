import React from "react";
import Link from "next/link";

const Footer: React.FC = () => {
  const footerSections = [
    {
      title: "Product",
      links: ["Public Directory", "Submit", "Verificationinfo", "Docs"],
    },
    {
      title: "Company",
      links: ["aboutUs", "Team", "Blog", "Contact"],
    },
    {
      title: "Resources",
      links: ["Help Center", "API Docs", "Status", "Privacy Policy","userguide"],
    },
  ];

  const socials = [
    { name: "Twitter", href: "https://x.com/CivicCommit", icon: "𝕏" },
    { name: "GitHub", href: "#", icon: "⚡" },
    { name: "Discord", href: "https://discord.gg/u5ZdhwZv5M", icon: "💬" },
    { name: "LinkedIn", href: "#", icon: "💼" },
  ];

  return (
    <footer className="w-full bg-gradient-to-br from-black via-gray-900 to-black text-white py-16 border-t border-gray-800 fade-in">
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between gap-12">
        {/* Logo & Socials */}
        <div className="flex flex-col gap-6 slide-up">
          <h3 className="text-xl font-bold gradient-text">CivicCommit</h3>
          <p className="text-gray-400 max-w-xs">
            Building transparent democracy through decentralized commitment tracking.
          </p>
          <div className="flex gap-3">
            {socials.map((s, i) => (
              <a
                key={i}
                href={s.href}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-gray-800 shadow-button-1 hover:bg-red-600 hover:text-white transition-all duration-300 shadow-hover"
                aria-label={s.name}
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        {/* Links */}
        <div className="flex gap-12 flex-wrap">
          {footerSections.map((sec, i) => (
            <div key={i} className="space-y-3 slide-up" style={{ animationDelay: `${i * 0.1}s` }}>
              <p className="text-sm font-semibold text-white">{sec.title}</p>
              <ul className="space-y-2">
                {sec.links.map((link, j) => (
                  <li key={j}>
                    <Link
                      href={`/${link.toLowerCase().replace(/\s+/g, "-")}`}
                      className="text-sm text-gray-400 hover:text-white transition-all duration-300 hover:translate-x-1 block"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      
      {/* Bottom Copyright */}
      <div className="max-w-7xl mx-auto px-6 mt-12 pt-8 border-t border-gray-800 text-center slide-up" style={{ animationDelay: "0.4s" }}>
        <p className="text-gray-500 text-sm">
          © {new Date().getFullYear()} CivicCommit. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;