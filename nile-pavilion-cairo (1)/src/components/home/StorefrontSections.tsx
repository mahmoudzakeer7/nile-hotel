import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '../../shared/types';
import { LuxuryImage } from '../ui/LuxuryImage';

interface StorefrontSectionsProps {
  products: Product[];
  onViewProduct: (product: Product) => void;
  onReserveProduct: (product: Product) => void;
}

const EDITORIAL_STORIES = [
  {
    id: 'destination',
    chapter: '01. The Destination',
    title: 'Leafy Embassies and Quiet Corniche Walks in Garden City',
    body: 'Laid out in sweeping concentric streets a century ago, Garden City remains Cairo’s most composed riverfront enclave—shaded by royal palms, diplomatic villas, and immediate access to the Nile.',
    image: '/src/assets/images/hero_nile_pavilion_1796407455323.jpg',
    imageAlt: 'Garden City Nile Promenade illuminated by lanterns at twilight',
    targetCategory: 'suite' as const,
    cta: 'Explore Suites',
  },
  {
    id: 'heritage',
    chapter: '02. Local Heritage',
    title: 'Mamluk Stonework and Living Craft Workshop Visits',
    body: 'Our resident architectural historian opens private courtyard gates along Al-Muizz street in the stillness of early morning, introducing guests to third-generation brass and woodwork ateliers.',
    image: '/src/assets/images/experience_felucca_nile_1796407457186.jpg',
    imageAlt: 'Wooden Nile felucca gliding past Cairo skyline at sunset',
    targetCategory: 'experience' as const,
    cta: 'Discover Experiences',
  },
  {
    id: 'wellness',
    chapter: '03. Wellness & Stillness',
    title: 'Limestone Arches and Emerald Thermal Waters',
    body: 'Daylight enters the Sandstone Sanctuary through hand-carved mashrabiya lattices, warming mineral salt baths infused with Siwa botanicals and neroli blossom.',
    image: '/src/assets/images/spa_sandstone_sanctuary_1796407456572.jpg',
    imageAlt: 'Indoor sandstone thermal pool with emerald green tile reflections',
    targetCategory: 'experience' as const,
    cta: 'Reserve Sanctuary',
  },
  {
    id: 'dining',
    chapter: '04. Culinary Craft',
    title: 'Wood-Fired Hearth Cooking Overlooking Gezira Island',
    body: 'Seasonal Delta produce, line-caught Mediterranean fish, and regional olive oils come together beneath brass table lamps on El-Gezirah Nile Terrace.',
    image: '/src/assets/images/dining_nile_terrace_1796407456413.jpg',
    imageAlt: 'Candlelit fine-dining terrace along the Nile River',
    targetCategory: 'dining' as const,
    cta: 'Explore Dining',
  },
];

export function StorefrontSections({
  products,
  onViewProduct,
  onReserveProduct,
}: StorefrontSectionsProps) {
  const suites = products.filter((p) => p.category === 'suite');
  const offers = products.filter((p) => p.category === 'offer');
  const experiences = products.filter((p) => p.category === 'experience');
  const diningVenues = products.filter((p) => p.category === 'dining');

  const [suiteOffset, setSuiteOffset] = useState(0);
  const [storyIndex, setStoryIndex] = useState(0);

  const visibleSuite = suites[suiteOffset % Math.max(1, suites.length)];
  const currentStory = EDITORIAL_STORIES[storyIndex];

  return (
    <>
      {/* 5.3 Property Introduction */}
      <section
        id="overview"
        className="py-16 md:py-24 bg-[#f7f5f0] border-b border-[#e8e4dc]"
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-4 space-y-2">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#a88d61]">
              Garden City · Corniche El Nil
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#202321] text-balance">
              An Intimate River Residence Shaped by Light and Stone
            </h2>
          </div>

          <div className="lg:col-span-8 space-y-6">
            <p className="text-base md:text-lg text-[#202321]/85 leading-relaxed max-w-3xl">
              Set along a quiet bend of the Nile in Garden City, Nile Pavilion Cairo pairs
              twenty limestone suites with private river dining, a sandstone thermal sanctuary,
              and direct felucca departures from our palm courtyard. Every stay is tailored to your
              itinerary—calm, discreet, and effortlessly connected to Cairo’s cultural quarters.
            </p>

            <div className="pt-4 border-t border-[#e8e4dc] grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm">
              <div>
                <span className="block font-mono-tabular text-xl text-[#263d35] font-medium">20</span>
                <span className="text-xs text-[#6f716d]">Private Suites & Rooms</span>
              </div>
              <div>
                <span className="block font-mono-tabular text-xl text-[#263d35] font-medium">2</span>
                <span className="text-xs text-[#6f716d]">Riverfront Dining Venues</span>
              </div>
              <div>
                <span className="block font-mono-tabular text-xl text-[#263d35] font-medium">3</span>
                <span className="text-xs text-[#6f716d]">Curated Cairo Experiences</span>
              </div>
              <div>
                <span className="block font-mono-tabular text-xl text-[#263d35] font-medium">24h</span>
                <span className="text-xs text-[#6f716d]">Dedicated Concierge Desk</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5.4 Rooms & Suites Showcase */}
      <section
        id="suites"
        className="py-16 md:py-24 bg-[#ffffff] border-b border-[#e8e4dc]"
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-12 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#a88d61]">
                Accommodations
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium text-[#202321] text-balance">
                Rooms & Suites Overlooking the Nile and Palms
              </h2>
            </div>

            {suites.length > 1 && (
              <div className="flex items-center gap-3">
                <span className="font-mono-tabular text-xs text-[#6f716d]">
                  0{(suiteOffset % suites.length) + 1} / 0{suites.length}
                </span>
                <button
                  type="button"
                  aria-label="Previous suite"
                  onClick={() =>
                    setSuiteOffset((prev) => (prev - 1 + suites.length) % suites.length)
                  }
                  className="w-10 h-10 flex items-center justify-center border border-[#e8e4dc] hover:border-[#263d35] transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next suite"
                  onClick={() => setSuiteOffset((prev) => (prev + 1) % suites.length)}
                  className="w-10 h-10 flex items-center justify-center border border-[#e8e4dc] hover:border-[#263d35] transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Featured Carousel Spotlight */}
          {visibleSuite && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border border-[#e8e4dc] bg-[#f7f5f0]">
              <div className="lg:col-span-7 aspect-[4/3] lg:aspect-auto lg:min-h-[420px] overflow-hidden">
                <LuxuryImage
                  src={visibleSuite.image}
                  alt={visibleSuite.imageAlt}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-5 p-6 md:p-10 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <p className="text-xs text-[#6f716d]">{visibleSuite.subtitle}</p>
                  <h3 className="font-display text-3xl font-medium text-[#202321]">
                    {visibleSuite.name}
                  </h3>
                  <p className="text-sm text-[#6f716d] leading-relaxed">
                    {visibleSuite.description}
                  </p>
                  <p className="text-xs text-[#202321]/80 pt-2 border-t border-[#e8e4dc]">
                    {visibleSuite.specs.join(' · ')}
                  </p>
                </div>

                <div className="space-y-4 pt-4 border-t border-[#e8e4dc]">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="font-mono-tabular text-2xl font-medium text-[#202321]">
                        ${visibleSuite.priceUsd}
                      </span>
                      <span className="text-xs text-[#6f716d]"> / {visibleSuite.priceUnit}</span>
                    </div>
                    <span className="text-xs font-mono-tabular text-[#263d35]">
                      {visibleSuite.availableInventory} of {visibleSuite.totalInventory} available
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => onReserveProduct(visibleSuite)}
                      disabled={visibleSuite.availableInventory === 0}
                      className="flex-1 py-2.5 px-4 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {visibleSuite.availableInventory > 0 ? 'Check Availability & Reserve' : 'Fully Booked'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onViewProduct(visibleSuite)}
                      className="py-2.5 px-4 border border-[#202321]/30 text-xs font-semibold text-[#202321] hover:border-[#263d35] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Non-carousel complete suite comparison grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
            {suites.map((suite) => (
              <article
                key={suite.id}
                className="flex flex-col justify-between border border-[#e8e4dc] bg-[#ffffff]"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#e8e4dc]">
                    <LuxuryImage
                      src={suite.image}
                      alt={suite.imageAlt}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500 ease-luxury"
                    />
                  </div>
                  <div className="p-6 space-y-2.5">
                    <p className="text-xs text-[#6f716d]">
                      {suite.specs.slice(0, 3).join(' · ')}
                    </p>
                    <h3 className="font-display text-2xl font-medium text-[#202321]">
                      {suite.name}
                    </h3>
                    <p className="text-sm text-[#6f716d] leading-relaxed">{suite.summary}</p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-4 border-t border-[#e8e4dc] flex items-center justify-between gap-3">
                  <div>
                    <span className="font-mono-tabular text-base font-medium text-[#202321]">
                      ${suite.priceUsd}
                    </span>
                    <span className="text-xs text-[#6f716d]"> / {suite.priceUnit}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onViewProduct(suite)}
                      className="text-xs font-medium text-[#6f716d] hover:text-[#202321] underline underline-offset-4 cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onReserveProduct(suite)}
                      disabled={suite.availableInventory === 0}
                      className="px-3.5 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      Reserve
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5.5 Featured Offers */}
      <section
        id="offers"
        className="py-16 md:py-24 bg-[#f7f5f0] border-b border-[#e8e4dc]"
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-12 space-y-10">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#a88d61]">
              Seasonal Offers
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#202321] text-balance">
              Curated Residence Stays & Extended Retreats
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {offers.map((offer) => (
              <article
                key={offer.id}
                className="bg-[#ffffff] border border-[#e8e4dc] grid grid-cols-1 sm:grid-cols-12 items-stretch"
              >
                <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto overflow-hidden">
                  <LuxuryImage
                    src={offer.image}
                    alt={offer.imageAlt}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="sm:col-span-7 p-6 flex flex-col justify-between space-y-5">
                  <div className="space-y-2">
                    <p className="text-xs text-[#a88d61] font-medium">{offer.subtitle}</p>
                    <h3 className="font-display text-2xl font-medium text-[#202321]">
                      {offer.name}
                    </h3>
                    <p className="text-sm text-[#6f716d] leading-relaxed">{offer.summary}</p>
                    <p className="text-xs text-[#6f716d] pt-1">{offer.policies}</p>
                  </div>

                  <div className="pt-4 border-t border-[#e8e4dc] flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono-tabular text-lg font-medium text-[#202321]">
                        ${offer.priceUsd}
                      </span>
                      <span className="text-xs text-[#6f716d]"> / {offer.priceUnit}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onViewProduct(offer)}
                        className="text-xs font-medium text-[#6f716d] hover:text-[#202321] underline underline-offset-4 cursor-pointer"
                      >
                        Terms & Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onReserveProduct(offer)}
                        disabled={offer.availableInventory === 0}
                        className="px-4 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] transition-colors cursor-pointer"
                      >
                        Book Offer
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5.6 Experiences & Destination Discovery */}
      <section
        id="experiences"
        className="py-16 md:py-24 bg-[#ffffff] border-b border-[#e8e4dc]"
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-12 space-y-10">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#a88d61]">
              Destination Discovery
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#202321] text-balance">
              Nile Charters, Thermal Rituals & Historic Walks
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {experiences.map((exp) => (
              <article
                key={exp.id}
                className="flex flex-col justify-between border border-[#e8e4dc] bg-[#f7f5f0]/40"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden">
                    <LuxuryImage
                      src={exp.image}
                      alt={exp.imageAlt}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500 ease-luxury"
                    />
                  </div>
                  <div className="p-6 space-y-2.5">
                    <p className="text-xs text-[#6f716d]">{exp.specs.slice(0, 3).join(' · ')}</p>
                    <h3 className="font-display text-2xl font-medium text-[#202321]">
                      {exp.name}
                    </h3>
                    <p className="text-sm text-[#6f716d] leading-relaxed">{exp.summary}</p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-4 border-t border-[#e8e4dc] flex items-center justify-between">
                  <div>
                    <span className="font-mono-tabular text-base font-medium text-[#202321]">
                      ${exp.priceUsd}
                    </span>
                    <span className="text-xs text-[#6f716d]"> / {exp.priceUnit}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onViewProduct(exp)}
                      className="text-xs font-medium text-[#6f716d] hover:text-[#202321] underline underline-offset-4 cursor-pointer"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onReserveProduct(exp)}
                      disabled={exp.availableInventory === 0}
                      className="px-3.5 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] transition-colors cursor-pointer"
                    >
                      Schedule
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5.7 Editorial Story Carousel */}
      <section
        id="stories"
        className="py-16 md:py-24 bg-[#263d35] text-[#f7f5f0]"
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-12 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#f7f5f0]/15">
            <div className="flex flex-wrap gap-4">
              {EDITORIAL_STORIES.map((story, idx) => (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => setStoryIndex(idx)}
                  className={`text-xs font-medium pb-1 border-b transition-colors cursor-pointer whitespace-nowrap ${
                    idx === storyIndex
                      ? 'border-[#cbb58e] text-[#f7f5f0]'
                      : 'border-transparent text-[#cfc9bc]/70 hover:text-[#f7f5f0]'
                  }`}
                >
                  {story.chapter}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous editorial story"
                onClick={() =>
                  setStoryIndex(
                    (prev) => (prev - 1 + EDITORIAL_STORIES.length) % EDITORIAL_STORIES.length
                  )
                }
                className="w-9 h-9 flex items-center justify-center border border-[#f7f5f0]/25 hover:border-[#cbb58e] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next editorial story"
                onClick={() =>
                  setStoryIndex((prev) => (prev + 1) % EDITORIAL_STORIES.length)
                }
                className="w-9 h-9 flex items-center justify-center border border-[#f7f5f0]/25 hover:border-[#cbb58e] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 aspect-[16/10] overflow-hidden">
              <LuxuryImage
                src={currentStory.image}
                alt={currentStory.imageAlt}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-5 space-y-5">
              <p className="text-xs tracking-[0.14em] uppercase text-[#cbb58e]">
                {currentStory.chapter}
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium leading-tight text-balance">
                {currentStory.title}
              </h2>
              <p className="text-sm md:text-base text-[#e8e4dc]/85 leading-relaxed">
                {currentStory.body}
              </p>
              <button
                type="button"
                onClick={() => {
                  const firstMatch = products.find(
                    (p) => p.category === currentStory.targetCategory
                  );
                  if (firstMatch) onViewProduct(firstMatch);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#cbb58e] text-xs font-semibold text-[#f7f5f0] hover:bg-[#cbb58e] hover:text-[#202321] transition-colors cursor-pointer"
              >
                <span>{currentStory.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5.8 Dining Feature */}
      <section
        id="dining"
        className="py-16 md:py-24 bg-[#f7f5f0] border-b border-[#e8e4dc]"
      >
        <div className="max-w-[1440px] mx-auto px-5 md:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#a88d61]">
                Culinary & Gatherings
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium text-[#202321] text-balance">
                Dining Beside the River and Beneath Olive Trees
              </h2>
            </div>

            <p className="text-sm md:text-base text-[#6f716d] leading-relaxed">
              From seasonal six-course tastings on El-Gezirah Nile Terrace to unhurried afternoon
              tea in the Salon Botanique courtyard, every table reservation syncs automatically with
              your dietary profile and calendar.
            </p>

            <div className="divide-y divide-[#e8e4dc] border-y border-[#e8e4dc]">
              {diningVenues.map((venue) => (
                <div
                  key={venue.id}
                  className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <h3 className="font-display text-2xl font-medium text-[#202321]">
                      {venue.name}
                    </h3>
                    <p className="text-xs text-[#6f716d]">
                      {venue.subtitle} · ${venue.priceUsd} / {venue.priceUnit} ·{' '}
                      <span className="font-mono-tabular">
                        {venue.availableInventory} tables open
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => onViewProduct(venue)}
                      className="text-xs font-medium text-[#6f716d] hover:text-[#202321] underline underline-offset-4 cursor-pointer"
                    >
                      Menu & Info
                    </button>
                    <button
                      type="button"
                      onClick={() => onReserveProduct(venue)}
                      disabled={venue.availableInventory === 0}
                      className="px-4 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Reserve Table
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 aspect-[4/3] overflow-hidden border border-[#e8e4dc]">
            <LuxuryImage
              src="/src/assets/images/dining_nile_terrace_1796407456413.jpg"
              alt="El-Gezirah Nile Terrace evening table overlooking the river"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>
    </>
  );
}
