import { useCallback, useEffect, useState } from 'react';
import type {
  AuthBootstrapStatus,
  GuestReview,
  PendingBookingSelection,
  Product,
  ProductCategory,
  UserProfile,
} from './shared/types';
import { api } from './lib/api';
import { SiteHeader } from './components/layout/SiteHeader';
import { NavigationDrawer } from './components/layout/NavigationDrawer';
import { SiteFooter } from './components/layout/SiteFooter';
import { HeroSection } from './components/home/HeroSection';
import { PersonalizedBanner } from './components/home/PersonalizedBanner';
import { StorefrontSections } from './components/home/StorefrontSections';
import { ReviewsSection } from './components/home/ReviewsSection';
import { ProductDetailModal } from './components/booking/ProductDetailModal';
import { BookingModal } from './components/booking/BookingModal';
import { AuthView } from './components/auth/AuthView';
import { GuestPortalView } from './components/guest/GuestPortalView';
import { AdminDashboardView } from './components/admin/AdminDashboardView';

type AppView = 'storefront' | 'auth' | 'portal' | 'admin';

function addDaysIso(days: number): string {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return date.toISOString().slice(0, 10);
}

export default function App() {
  const [view, setView] = useState<AppView>('storefront');
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [language, setLanguage] = useState<'en' | 'ar'>('en');

  const [bootstrap, setBootstrap] = useState<AuthBootstrapStatus | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<GuestReview[]>([]);
  const [user, setUser] = useState<UserProfile | null>(null);

  // Hero booking bar state
  const [checkIn, setCheckIn] = useState(() => addDaysIso(3));
  const [checkOut, setCheckOut] = useState(() => addDaysIso(6));
  const [guestsCount, setGuestsCount] = useState(2);
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');

  // Modals & pending booking flow across sign-in gate
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [pendingBooking, setPendingBooking] = useState<PendingBookingSelection | null>(null);

  const loadPublicCatalog = useCallback(async () => {
    const [bootRes, prodRes, revRes] = await Promise.all([
      api.getBootstrap(),
      api.getProducts(),
      api.getReviews(),
    ]);
    setBootstrap(bootRes);
    setProducts(prodRes.products);
    setReviews(revRes.reviews);
  }, []);

  useEffect(() => {
    void loadPublicCatalog();
  }, [loadPublicCatalog]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const handleNavigateSection = (sectionId: string) => {
    if (view !== 'storefront') {
      setView('storefront');
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
      return;
    }

    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const openBookingForProduct = (product?: Product) => {
    const fallback =
      product ||
      products.find((p) =>
        selectedCategory === 'all' ? p.active : p.category === selectedCategory && p.active
      ) ||
      products[0];

    if (!fallback) return;

    const selection: PendingBookingSelection = {
      productId: fallback.id,
      checkIn,
      checkOut: fallback.category === 'suite' ? checkOut : checkIn,
      timeSlot: fallback.category === 'suite' ? '15:00 Standard Check-in' : '18:30 Sunset Seating',
      guestsCount: Math.min(guestsCount, fallback.maxGuests),
      units: 1,
      promoCode: '',
      specialRequests: '',
    };

    // Enforce: user must sign in first if wanting to book
    if (!user) {
      setPendingBooking(selection);
      setView('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setPendingBooking(selection);
    setBookingOpen(true);
  };

  const handleRequireAuthFromBooking = (selection: PendingBookingSelection) => {
    setBookingOpen(false);
    setPendingBooking(selection);
    setView('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthenticated = (token: string, authenticatedUser: UserProfile) => {
    api.setToken(token);
    setUser(authenticatedUser);
    if (authenticatedUser.preferredLanguage) {
      setLanguage(authenticatedUser.preferredLanguage);
    }
    void loadPublicCatalog();

    if (pendingBooking) {
      setView('storefront');
      setBookingOpen(true);
      return;
    }

    if (authenticatedUser.role === 'admin') {
      setView('admin');
    } else {
      setView('storefront');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSignOut = () => {
    api.setToken(null);
    setUser(null);
    setPendingBooking(null);
    setView('storefront');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const defaultBookingSelection: PendingBookingSelection = pendingBooking || {
    productId: products[0]?.id || 'royal-nile-suite',
    checkIn,
    checkOut,
    timeSlot: '15:00 Standard Check-in',
    guestsCount,
    units: 1,
    promoCode: '',
    specialRequests: '',
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f7f5f0] text-[#202321]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#263d35] focus:text-[#f7f5f0] focus:text-xs"
      >
        Skip to content
      </a>

      <SiteHeader
        scrolled={scrolled}
        user={user}
        activeView={view}
        onNavigateSection={handleNavigateSection}
        onOpenDrawer={() => setDrawerOpen(true)}
        onOpenReserve={() => openBookingForProduct()}
        onOpenAuth={() => {
          setView('auth');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenAdmin={() => {
          setView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenPortal={() => {
          setView('portal');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <NavigationDrawer
        open={drawerOpen}
        user={user}
        language={language}
        onClose={() => setDrawerOpen(false)}
        onNavigateSection={handleNavigateSection}
        onOpenAuth={() => setView('auth')}
        onOpenPortal={() => setView('portal')}
        onOpenAdmin={() => setView('admin')}
        onOpenReserve={() => openBookingForProduct()}
        onToggleLanguage={setLanguage}
        onSignOut={handleSignOut}
      />

      <div id="main-content" className="flex-1">
        {view === 'auth' && (
          <AuthView
            bootstrap={bootstrap}
            pendingBooking={pendingBooking}
            products={products}
            onAuthenticated={handleAuthenticated}
            onCancel={() => setView('storefront')}
          />
        )}

        {view === 'portal' && user && (
          <GuestPortalView
            user={user}
            onUserUpdated={setUser}
            onBack={() => setView('storefront')}
            onSignOut={handleSignOut}
          />
        )}

        {view === 'admin' && user?.role === 'admin' && (
          <AdminDashboardView
            currentUser={user}
            onBackToStorefront={() => setView('storefront')}
            onProductsChanged={() => void loadPublicCatalog()}
            onSignOut={handleSignOut}
          />
        )}

        {view === 'storefront' && (
          <main>
            <HeroSection
              checkIn={checkIn}
              checkOut={checkOut}
              guestsCount={guestsCount}
              selectedCategory={selectedCategory}
              onChangeCheckIn={setCheckIn}
              onChangeCheckOut={setCheckOut}
              onChangeGuests={setGuestsCount}
              onChangeCategory={setSelectedCategory}
              onCheckAvailability={() => openBookingForProduct()}
              onNavigateSection={handleNavigateSection}
            />

            {user && (
              <PersonalizedBanner
                user={user}
                products={products}
                onSelectProduct={(p) => setDetailProduct(p)}
                onOpenPortal={() =>
                  setView(user.role === 'admin' ? 'admin' : 'portal')
                }
              />
            )}

            <StorefrontSections
              products={products}
              onViewProduct={(p) => setDetailProduct(p)}
              onReserveProduct={(p) => openBookingForProduct(p)}
            />

            <ReviewsSection
              products={products}
              reviews={reviews}
              user={user}
              onReviewCreated={(newRev) => setReviews((prev) => [newRev, ...prev])}
              onRequireAuth={() => {
                setView('auth');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </main>
        )}
      </div>

      {view === 'storefront' && (
        <SiteFooter
          language={language}
          onToggleLanguage={setLanguage}
          onNavigateSection={handleNavigateSection}
          onOpenAuth={() => {
            setView('auth');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      <ProductDetailModal
        product={detailProduct}
        reviews={reviews}
        onClose={() => setDetailProduct(null)}
        onReserve={(p) => openBookingForProduct(p)}
      />

      <BookingModal
        open={bookingOpen}
        products={products}
        initialSelection={defaultBookingSelection}
        user={user}
        onClose={() => setBookingOpen(false)}
        onRequireAuth={handleRequireAuthFromBooking}
        onReservationConfirmed={() => {
          setPendingBooking(null);
          void loadPublicCatalog();
        }}
      />
    </div>
  );
}
