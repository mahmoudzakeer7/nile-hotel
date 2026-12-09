import { ArrowRight } from 'lucide-react';
import type { Product, UserProfile } from '../../shared/types';

interface PersonalizedBannerProps {
  user: UserProfile;
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onOpenPortal: () => void;
}

export function PersonalizedBanner({
  user,
  products,
  onSelectProduct,
  onOpenPortal,
}: PersonalizedBannerProps) {
  const curatedProducts = products.filter((p) => user.featuredOfferIds.includes(p.id));

  return (
    <section
      aria-label="Personalized Guest Concierge Briefing"
      className="bg-[#f7f5f0] border-b border-[#e8e4dc]"
    >
      <div className="max-w-[1440px] mx-auto px-5 md:px-12 py-8 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6f716d]">
            <span className="font-semibold text-[#263d35]">Private Concierge Profile</span>
            <span aria-hidden="true">·</span>
            <span>{user.vipTier} Member</span>
            {user.conciergeServices.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{user.conciergeServices.join(' · ')}</span>
              </>
            )}
          </div>

          <h2 className="font-display text-2xl md:text-3xl font-medium text-[#202321]">
            {user.customWelcomeTitle || `Welcome back, ${user.fullName}`}
          </h2>

          {user.customWelcomeNote && (
            <p className="text-sm text-[#6f716d] max-w-2xl leading-relaxed">
              {user.customWelcomeNote}
            </p>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col sm:flex-row lg:justify-end items-start sm:items-center gap-4">
          {curatedProducts.slice(0, 1).map((offer) => (
            <button
              key={offer.id}
              type="button"
              onClick={() => onSelectProduct(offer)}
              className="text-left px-4 py-3 bg-[#ffffff] border border-[#e8e4dc] hover:border-[#a88d61] transition-colors cursor-pointer"
            >
              <span className="block text-[11px] text-[#a88d61] font-medium">
                Curated For Your Profile
              </span>
              <span className="block text-sm font-medium text-[#202321] mt-0.5">
                {offer.name}
              </span>
            </button>
          ))}

          <button
            type="button"
            onClick={onOpenPortal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-[#263d35] text-[#263d35] hover:bg-[#263d35] hover:text-[#f7f5f0] transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>My Itinerary & Preferences</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
