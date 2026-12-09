import { useEffect } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import type { UserProfile } from '../../shared/types';

interface NavigationDrawerProps {
  open: boolean;
  user: UserProfile | null;
  language: 'en' | 'ar';
  onClose: () => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenAuth: () => void;
  onOpenPortal: () => void;
  onOpenAdmin: () => void;
  onOpenReserve: () => void;
  onToggleLanguage: (lang: 'en' | 'ar') => void;
  onSignOut: () => void;
}

const DIRECTORY_LINKS = [
  { label: 'Overview', section: 'overview', note: 'Garden City Sanctuary' },
  { label: 'Rooms & Suites', section: 'suites', note: 'Nile & Courtyard Residences' },
  { label: 'Featured Offers', section: 'offers', note: 'Seasonal Packages' },
  { label: 'Experiences', section: 'experiences', note: 'Felucca, Hammam & Heritage' },
  { label: 'Editorial Stories', section: 'stories', note: 'Life Along the Corniche' },
  { label: 'Dining & Tea', section: 'dining', note: 'El-Gezirah & Salon Botanique' },
  { label: 'Guest Reviews', section: 'reviews', note: 'Verified Stay Impressions' },
  { label: 'Location & Contact', section: 'footer', note: '1089 Corniche El Nil' },
];

export function NavigationDrawer({
  open,
  user,
  language,
  onClose,
  onNavigateSection,
  onOpenAuth,
  onOpenPortal,
  onOpenAdmin,
  onOpenReserve,
  onToggleLanguage,
  onSignOut,
}: NavigationDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Property Navigation Menu"
      className="fixed inset-0 z-50 flex justify-end bg-[#202321]/50 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-[#f7f5f0] text-[#202321] h-full overflow-y-auto flex flex-col justify-between border-l border-[#e8e4dc] p-6 md:p-10">
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-[#e8e4dc]">
            <div>
              <p className="font-display text-2xl font-semibold">Nile Pavilion Cairo</p>
              <p className="text-xs text-[#6f716d] mt-0.5">Garden City · Corniche El Nil</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="p-2.5 border border-[#e8e4dc] hover:border-[#263d35] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="py-6 divide-y divide-[#e8e4dc]" aria-label="Full Property Directory">
            {DIRECTORY_LINKS.map((item) => (
              <button
                key={item.section}
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateSection(item.section);
                }}
                className="w-full py-3.5 flex items-center justify-between text-left group cursor-pointer"
              >
                <div>
                  <span className="font-display text-xl text-[#202321] group-hover:text-[#263d35] transition-colors">
                    {item.label}
                  </span>
                  <span className="block text-xs text-[#6f716d]">{item.note}</span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#a88d61] opacity-70 group-hover:opacity-100 transition-opacity" />
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-6 border-t border-[#e8e4dc] space-y-4">
          <div className="flex items-center justify-between text-xs text-[#6f716d]">
            <span>Language Preference</span>
            <div className="flex items-center gap-1 p-1 bg-[#e8e4dc]">
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  language === 'en' ? 'bg-[#ffffff] text-[#202321]' : 'text-[#6f716d]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('ar')}
                className={`px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  language === 'ar' ? 'bg-[#ffffff] text-[#202321]' : 'text-[#6f716d]'
                }`}
              >
                العربية
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenReserve();
              }}
              className="py-2.5 px-4 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] transition-colors cursor-pointer"
            >
              Check Availability
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (user.role === 'admin') {
                    onOpenAdmin();
                  } else {
                    onOpenPortal();
                  }
                }}
                className="py-2.5 px-4 border border-[#263d35] text-[#263d35] text-xs font-semibold hover:bg-[#263d35] hover:text-[#f7f5f0] transition-colors cursor-pointer"
              >
                {user.role === 'admin' ? 'Admin Dashboard' : 'My Stay & Profile'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="py-2.5 px-4 border border-[#263d35] text-[#263d35] text-xs font-semibold hover:bg-[#263d35] hover:text-[#f7f5f0] transition-colors cursor-pointer"
              >
                Sign In / Join
              </button>
            )}
          </div>

          {user && (
            <div className="flex items-center justify-between pt-2 text-xs text-[#6f716d]">
              <span className="truncate">Signed in as {user.fullName}</span>
              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="text-[#263d35] underline underline-offset-4 cursor-pointer shrink-0 ml-2"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
