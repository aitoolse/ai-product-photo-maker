import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PORTAL_HOME_URL, PORTAL_LINKS, PORTAL_LOGO_URL } from '../types/studio';

export function PortalHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="bg-white border-b border-[#E6E2DA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href={PORTAL_HOME_URL}
          className="inline-flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F4E46] rounded-sm"
          aria-label="AiToolsE Home"
        >
          {!logoError ? (
            <img
              src={PORTAL_LOGO_URL}
              alt="AiToolsE"
              referrerPolicy="no-referrer"
              onError={() => setLogoError(true)}
              className="h-8 sm:h-9 w-auto object-contain"
            />
          ) : (
            <span className="font-display text-lg font-bold tracking-tight text-[#1A1917] whitespace-nowrap">
              AiToolsE
            </span>
          )}
        </a>

        <nav
          aria-label="Main Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A4640]"
        >
          {PORTAL_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#1F4E46] hover:underline underline-offset-4 decoration-[#1F4E46]/40 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F4E46] rounded-sm"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-portal-menu"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E6E2DA] text-[#1A1917] hover:bg-[#FAF9F6] transition-colors focus-visible:outline-2 focus-visible:outline-[#1F4E46]"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-portal-menu"
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-[#E6E2DA] bg-white px-4 py-3"
        >
          <ul className="flex flex-col gap-1">
            {PORTAL_LINKS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#2E2B27] hover:bg-[#FAF9F6] hover:text-[#1F4E46] transition-colors"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
