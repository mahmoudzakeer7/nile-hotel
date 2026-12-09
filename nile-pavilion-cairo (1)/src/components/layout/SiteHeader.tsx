import { Menu } from 'lucide-react';
import type { UserProfile } from '../../shared/types';

interface SiteHeaderProps {
  scrolled: boolean;
  user: UserProfile | null;
  activeView: 'storefront' | 'auth' | 'admin' | 'portal';
  onNavigateSection: (sectionId: string) => void;
  onOpenDrawer: () => void;
  onOpenReserve: () => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onOpenPortal: () => void;
}

export function SiteHeader({
  scrolled,
  user,
  activeView,
  onNavigateSection,
  onOpenDrawer,
  onOpenReserve,
  onOpenAuth,
  onOpenAdmin,
  onOpenPortal,
}: SiteHeaderProps) {
  const solidSurface = scrolled || activeView !== 'storefront';

  return (
    <header
      className={`fixed top-0 inset-x-0 z-40 transition-colors duration-300 ease-luxury ${
        solidSurface
          ? 'bg-[#f7f5f0]/95 backdrop-blur-md text-[#202321] border-b border-[#e8e4dc]'
          : 'bg-gradient-to-b from-[#202321]/70 to-transparent text-[#f7f5f0]'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-5 md:px-12 h-16 md:h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('top');
          }}
          className="font-display text-xl md:text-2xl font-semibold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a88d61]"
        >
          Nile Pavilion Cairo
        </a>

        {/* Zone 2: 5 Concise Single-Line Text Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
        >
          {[
            { label: 'Suites', id: 'suites' },
            { label: 'Offers', id: 'offers' },
            { label: 'Experiences', id: 'experiences' },
            { label: 'Dining', id: 'dining' },
            { label: 'Reviews', id: 'reviews' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigateSection(item.id)}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:border-[#a88d61] transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a88d61]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action Cluster (Account / Reserve / Drawer) */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={user.role === 'admin' ? onOpenAdmin : onOpenPortal}
              className={`hidden sm:inline-flex items-center px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors duration-200 cursor-pointer ${
                solidSurface
                  ? 'border-[#d6d0c4] text-[#202321] hover:border-[#263d35]'
                  : 'border-[#f7f5f0]/40 text-[#f7f5f0] hover:border-[#f7f5f0]'
              }`}
            >
              {user.role === 'admin' ? 'Admin Console' : 'My Stay'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className={`hidden sm:inline-flex items-center px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors duration-200 cursor-pointer ${
                solidSurface
                  ? 'border-[#d6d0c4] text-[#202321] hover:border-[#263d35]'
                  : 'border-[#f7f5f0]/40 text-[#f7f5f0] hover:border-[#f7f5f0]'
              }`}
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={onOpenReserve}
            className="px-4 py-2 text-xs font-semibold tracking-wide bg-[#263d35] text-[#f7f5f0] hover:bg-[#1c2f28] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a88d61]"
          >
            Reserve
          </button>

          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Open full navigation menu"
            className="p-2.5 -mr-2 inline-flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a88d61]"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
}
