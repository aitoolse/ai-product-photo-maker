import { useState } from 'react';
import { PORTAL_HOME_URL, PORTAL_LINKS, PORTAL_LOGO_URL } from '../types/studio';

export function PortalFooter() {
  const [logoError, setLogoError] = useState(false);

  return (
    <footer className="bg-white border-t border-[#E6E2DA] mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex flex-col gap-2">
          <a
            href={PORTAL_HOME_URL}
            className="inline-flex items-center w-fit focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F4E46] rounded-sm"
            aria-label="AiToolsE Home"
          >
            {!logoError ? (
              <img
                src={PORTAL_LOGO_URL}
                alt="AiToolsE"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="h-7 w-auto object-contain"
              />
            ) : (
              <span className="font-display text-base font-bold tracking-tight text-[#1A1917]">
                AiToolsE
              </span>
            )}
          </a>
          <p className="text-xs text-[#6B665F]">
            © {new Date().getFullYear()} AiToolsE. AI Product Photo Maker for e-commerce sellers.
          </p>
        </div>

        <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[#4A4640]">
          {PORTAL_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="whitespace-nowrap hover:text-[#1F4E46] hover:underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1F4E46] rounded-sm"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}
