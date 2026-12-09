export type UserRole = 'guest' | 'admin';
export type VipTier = 'Standard' | 'Nile Gold' | 'Patron';
export type ProductCategory = 'suite' | 'dining' | 'experience' | 'offer';
export type ReservationStatus = 'confirmed' | 'checked_in' | 'completed' | 'cancelled';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  vipTier: VipTier;
  phone: string;
  preferredLanguage: 'en' | 'ar';
  customWelcomeTitle: string;
  customWelcomeNote: string;
  conciergeServices: string[];
  featuredOfferIds: string[];
  dietaryNotes: string;
  roomPreferences: string;
  lastActiveAt: string;
  createdAt: string;
}

export interface Product {
  id: string;
  slug: string;
  category: ProductCategory;
  name: string;
  subtitle: string;
  summary: string;
  description: string;
  image: string;
  imageAlt: string;
  priceUsd: number;
  priceUnit: string;
  totalInventory: number;
  availableInventory: number;
  maxGuests: number;
  specs: string[];
  highlights: string[];
  policies: string;
  active: boolean;
  updatedAt: string;
}

export interface Reservation {
  id: string;
  bookingRef: string;
  userId: string;
  guestName: string;
  guestEmail: string;
  productId: string;
  productName: string;
  productCategory: ProductCategory;
  checkIn: string;
  checkOut: string;
  timeSlot: string;
  guestsCount: number;
  units: number;
  promoCode: string;
  specialRequests: string;
  subtotalUsd: number;
  taxUsd: number;
  totalUsd: number;
  status: ReservationStatus;
  clientEmailStatus: string;
  adminEmailStatus: string;
  createdAt: string;
}

export interface GuestReview {
  id: string;
  productId: string;
  productName?: string;
  userId: string;
  authorName: string;
  authorLocation: string;
  rating: number;
  title: string;
  comment: string;
  stayMonth: string;
  verifiedStay: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  actionType:
    | 'auth_signin'
    | 'auth_signup'
    | 'admin_claimed'
    | 'booking_created'
    | 'booking_status_updated'
    | 'email_client_sent'
    | 'email_admin_alert'
    | 'inventory_updated'
    | 'inventory_created'
    | 'profile_customized'
    | 'review_posted';
  targetType: string;
  targetId: string;
  summary: string;
  metadata?: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface EmailDispatch {
  id: string;
  recipientEmail: string;
  recipientRole: 'client' | 'admin';
  subject: string;
  bodyPreview: string;
  bookingRef: string;
  provider: 'n8n_mcp' | 'n8n_webhook' | 'preview_log';
  status: 'sent' | 'logged_preview' | 'failed';
  createdAt: string;
}

export interface AuthBootstrapStatus {
  supabaseConfigured: boolean;
  emailProviderConfigured: boolean;
  adminClaimed: boolean;
  adminPasscodeFromEnv: boolean;
  adminNotificationEmail: string;
  n8nMcpUrl: string;
  n8nTokenConfigured: boolean;
  n8nWorkflowIdConfigured: boolean;
}

export interface AnalyticsSummary {
  totalClients: number;
  activeClients30d: number;
  vipClients: number;
  totalReservations: number;
  confirmedReservations: number;
  checkedInReservations: number;
  totalRevenueUsd: number;
  averageBookingValueUsd: number;
  occupancyRatePct: number;
  averageRating: number;
  totalReviews: number;
  revenueByCategory: Array<{
    category: ProductCategory;
    label: string;
    revenueUsd: number;
    bookings: number;
  }>;
  inventoryUtilization: Array<{
    id: string;
    name: string;
    category: ProductCategory;
    totalInventory: number;
    availableInventory: number;
    reservedUnits: number;
    utilizationPct: number;
    priceUsd: number;
  }>;
  recentDailyBookings: Array<{
    date: string;
    bookings: number;
    revenueUsd: number;
  }>;
}

export interface PendingBookingSelection {
  productId: string;
  checkIn: string;
  checkOut: string;
  timeSlot: string;
  guestsCount: number;
  units: number;
  promoCode: string;
  specialRequests: string;
}
