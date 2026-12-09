import { EventEmitter } from 'node:events';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  ActivityLog,
  AnalyticsSummary,
  EmailDispatch,
  GuestReview,
  Product,
  ProductCategory,
  Reservation,
  ReservationStatus,
  UserProfile,
  VipTier,
} from '../src/shared/types.js';
import {
  ADMIN_ACCOUNT_SEED,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_EMAIL_DISPATCHES,
  INITIAL_GUEST_USERS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_RESERVATIONS,
  type StoredUserRecord,
} from './seedData.js';

interface LocalDatabaseState {
  users: StoredUserRecord[];
  products: Product[];
  reservations: Reservation[];
  reviews: GuestReview[];
  activityLogs: ActivityLog[];
  emailDispatches: EmailDispatch[];
  adminNotificationEmail: string;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'nile_pavilion_db.json');

export const activityBus = new EventEmitter();

export class HospitalityRepository {
  private supabaseAdmin: SupabaseClient | null = null;
  private supabaseConfigured = false;
  private state: LocalDatabaseState;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

    if (supabaseUrl && supabaseServiceKey) {
      this.supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      this.supabaseConfigured = true;
    }

    this.state = this.loadLocalState();
  }

  public isSupabaseConfigured(): boolean {
    return this.supabaseConfigured;
  }

  public getSupabaseClient(): SupabaseClient | null {
    return this.supabaseAdmin;
  }

  private loadLocalState(): LocalDatabaseState {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as LocalDatabaseState;
        if (parsed && Array.isArray(parsed.products) && Array.isArray(parsed.users)) {
          const existingAdminIdx = parsed.users.findIndex(
            (u) => u.email.toLowerCase() === ADMIN_ACCOUNT_SEED.email
          );
          if (existingAdminIdx === -1) {
            parsed.users.unshift(structuredClone(ADMIN_ACCOUNT_SEED));
            this.saveLocalState(parsed);
          } else if (
            parsed.users[existingAdminIdx].role !== 'admin' ||
            !parsed.users[existingAdminIdx].passwordHash
          ) {
            parsed.users[existingAdminIdx].role = 'admin';
            parsed.users[existingAdminIdx].passwordHash = ADMIN_ACCOUNT_SEED.passwordHash;
            this.saveLocalState(parsed);
          }
          if (
            !parsed.adminNotificationEmail ||
            parsed.adminNotificationEmail === 'concierge-admin@nilepavilion.cairo' ||
            parsed.adminNotificationEmail === 'mahmoud@admin.com'
          ) {
            parsed.adminNotificationEmail = 'mahmoudzakeer300@gmail.com';
            this.saveLocalState(parsed);
          }
          return parsed;
        }
      }
    } catch {
      // Fallback to clean seeded state if file is unreadable
    }

    const seeded: LocalDatabaseState = {
      users: structuredClone(INITIAL_GUEST_USERS),
      products: structuredClone(INITIAL_PRODUCTS),
      reservations: structuredClone(INITIAL_RESERVATIONS),
      reviews: structuredClone(INITIAL_REVIEWS),
      activityLogs: structuredClone(INITIAL_ACTIVITY_LOGS),
      emailDispatches: structuredClone(INITIAL_EMAIL_DISPATCHES),
      adminNotificationEmail:
        process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || 'mahmoudzakeer300@gmail.com',
    };
    this.saveLocalState(seeded);
    return seeded;
  }

  private saveLocalState(nextState: LocalDatabaseState = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(nextState, null, 2), 'utf8');
    } catch {
      // Keep in-memory state if filesystem is read-only
    }
  }

  private sanitizeUser(record: StoredUserRecord): UserProfile {
    const { passwordHash: _ignored, ...safe } = record;
    return safe;
  }

  public getAdminNotificationEmail(): string {
    if (process.env.ADMIN_NOTIFICATION_EMAIL?.trim()) {
      return process.env.ADMIN_NOTIFICATION_EMAIL.trim();
    }
    return this.state.adminNotificationEmail || 'mahmoudzakeer300@gmail.com';
  }

  public hasClaimedAdmin(): boolean {
    return this.state.users.some((u) => u.role === 'admin' && Boolean(u.passwordHash));
  }

  public async getUserByEmail(email: string): Promise<StoredUserRecord | null> {
    const normalized = email.trim().toLowerCase();
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('user_profiles')
        .select('*')
        .eq('email', normalized)
        .maybeSingle();
      if (data) {
        return this.mapSupabaseUser(data);
      }
    }
    return this.state.users.find((u) => u.email.toLowerCase() === normalized) || null;
  }

  public async getUserById(id: string): Promise<StoredUserRecord | null> {
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('user_profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (data) {
        return this.mapSupabaseUser(data);
      }
    }
    return this.state.users.find((u) => u.id === id) || null;
  }

  private mapSupabaseUser(row: Record<string, unknown>): StoredUserRecord {
    return {
      id: String(row.id),
      email: String(row.email),
      fullName: String(row.full_name ?? ''),
      role: (row.role === 'admin' ? 'admin' : 'guest'),
      vipTier: (row.vip_tier as VipTier) || 'Standard',
      phone: String(row.phone ?? ''),
      preferredLanguage: row.preferred_language === 'ar' ? 'ar' : 'en',
      customWelcomeTitle: String(row.custom_welcome_title ?? ''),
      customWelcomeNote: String(row.custom_welcome_note ?? ''),
      conciergeServices: Array.isArray(row.concierge_services)
        ? row.concierge_services.map(String)
        : [],
      featuredOfferIds: Array.isArray(row.featured_offer_ids)
        ? row.featured_offer_ids.map(String)
        : [],
      dietaryNotes: String(row.dietary_notes ?? ''),
      roomPreferences: String(row.room_preferences ?? ''),
      passwordHash: String(row.password_hash ?? ''),
      lastActiveAt: String(row.last_active_at ?? new Date().toISOString()),
      createdAt: String(row.created_at ?? new Date().toISOString()),
    };
  }

  public async createUser(input: {
    email: string;
    fullName: string;
    passwordHash: string;
    role: 'guest' | 'admin';
    phone?: string;
  }): Promise<UserProfile> {
    const now = new Date().toISOString();
    const record: StoredUserRecord = {
      id: crypto.randomUUID(),
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      role: input.role,
      vipTier: input.role === 'admin' ? 'Patron' : 'Standard',
      phone: input.phone?.trim() || '',
      preferredLanguage: 'en',
      customWelcomeTitle:
        input.role === 'admin'
          ? 'Executive Property Console'
          : `Welcome to Nile Pavilion Cairo, ${input.fullName.trim().split(' ')[0]}`,
      customWelcomeNote:
        input.role === 'admin'
          ? 'Full administrative access to client operations, inventory, and live alerts.'
          : 'Your private Garden City concierge profile is active. Share room or dietary preferences anytime.',
      conciergeServices: ['Complimentary Welcome Tea', 'Express Digital Check-In'],
      featuredOfferIds: ['nile-extended-retreat'],
      dietaryNotes: '',
      roomPreferences: '',
      passwordHash: input.passwordHash,
      lastActiveAt: now,
      createdAt: now,
    };

    if (this.supabaseAdmin) {
      await this.supabaseAdmin.from('user_profiles').insert({
        id: record.id,
        email: record.email,
        full_name: record.fullName,
        role: record.role,
        vip_tier: record.vipTier,
        password_hash: record.passwordHash,
        phone: record.phone,
        preferred_language: record.preferredLanguage,
        custom_welcome_title: record.customWelcomeTitle,
        custom_welcome_note: record.customWelcomeNote,
        concierge_services: record.conciergeServices,
        featured_offer_ids: record.featuredOfferIds,
        last_active_at: record.lastActiveAt,
        created_at: record.createdAt,
      });
    }

    const existingIdx = this.state.users.findIndex((u) => u.email === record.email);
    if (existingIdx >= 0) {
      this.state.users[existingIdx] = record;
    } else {
      this.state.users.unshift(record);
    }
    if (record.role === 'admin' && !process.env.ADMIN_NOTIFICATION_EMAIL) {
      this.state.adminNotificationEmail = record.email;
    }
    this.saveLocalState();
    return this.sanitizeUser(record);
  }

  public async touchUserActivity(userId: string): Promise<void> {
    const now = new Date().toISOString();
    const user = this.state.users.find((u) => u.id === userId);
    if (user) {
      user.lastActiveAt = now;
      this.saveLocalState();
    }
    if (this.supabaseAdmin) {
      await this.supabaseAdmin
        .from('user_profiles')
        .update({ last_active_at: now })
        .eq('id', userId);
    }
  }

  public async listUsers(): Promise<UserProfile[]> {
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });
      if (data && data.length > 0) {
        return data.map((row) => this.sanitizeUser(this.mapSupabaseUser(row)));
      }
    }
    return this.state.users.map((u) => this.sanitizeUser(u));
  }

  public async updateUserProfile(
    userId: string,
    patch: Partial<
      Pick<
        UserProfile,
        | 'fullName'
        | 'phone'
        | 'preferredLanguage'
        | 'vipTier'
        | 'role'
        | 'customWelcomeTitle'
        | 'customWelcomeNote'
        | 'conciergeServices'
        | 'featuredOfferIds'
        | 'dietaryNotes'
        | 'roomPreferences'
      >
    >
  ): Promise<UserProfile | null> {
    const user = this.state.users.find((u) => u.id === userId);
    if (!user) return null;

    if (patch.fullName !== undefined) user.fullName = patch.fullName;
    if (patch.phone !== undefined) user.phone = patch.phone;
    if (patch.preferredLanguage !== undefined) user.preferredLanguage = patch.preferredLanguage;
    if (patch.vipTier !== undefined) user.vipTier = patch.vipTier;
    if (patch.role !== undefined) user.role = patch.role;
    if (patch.customWelcomeTitle !== undefined) user.customWelcomeTitle = patch.customWelcomeTitle;
    if (patch.customWelcomeNote !== undefined) user.customWelcomeNote = patch.customWelcomeNote;
    if (patch.conciergeServices !== undefined) user.conciergeServices = patch.conciergeServices;
    if (patch.featuredOfferIds !== undefined) user.featuredOfferIds = patch.featuredOfferIds;
    if (patch.dietaryNotes !== undefined) user.dietaryNotes = patch.dietaryNotes;
    if (patch.roomPreferences !== undefined) user.roomPreferences = patch.roomPreferences;
    this.saveLocalState();

    if (this.supabaseAdmin) {
      await this.supabaseAdmin
        .from('user_profiles')
        .update({
          full_name: user.fullName,
          phone: user.phone,
          preferred_language: user.preferredLanguage,
          vip_tier: user.vipTier,
          role: user.role,
          custom_welcome_title: user.customWelcomeTitle,
          custom_welcome_note: user.customWelcomeNote,
          concierge_services: user.conciergeServices,
          featured_offer_ids: user.featuredOfferIds,
          dietary_notes: user.dietaryNotes,
          room_preferences: user.roomPreferences,
        })
        .eq('id', userId);
    }

    return this.sanitizeUser(user);
  }

  private mapSupabaseProduct(row: Record<string, unknown>): Product {
    return {
      id: String(row.id),
      slug: String(row.slug),
      category: row.category as ProductCategory,
      name: String(row.name),
      subtitle: String(row.subtitle ?? ''),
      summary: String(row.summary),
      description: String(row.description),
      image: String(row.image),
      imageAlt: String(row.image_alt),
      priceUsd: Number(row.price_usd),
      priceUnit: String(row.price_unit),
      totalInventory: Number(row.total_inventory),
      availableInventory: Number(row.available_inventory),
      maxGuests: Number(row.max_guests),
      specs: Array.isArray(row.specs) ? row.specs.map(String) : [],
      highlights: Array.isArray(row.highlights) ? row.highlights.map(String) : [],
      policies: String(row.policies ?? ''),
      active: Boolean(row.active),
      updatedAt: String(row.updated_at ?? new Date().toISOString()),
    };
  }

  public async listProducts(includeInactive = false): Promise<Product[]> {
    if (this.supabaseAdmin) {
      const query = this.supabaseAdmin.from('products').select('*');
      const { data } = includeInactive ? await query : await query.eq('active', true);
      if (data && data.length > 0) {
        return data.map((row) => this.mapSupabaseProduct(row));
      }
    }
    return includeInactive
      ? this.state.products
      : this.state.products.filter((p) => p.active);
  }

  public async getProductById(productId: string): Promise<Product | null> {
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('products')
        .select('*')
        .eq('id', productId)
        .maybeSingle();
      if (data) {
        return this.mapSupabaseProduct(data);
      }
    }
    return this.state.products.find((p) => p.id === productId) || null;
  }

  public async updateProduct(
    productId: string,
    patch: Partial<Product>
  ): Promise<Product | null> {
    const product = this.state.products.find((p) => p.id === productId);
    if (!product) return null;

    if (patch.name !== undefined) product.name = patch.name;
    if (patch.subtitle !== undefined) product.subtitle = patch.subtitle;
    if (patch.summary !== undefined) product.summary = patch.summary;
    if (patch.description !== undefined) product.description = patch.description;
    if (patch.priceUsd !== undefined) product.priceUsd = Math.max(0, Number(patch.priceUsd));
    if (patch.totalInventory !== undefined) {
      product.totalInventory = Math.max(0, Math.floor(Number(patch.totalInventory)));
    }
    if (patch.availableInventory !== undefined) {
      product.availableInventory = Math.max(
        0,
        Math.min(product.totalInventory, Math.floor(Number(patch.availableInventory)))
      );
    }
    if (patch.maxGuests !== undefined) {
      product.maxGuests = Math.max(1, Math.floor(Number(patch.maxGuests)));
    }
    if (patch.active !== undefined) product.active = Boolean(patch.active);
    product.updatedAt = new Date().toISOString();

    this.saveLocalState();
    if (this.supabaseAdmin) {
      await this.supabaseAdmin
        .from('products')
        .update({
          name: product.name,
          subtitle: product.subtitle,
          summary: product.summary,
          description: product.description,
          price_usd: product.priceUsd,
          total_inventory: product.totalInventory,
          available_inventory: product.availableInventory,
          max_guests: product.maxGuests,
          active: product.active,
          updated_at: product.updatedAt,
        })
        .eq('id', productId);
    }
    return product;
  }

  public async createProduct(
    input: Omit<Product, 'id' | 'slug' | 'updatedAt'>
  ): Promise<Product> {
    const baseSlug = input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
    const created: Product = {
      ...input,
      id,
      slug: id,
      updatedAt: new Date().toISOString(),
    };
    this.state.products.unshift(created);
    this.saveLocalState();
    if (this.supabaseAdmin) {
      await this.supabaseAdmin.from('products').insert({
        id: created.id,
        slug: created.slug,
        category: created.category,
        name: created.name,
        subtitle: created.subtitle,
        summary: created.summary,
        description: created.description,
        image: created.image,
        image_alt: created.imageAlt,
        price_usd: created.priceUsd,
        price_unit: created.priceUnit,
        total_inventory: created.totalInventory,
        available_inventory: created.availableInventory,
        max_guests: created.maxGuests,
        specs: created.specs,
        highlights: created.highlights,
        policies: created.policies,
        active: created.active,
        updated_at: created.updatedAt,
      });
    }
    return created;
  }

  public async createReservation(input: {
    user: UserProfile;
    product: Product;
    checkIn: string;
    checkOut: string;
    timeSlot: string;
    guestsCount: number;
    units: number;
    promoCode: string;
    specialRequests: string;
  }): Promise<Reservation> {
    const { user, product, checkIn, checkOut, timeSlot, guestsCount, units, promoCode, specialRequests } =
      input;

    if (product.availableInventory < units) {
      throw new Error(`Only ${product.availableInventory} unit(s) currently available for ${product.name}.`);
    }

    const startMs = new Date(`${checkIn}T00:00:00Z`).getTime();
    const endMs = new Date(`${checkOut}T00:00:00Z`).getTime();
    const dayCount =
      product.category === 'suite'
        ? Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)))
        : 1;

    const multiplier =
      product.category === 'dining'
        ? guestsCount
        : product.category === 'suite'
          ? dayCount * units
          : units;

    let subtotal = product.priceUsd * multiplier;
    const cleanPromo = promoCode.trim().toUpperCase();
    if (cleanPromo === 'NILE10' || cleanPromo === 'NILEGOLD') {
      subtotal = Number((subtotal * 0.9).toFixed(2));
    }
    const taxUsd = Number((subtotal * 0.14).toFixed(2));
    const totalUsd = Number((subtotal + taxUsd).toFixed(2));

    const bookingRef = `NP-${new Date().toISOString().slice(2, 4)}${new Date().toISOString().slice(5, 7)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const reservation: Reservation = {
      id: crypto.randomUUID(),
      bookingRef,
      userId: user.id,
      guestName: user.fullName,
      guestEmail: user.email,
      productId: product.id,
      productName: product.name,
      productCategory: product.category,
      checkIn,
      checkOut,
      timeSlot: timeSlot || (product.category === 'suite' ? '15:00 Check-in' : '19:00 Evening'),
      guestsCount,
      units,
      promoCode: cleanPromo,
      specialRequests,
      subtotalUsd: Number(subtotal.toFixed(2)),
      taxUsd,
      totalUsd,
      status: 'confirmed',
      clientEmailStatus: 'pending',
      adminEmailStatus: 'pending',
      createdAt: new Date().toISOString(),
    };

    // Decrement inventory atomically
    product.availableInventory = Math.max(0, product.availableInventory - units);
    product.updatedAt = new Date().toISOString();

    this.state.reservations.unshift(reservation);
    this.saveLocalState();

    if (this.supabaseAdmin) {
      await this.supabaseAdmin.from('reservations').insert({
        id: reservation.id,
        booking_ref: reservation.bookingRef,
        user_id: reservation.userId,
        guest_name: reservation.guestName,
        guest_email: reservation.guestEmail,
        product_id: reservation.productId,
        product_name: reservation.productName,
        product_category: reservation.productCategory,
        check_in: reservation.checkIn,
        check_out: reservation.checkOut,
        time_slot: reservation.timeSlot,
        guests_count: reservation.guestsCount,
        units: reservation.units,
        promo_code: reservation.promoCode,
        special_requests: reservation.specialRequests,
        subtotal_usd: reservation.subtotalUsd,
        tax_usd: reservation.taxUsd,
        total_usd: reservation.totalUsd,
        status: reservation.status,
        client_email_status: reservation.clientEmailStatus,
        admin_email_status: reservation.adminEmailStatus,
        created_at: reservation.createdAt,
      });
      await this.supabaseAdmin
        .from('products')
        .update({
          available_inventory: product.availableInventory,
          updated_at: product.updatedAt,
        })
        .eq('id', product.id);
    }

    return reservation;
  }

  public async updateReservationEmailStatuses(
    reservationId: string,
    clientEmailStatus: string,
    adminEmailStatus: string
  ): Promise<void> {
    const res = this.state.reservations.find((r) => r.id === reservationId);
    if (res) {
      res.clientEmailStatus = clientEmailStatus;
      res.adminEmailStatus = adminEmailStatus;
      this.saveLocalState();
    }
    if (this.supabaseAdmin) {
      await this.supabaseAdmin
        .from('reservations')
        .update({
          client_email_status: clientEmailStatus,
          admin_email_status: adminEmailStatus,
        })
        .eq('id', reservationId);
    }
  }

  private mapSupabaseReservation(row: Record<string, unknown>): Reservation {
    return {
      id: String(row.id),
      bookingRef: String(row.booking_ref),
      userId: String(row.user_id),
      guestName: String(row.guest_name),
      guestEmail: String(row.guest_email),
      productId: String(row.product_id),
      productName: String(row.product_name),
      productCategory: row.product_category as ProductCategory,
      checkIn: String(row.check_in),
      checkOut: String(row.check_out),
      timeSlot: String(row.time_slot ?? ''),
      guestsCount: Number(row.guests_count),
      units: Number(row.units),
      promoCode: String(row.promo_code ?? ''),
      specialRequests: String(row.special_requests ?? ''),
      subtotalUsd: Number(row.subtotal_usd),
      taxUsd: Number(row.tax_usd),
      totalUsd: Number(row.total_usd),
      status: row.status as ReservationStatus,
      clientEmailStatus: String(row.client_email_status ?? 'sent'),
      adminEmailStatus: String(row.admin_email_status ?? 'sent'),
      createdAt: String(row.created_at ?? new Date().toISOString()),
    };
  }

  public async updateReservationStatus(
    reservationId: string,
    status: ReservationStatus
  ): Promise<Reservation | null> {
    const res = this.state.reservations.find((r) => r.id === reservationId);
    if (!res) return null;

    const prevStatus = res.status;
    res.status = status;

    if (status === 'cancelled' && prevStatus !== 'cancelled') {
      const product = this.state.products.find((p) => p.id === res.productId);
      if (product) {
        product.availableInventory = Math.min(
          product.totalInventory,
          product.availableInventory + res.units
        );
        if (this.supabaseAdmin) {
          await this.supabaseAdmin
            .from('products')
            .update({ available_inventory: product.availableInventory })
            .eq('id', product.id);
        }
      }
    }
    this.saveLocalState();
    if (this.supabaseAdmin) {
      await this.supabaseAdmin
        .from('reservations')
        .update({ status })
        .eq('id', reservationId);
    }
    return res;
  }

  public async getReservationByRef(bookingRef: string): Promise<Reservation | null> {
    const cleanRef = bookingRef.trim().toUpperCase();
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('reservations')
        .select('*')
        .ilike('booking_ref', cleanRef)
        .maybeSingle();
      if (data) {
        return this.mapSupabaseReservation(data);
      }
    }
    return (
      this.state.reservations.find(
        (r) => r.bookingRef.toUpperCase() === cleanRef
      ) || null
    );
  }

  public async listReservationsForUser(userId: string): Promise<Reservation[]> {
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('reservations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (data && data.length > 0) {
        return data.map((row) => this.mapSupabaseReservation(row));
      }
    }
    return this.state.reservations.filter((r) => r.userId === userId);
  }

  public async listAllReservations(): Promise<Reservation[]> {
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('reservations')
        .select('*')
        .order('created_at', { ascending: false });
      if (data && data.length > 0) {
        return data.map((row) => this.mapSupabaseReservation(row));
      }
    }
    return this.state.reservations;
  }

  public async listReviews(productId?: string): Promise<GuestReview[]> {
    const list = productId
      ? this.state.reviews.filter((r) => r.productId === productId)
      : this.state.reviews;
    return list.map((review) => {
      const product = this.state.products.find((p) => p.id === review.productId);
      return {
        ...review,
        productName: review.productName || product?.name || 'Nile Pavilion Residence',
      };
    });
  }

  public async createReview(input: {
    user: UserProfile;
    product: Product;
    rating: number;
    title: string;
    comment: string;
    authorLocation?: string;
  }): Promise<GuestReview> {
    const hasBooking = this.state.reservations.some(
      (r) => r.userId === input.user.id && r.productId === input.product.id && r.status !== 'cancelled'
    );

    const stayMonth = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
    }).format(new Date());

    const review: GuestReview = {
      id: crypto.randomUUID(),
      productId: input.product.id,
      productName: input.product.name,
      userId: input.user.id,
      authorName: input.user.fullName,
      authorLocation: input.authorLocation?.trim() || 'Cairo Guest',
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      title: input.title.trim(),
      comment: input.comment.trim(),
      stayMonth,
      verifiedStay: hasBooking,
      createdAt: new Date().toISOString(),
    };

    this.state.reviews.unshift(review);
    this.saveLocalState();
    if (this.supabaseAdmin) {
      await this.supabaseAdmin.from('reviews').insert({
        id: review.id,
        product_id: review.productId,
        user_id: review.userId,
        author_name: review.authorName,
        author_location: review.authorLocation,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        stay_month: review.stayMonth,
        verified_stay: review.verifiedStay,
        created_at: review.createdAt,
      });
    }
    return review;
  }

  public async appendActivityLog(
    entry: Omit<ActivityLog, 'id' | 'createdAt'>
  ): Promise<ActivityLog> {
    const log: ActivityLog = {
      id: crypto.randomUUID(),
      ...entry,
      createdAt: new Date().toISOString(),
    };
    this.state.activityLogs.unshift(log);
    if (this.state.activityLogs.length > 250) {
      this.state.activityLogs = this.state.activityLogs.slice(0, 250);
    }
    this.saveLocalState();
    if (this.supabaseAdmin) {
      await this.supabaseAdmin.from('activity_logs').insert({
        id: log.id,
        actor_email: log.actorEmail,
        actor_role: log.actorRole,
        action_type: log.actionType,
        target_type: log.targetType,
        target_id: log.targetId,
        summary: log.summary,
        metadata: log.metadata ?? {},
        created_at: log.createdAt,
      });
    }
    activityBus.emit('activity', log);
    return log;
  }

  public async listActivityLogs(limit = 80): Promise<ActivityLog[]> {
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (data && data.length > 0) {
        return data.map((row) => ({
          id: String(row.id),
          actorEmail: String(row.actor_email),
          actorRole: row.actor_role as ActivityLog['actorRole'],
          actionType: String(row.action_type),
          targetType: String(row.target_type),
          targetId: String(row.target_id),
          summary: String(row.summary),
          metadata: (row.metadata as Record<string, unknown>) ?? {},
          createdAt: String(row.created_at ?? new Date().toISOString()),
        }));
      }
    }
    return this.state.activityLogs.slice(0, limit);
  }

  public async appendEmailDispatch(dispatch: EmailDispatch): Promise<void> {
    this.state.emailDispatches.unshift(dispatch);
    if (this.state.emailDispatches.length > 150) {
      this.state.emailDispatches = this.state.emailDispatches.slice(0, 150);
    }
    this.saveLocalState();
    if (this.supabaseAdmin) {
      await this.supabaseAdmin.from('email_dispatches').insert({
        id: dispatch.id,
        recipient_email: dispatch.recipientEmail,
        recipient_role: dispatch.recipientRole,
        subject: dispatch.subject,
        body_preview: dispatch.bodyPreview,
        booking_ref: dispatch.bookingRef,
        provider: dispatch.provider,
        status: dispatch.status,
        created_at: dispatch.createdAt,
      });
    }
  }

  public async listEmailDispatches(limit = 50): Promise<EmailDispatch[]> {
    if (this.supabaseAdmin) {
      const { data } = await this.supabaseAdmin
        .from('email_dispatches')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (data && data.length > 0) {
        return data.map((row) => ({
          id: String(row.id),
          recipientEmail: String(row.recipient_email),
          recipientRole: row.recipient_role as EmailDispatch['recipientRole'],
          subject: String(row.subject),
          bodyPreview: String(row.body_preview),
          bookingRef: String(row.booking_ref),
          provider: row.provider as EmailDispatch['provider'],
          status: row.status as EmailDispatch['status'],
          createdAt: String(row.created_at ?? new Date().toISOString()),
        }));
      }
    }
    return this.state.emailDispatches.slice(0, limit);
  }

  public async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    const clients = this.state.users.filter((u) => u.role === 'guest');
    const now = Date.now();
    const activeClients30d = clients.filter(
      (c) => now - new Date(c.lastActiveAt).getTime() <= 30 * 24 * 60 * 60 * 1000
    ).length;
    const vipClients = clients.filter((c) => c.vipTier !== 'Standard').length;

    const validReservations = this.state.reservations.filter((r) => r.status !== 'cancelled');
    const totalRevenueUsd = validReservations.reduce((sum, r) => sum + r.totalUsd, 0);
    const confirmedReservations = validReservations.filter((r) => r.status === 'confirmed').length;
    const checkedInReservations = validReservations.filter((r) => r.status === 'checked_in').length;

    const totalUnits = this.state.products.reduce((sum, p) => sum + p.totalInventory, 0);
    const availableUnits = this.state.products.reduce((sum, p) => sum + p.availableInventory, 0);
    const reservedUnits = Math.max(0, totalUnits - availableUnits);
    const occupancyRatePct =
      totalUnits > 0 ? Math.round((reservedUnits / totalUnits) * 100) : 0;

    const totalReviews = this.state.reviews.length;
    const averageRating =
      totalReviews > 0
        ? Number(
            (
              this.state.reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
            ).toFixed(2)
          )
        : 5;

    const categoryMeta: Array<{ category: ProductCategory; label: string }> = [
      { category: 'suite', label: 'Suites & Rooms' },
      { category: 'dining', label: 'Nile Dining' },
      { category: 'experience', label: 'Curated Experiences' },
      { category: 'offer', label: 'Seasonal Offers' },
    ];

    const revenueByCategory = categoryMeta.map(({ category, label }) => {
      const items = validReservations.filter((r) => r.productCategory === category);
      return {
        category,
        label,
        revenueUsd: Number(items.reduce((sum, r) => sum + r.totalUsd, 0).toFixed(2)),
        bookings: items.length,
      };
    });

    const inventoryUtilization = this.state.products.map((p) => {
      const used = Math.max(0, p.totalInventory - p.availableInventory);
      return {
        id: p.id,
        name: p.name,
        category: p.category,
        totalInventory: p.totalInventory,
        availableInventory: p.availableInventory,
        reservedUnits: used,
        utilizationPct:
          p.totalInventory > 0 ? Math.round((used / p.totalInventory) * 100) : 0,
        priceUsd: p.priceUsd,
      };
    });

    const dailyMap = new Map<string, { bookings: number; revenueUsd: number }>();
    for (const r of validReservations) {
      const day = r.createdAt.slice(0, 10);
      const current = dailyMap.get(day) || { bookings: 0, revenueUsd: 0 };
      current.bookings += 1;
      current.revenueUsd = Number((current.revenueUsd + r.totalUsd).toFixed(2));
      dailyMap.set(day, current);
    }

    const recentDailyBookings = Array.from(dailyMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-10)
      .map(([date, stats]) => ({ date, ...stats }));

    return {
      totalClients: clients.length,
      activeClients30d,
      vipClients,
      totalReservations: validReservations.length,
      confirmedReservations,
      checkedInReservations,
      totalRevenueUsd: Number(totalRevenueUsd.toFixed(2)),
      averageBookingValueUsd:
        validReservations.length > 0
          ? Number((totalRevenueUsd / validReservations.length).toFixed(2))
          : 0,
      occupancyRatePct,
      averageRating,
      totalReviews,
      revenueByCategory,
      inventoryUtilization,
      recentDailyBookings,
    };
  }
}

export const repo = new HospitalityRepository();
