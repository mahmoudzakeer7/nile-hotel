import { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Users } from 'lucide-react';
import type { ProductCategory } from '../../shared/types';
import { LuxuryImage } from '../ui/LuxuryImage';

interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'terrace',
    eyebrow: 'Garden City · Cairo, Egypt',
    title: 'Quiet Sanctuary Above the Nile',
    subtitle:
      'An intimate limestone residence along Corniche El Nil with twenty river-facing suites, candlelit terrace dining, and a private wooden felucca mooring.',
    image: '/src/assets/images/hero_nile_pavilion_1796407455323.jpg',
    imageAlt: 'Nile Pavilion Cairo limestone terrace illuminated by warm lanterns overlooking the Nile River at twilight',
  },
  {
    id: 'suite',
    eyebrow: 'Rooms & Suites · Garden City',
    title: 'Crafted in Egyptian Travertine and Linen',
    subtitle:
      'Private river balconies, bespoke walnut libraries, and unhurried butler hospitality overlooking Gezira Island.',
    image: '/src/assets/images/suite_royal_nile_1796407455329.jpg',
    imageAlt: 'Royal Nile Terrace Suite bedroom opening onto a golden hour river balcony',
  },
  {
    id: 'felucca',
    eyebrow: 'Curated Nile Experiences',
    title: 'Golden Hour Sails From Our Private Jetty',
    subtitle:
      'Step directly from the palm gardens onto our handcrafted wooden felucca as dusk settles across Cairo.',
    image: '/src/assets/images/experience_felucca_nile_1796407457186.jpg',
    imageAlt: 'Handcrafted wooden felucca sailing across the golden Nile River at sunset',
  },
];

interface HeroSectionProps {
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  selectedCategory: ProductCategory | 'all';
  onChangeCheckIn: (val: string) => void;
  onChangeCheckOut: (val: string) => void;
  onChangeGuests: (val: number) => void;
  onChangeCategory: (val: ProductCategory | 'all') => void;
  onCheckAvailability: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function HeroSection({
  checkIn,
  checkOut,
  guestsCount,
  selectedCategory,
  onChangeCheckIn,
  onChangeCheckOut,
  onChangeGuests,
  onChangeCategory,
  onCheckAvailability,
  onNavigateSection,
}: HeroSectionProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [dateError, setDateError] = useState('');

  const slide = HERO_SLIDES[slideIdx];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCategory === 'suite' && checkOut <= checkIn) {
      setDateError('Check-out date must be after check-in date.');
      return;
    }
    setDateError('');
    onCheckAvailability();
  };

  return (
    <section id="top" className="relative bg-[#202321] text-[#f7f5f0]">
      {/* Main Full-Bleed Visual Frame */}
      <div className="relative min-h-[78vh] md:min-h-[84vh] flex items-end overflow-hidden">
        <LuxuryImage
          src={slide.image}
          alt={slide.imageAlt}
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500 ease-luxury"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#202321]/90 via-[#202321]/40 to-[#202321]/25"
        />

        <div className="relative z-10 w-full max-w-[1440px] mx-auto px-5 md:px-12 pt-28 pb-12 md:pb-16 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="max-w-2xl space-y-4">
            <p className="text-xs md:text-sm tracking-[0.14em] uppercase text-[#cbb58e] font-medium">
              {slide.eyebrow}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.06] text-balance text-[#f7f5f0]">
              {slide.title}
            </h1>
            <p className="text-sm sm:text-base text-[#e8e4dc] max-w-xl leading-relaxed">
              {slide.subtitle}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onCheckAvailability}
                className="px-6 py-3 bg-[#263d35] text-[#f7f5f0] text-xs md:text-sm font-semibold tracking-wide hover:bg-[#1c2f28] border border-[#a88d61]/40 transition-colors cursor-pointer"
              >
                Check Availability
              </button>
              <div className="flex items-center gap-4 text-xs md:text-sm text-[#e8e4dc]">
                <button
                  type="button"
                  onClick={() => onNavigateSection('suites')}
                  className="hover:text-[#cbb58e] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Suites
                </button>
                <span aria-hidden="true" className="text-[#a88d61]">·</span>
                <button
                  type="button"
                  onClick={() => onNavigateSection('dining')}
                  className="hover:text-[#cbb58e] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Dining
                </button>
                <span aria-hidden="true" className="text-[#a88d61]">·</span>
                <button
                  type="button"
                  onClick={() => onNavigateSection('experiences')}
                  className="hover:text-[#cbb58e] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Experiences
                </button>
              </div>
            </div>
          </div>

          {/* Slide Controls */}
          <div className="flex items-center gap-3 self-start md:self-end shrink-0">
            <span className="font-mono-tabular text-xs text-[#e8e4dc] mr-1">
              0{slideIdx + 1} / 0{HERO_SLIDES.length}
            </span>
            <button
              type="button"
              aria-label="Previous hero photograph"
              onClick={() =>
                setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
              }
              className="w-10 h-10 flex items-center justify-center border border-[#f7f5f0]/30 hover:border-[#cbb58e] bg-[#202321]/40 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next hero photograph"
              onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
              className="w-10 h-10 flex items-center justify-center border border-[#f7f5f0]/30 hover:border-[#cbb58e] bg-[#202321]/40 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Full-Width 4-Column Booking Entry Bar Below Hero */}
      <div className="bg-[#ffffff] text-[#202321] border-b border-[#e8e4dc]">
        <form
          onSubmit={handleSubmit}
          className="max-w-[1440px] mx-auto px-5 md:px-12 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
        >
          <div>
            <label
              htmlFor="hero-checkin"
              className="flex items-center gap-1.5 text-xs font-medium text-[#6f716d] mb-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-[#a88d61]" />
              Check-In / Date
            </label>
            <input
              id="hero-checkin"
              type="date"
              value={checkIn}
              onChange={(e) => {
                setDateError('');
                onChangeCheckIn(e.target.value);
              }}
              className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] bg-[#f7f5f0]/50 font-mono-tabular focus:outline-none focus:border-[#263d35]"
              required
            />
          </div>

          <div>
            <label
              htmlFor="hero-checkout"
              className="flex items-center gap-1.5 text-xs font-medium text-[#6f716d] mb-1.5"
            >
              <Calendar className="w-3.5 h-3.5 text-[#a88d61]" />
              Check-Out
            </label>
            <input
              id="hero-checkout"
              type="date"
              value={checkOut}
              min={checkIn}
              onChange={(e) => {
                setDateError('');
                onChangeCheckOut(e.target.value);
              }}
              className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] bg-[#f7f5f0]/50 font-mono-tabular focus:outline-none focus:border-[#263d35]"
              required
            />
          </div>

          <div>
            <label
              htmlFor="hero-guests"
              className="flex items-center gap-1.5 text-xs font-medium text-[#6f716d] mb-1.5"
            >
              <Users className="w-3.5 h-3.5 text-[#a88d61]" />
              Guests
            </label>
            <select
              id="hero-guests"
              value={guestsCount}
              onChange={(e) => onChangeGuests(Number(e.target.value))}
              className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] bg-[#f7f5f0]/50 focus:outline-none focus:border-[#263d35]"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Guest' : 'Guests'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="hero-category"
              className="block text-xs font-medium text-[#6f716d] mb-1.5"
            >
              Reservation Type
            </label>
            <select
              id="hero-category"
              value={selectedCategory}
              onChange={(e) =>
                onChangeCategory(e.target.value as ProductCategory | 'all')
              }
              className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] bg-[#f7f5f0]/50 focus:outline-none focus:border-[#263d35]"
            >
              <option value="all">All Suites, Dining & Experiences</option>
              <option value="suite">Rooms & Suites</option>
              <option value="dining">Dining & Tea</option>
              <option value="experience">Curated Experiences</option>
              <option value="offer">Seasonal Offers</option>
            </select>
          </div>

          <div>
            <button
              type="submit"
              className="w-full py-2.5 px-5 bg-[#263d35] text-[#f7f5f0] text-sm font-semibold hover:bg-[#1c2f28] transition-colors cursor-pointer whitespace-nowrap"
            >
              Check Availability
            </button>
          </div>

          {dateError && (
            <p role="alert" className="sm:col-span-2 lg:col-span-5 text-xs text-[#dc2626]">
              {dateError}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
