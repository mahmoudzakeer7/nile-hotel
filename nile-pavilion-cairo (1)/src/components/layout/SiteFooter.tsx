interface SiteFooterProps {
  language: 'en' | 'ar';
  onToggleLanguage: (lang: 'en' | 'ar') => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenAuth: () => void;
}

export function SiteFooter({
  language,
  onToggleLanguage,
  onNavigateSection,
  onOpenAuth,
}: SiteFooterProps) {
  return (
    <footer
      id="footer"
      className="bg-[#202321] text-[#e8e4dc] border-t border-[#323633] pt-16 pb-12"
    >
      <div className="max-w-[1440px] mx-auto px-5 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#343835]">
          <div className="md:col-span-5 space-y-4">
            <h2 className="font-display text-3xl text-[#f7f5f0] font-medium">
              Nile Pavilion Cairo
            </h2>
            <p className="text-sm text-[#b6b3ab] max-w-sm leading-relaxed">
              1089 Corniche El Nil, Garden City, Cairo 11519, Egypt. An intimate riverfront residence
              crafted in Egyptian travertine, walnut, and quiet hospitality.
            </p>
            <div className="text-xs text-[#a88d61] space-y-1 pt-2 font-mono-tabular">
              <p>Concierge Desk · +20 2 2791 6000</p>
              <p>Reservations · concierge@nilepavilion.cairo</p>
            </div>
          </div>

          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-semibold text-[#a88d61] tracking-wide">
              The Residence
            </p>
            <ul className="space-y-2.5 text-sm text-[#cfc9bc]">
              {[
                { label: 'Property Overview', id: 'overview' },
                { label: 'Rooms & Suites', id: 'suites' },
                { label: 'Featured Offers', id: 'offers' },
                { label: 'Curated Experiences', id: 'experiences' },
                { label: 'El-Gezirah Dining', id: 'dining' },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onNavigateSection(link.id)}
                    className="hover:text-[#f7f5f0] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-semibold text-[#a88d61] tracking-wide">
              Guest Services
            </p>
            <ul className="space-y-2.5 text-sm text-[#cfc9bc]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('reviews')}
                  className="hover:text-[#f7f5f0] transition-colors cursor-pointer"
                >
                  Guest Reviews
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="hover:text-[#f7f5f0] transition-colors cursor-pointer"
                >
                  Guest & Admin Sign In
                </button>
              </li>
              <li>
                <a
                  href="mailto:concierge@nilepavilion.cairo"
                  className="hover:text-[#f7f5f0] transition-colors"
                >
                  Private Events
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <p className="text-xs font-semibold text-[#a88d61] tracking-wide">
              Language
            </p>
            <div className="flex flex-col items-start gap-2 text-sm">
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`cursor-pointer transition-colors ${
                  language === 'en' ? 'text-[#f7f5f0] underline underline-offset-4' : 'text-[#8e8b84] hover:text-[#f7f5f0]'
                }`}
              >
                English (EN)
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('ar')}
                className={`cursor-pointer transition-colors ${
                  language === 'ar' ? 'text-[#f7f5f0] underline underline-offset-4' : 'text-[#8e8b84] hover:text-[#f7f5f0]'
                }`}
              >
                العربية (AR)
              </button>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8e8b84]">
          <p>© {new Date().getFullYear()} Nile Pavilion Cairo · Independent Luxury Residence</p>
          <p>Privacy · Accessibility · Terms of Residence</p>
        </div>
      </div>
    </footer>
  );
}
