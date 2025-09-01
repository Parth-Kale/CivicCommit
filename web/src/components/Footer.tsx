import React from "react";
import Link from "next/link";

const Footer: React.FC = () => {
  const footerSections = [
    {
      title: "Product",
      links: ["Public Directory", "Submit Statement", "Verification", "Docs"],
    },
    {
      title: "Company",
      links: ["About Us", "Team", "Blog", "Contact"],
    },
    {
      title: "Resources",
      links: ["Help Center", "API Docs", "Status", "Privacy Policy"],
    },
  ];

  const socials = [
    { name: "Twitter", href: "#", icon: "𝕏" },
    { name: "GitHub", href: "#", icon: "⚡" },
    { name: "Discord", href: "#", icon: "💬" },
    { name: "LinkedIn", href: "#", icon: "💼" },
  ];

  return (
    <footer className="w-full bg-[#F6F6F6] border-t border-gray-200 py-12">
      <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between gap-12">
        {/* Logo & Socials */}
        <div className="flex flex-col gap-6">
          <h3 className="text-xl font-bold text-black">CivicCommit</h3>
          <div className="flex gap-3">
            {socials.map((s, i) => (
              <a
                key={i}
                href={s.href}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white shadow hover:text-red-600 transition"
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
            <div key={i} className="space-y-3">
              <p className="text-sm font-semibold text-black">{sec.title}</p>
              <ul className="space-y-2">
                {sec.links.map((link, j) => (
                  <li key={j}>
                    <Link
                      href={`/${link.toLowerCase().replace(/\s+/g, "-")}`}
                      className="text-sm text-gray-600 hover:text-black transition"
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
    </footer>
  );
};

export default Footer;
