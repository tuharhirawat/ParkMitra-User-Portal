import { Car, Instagram, TwitterIcon, Linkedin } from "lucide-react";
import { Link } from "react-router-dom";

const companyLinks = [
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" },
  { name: "Terms", path: "/terms" },
  { name: "Privacy", path: "/privacy" },
];

const socialLinks = [
  { name: "Instagram", icon: Instagram, href: "#" },
  { name: "Twitter", icon: TwitterIcon, href: "#" },
  { name: "LinkedIn", icon: Linkedin, href: "#" },
];

const Footer = () => {
  return (
    <footer className="bg-footer text-footer-text border-t border-white/10">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center py-10 md:py-12 text-center">
          <Link
            to="/"
            className="flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-decorative rounded-control"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-control border border-brass-decorative/45 bg-white/[0.06]">
              <Car className="h-5 w-5 text-footer-text" aria-hidden="true" />
            </div>

            <span className="font-display text-2xl font-semibold tracking-tight text-footer-text">
              ParkMitra
            </span>
          </Link>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-footer-muted">
            Peer-to-peer parking marketplace helping travelers find trusted parking spaces from local hosts.
          </p>

          <div className="mt-6 flex items-center gap-3">
            {socialLinks.map((social) => {
              const Icon = social.icon;
              return (
                <a
                  key={social.name}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.name}
                  className="flex h-10 w-10 items-center justify-center rounded-control border border-white/15 bg-white/[0.03] text-footer-muted transition-[border-color,color,background-color] [transition-duration:160ms] ease-oxford hover:border-brass-decorative/60 hover:bg-white/[0.07] hover:text-footer-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-decorative"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              );
            })}
          </div>

          <nav aria-label="Footer" className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {companyLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className="text-sm font-medium text-footer-muted transition-colors [transition-duration:160ms] ease-oxford hover:text-footer-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass-decorative rounded-sm"
              >
                {link.name}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 py-6 text-[13px] text-footer-muted md:flex-row">
          <p>© {new Date().getFullYear()} ParkMitra. All rights reserved.</p>
          <p>Built for community-driven parking.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;