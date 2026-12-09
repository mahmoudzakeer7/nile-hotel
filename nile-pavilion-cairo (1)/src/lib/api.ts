import type {
  ActivityLog,
  AnalyticsSummary,
  AuthBootstrapStatus,
  EmailDispatch,
  GuestReview,
  Product,
  ProductCategory,
  Reservation,
  ReservationStatus,
  UserProfile,
} from '../shared/types';

export type ReservationWithCalendar = Reservation;

export interface AdminOverviewPayload {
  analytics: AnalyticsSummary;
  users: UserProfile[];
  products: Product[];
  reservations: Reservation[];
  logs: ActivityLog[];
  emails: EmailDispatch[];
  reviews: GuestReview[];
  bootstrap: AuthBootstrapStatus;
}

class ApiClient {
  private authToken: string | null = null;

  public setToken(token: string | null): void {
    this.authToken = token;
  }

  public getToken(): string | null {
    return this.authToken;
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers);
    if (!headers.has('Content-Type') && options.body) {
      headers.set('Content-Type', 'application/json');
    }
    if (this.authToken) {
      headers.set('Authorization', `Bearer ${this.authToken}`);
    }

    const res = await fetch(path, {
      ...options,
      headers,
    });

    const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
    if (!res.ok) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data;
  }

  public getBootstrap(): Promise<AuthBootstrapStatus> {
    return this.request<AuthBootstrapStatus>('/api/bootstrap');
  }

  public getProducts(): Promise<{ products: Product[] }> {
    return this.request<{ products: Product[] }>('/api/products');
  }

  public getReviews(productId?: string): Promise<{ reviews: GuestReview[] }> {
    const qs = productId ? `?productId=${encodeURIComponent(productId)}` : '';
    return this.request<{ reviews: GuestReview[] }>(`/api/reviews${qs}`);
  }

  public register(body: {
    email: string;
    fullName: string;
    password: string;
    phone?: string;
  }): Promise<{ token: string; user: UserProfile }> {
    return this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  public login(body: {
    email: string;
    password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    return this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  public getMe(): Promise<{ user: UserProfile }> {
    return this.request('/api/auth/me');
  }

  public updateMyPreferences(body: {
    fullName?: string;
    phone?: string;
    preferredLanguage?: 'en' | 'ar';
    dietaryNotes?: string;
    roomPreferences?: string;
  }): Promise<{ user: UserProfile }> {
    return this.request('/api/profile/preferences', {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  public getMyReservations(): Promise<{ reservations: ReservationWithCalendar[] }> {
    return this.request('/api/reservations/mine');
  }

  public createReservation(body: {
    productId: string;
    checkIn: string;
    checkOut: string;
    timeSlot: string;
    guestsCount: number;
    units: number;
    promoCode: string;
    specialRequests: string;
  }): Promise<{
    reservation: ReservationWithCalendar;
    clientDispatch: EmailDispatch;
    adminDispatch: EmailDispatch;
  }> {
    return this.request('/api/reservations', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  public createReview(body: {
    productId: string;
    rating: number;
    title: string;
    comment: string;
    authorLocation?: string;
  }): Promise<{ review: GuestReview }> {
    return this.request('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  public getAdminOverview(): Promise<AdminOverviewPayload> {
    return this.request('/api/admin/overview');
  }

  public adminUpdateUser(
    userId: string,
    patch: Partial<
      Pick<
        UserProfile,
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
  ): Promise<{ user: UserProfile }> {
    return this.request(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  public adminCreateProduct(body: {
    category: ProductCategory;
    name: string;
    subtitle: string;
    summary: string;
    description: string;
    image: string;
    priceUsd: number;
    priceUnit: string;
    totalInventory: number;
    maxGuests: number;
    specs: string[];
  }): Promise<{ product: Product }> {
    return this.request('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  public adminUpdateProduct(
    productId: string,
    patch: Partial<Product>
  ): Promise<{ product: Product }> {
    return this.request(`/api/admin/products/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
  }

  public adminUpdateReservationStatus(
    reservationId: string,
    status: ReservationStatus
  ): Promise<{ reservation: Reservation }> {
    return this.request(`/api/admin/reservations/${encodeURIComponent(reservationId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  public adminTestN8nMcp(): Promise<{
    connected: boolean;
    mcpUrl: string;
    tokenConfigured: boolean;
    tools: Array<{ name: string; description?: string }>;
    workflowsText?: string;
    error?: string;
  }> {
    return this.request('/api/admin/n8n/test', {
      method: 'POST',
    });
  }

  public async adminDownloadN8nWorkflow(): Promise<void> {
    const headers = new Headers();
    if (this.authToken) {
      headers.set('Authorization', `Bearer ${this.authToken}`);
    }
    const res = await fetch('/api/admin/n8n/workflow.json', { headers });
    if (!res.ok) {
      throw new Error('Unable to download n8n workflow template.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nile-pavilion-n8n-workflow.json';
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const api = new ApiClient();
