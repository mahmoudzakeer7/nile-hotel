import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CalendarCheck,
  Download,
  Mail,
  Package,
  Plus,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import type {
  ActivityLog,
  Product,
  ProductCategory,
  ReservationStatus,
  UserProfile,
  VipTier,
} from '../../shared/types';
import { api, type AdminOverviewPayload } from '../../lib/api';

interface AdminDashboardViewProps {
  currentUser: UserProfile;
  onBackToStorefront: () => void;
  onProductsChanged: () => void;
  onSignOut: () => void;
}

type AdminTab =
  | 'overview'
  | 'users'
  | 'inventory'
  | 'reservations'
  | 'logs'
  | 'reports';

const CONCIERGE_PRESETS = [
  'Private Chauffeur Transfer',
  'Sunset Felucca Priority Mooring',
  'Early 11:00 Check-In',
  'Late 15:00 Check-Out',
  'Complimentary Welcome Tea',
  '9th Floor Corner Allocation',
  'Private Salon Meeting Setup',
];

export function AdminDashboardView({
  currentUser,
  onBackToStorefront,
  onProductsChanged,
  onSignOut,
}: AdminDashboardViewProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [streamConnected, setStreamConnected] = useState(false);

  // User customization state
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [editVipTier, setEditVipTier] = useState<VipTier>('Standard');
  const [editWelcomeTitle, setEditWelcomeTitle] = useState('');
  const [editWelcomeNote, setEditWelcomeNote] = useState('');
  const [editServices, setEditServices] = useState<string[]>([]);
  const [editOffers, setEditOffers] = useState<string[]>([]);
  const [userSaveStatus, setUserSaveStatus] = useState('');

  // Inventory add form state
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newCategory, setNewCategory] = useState<ProductCategory>('suite');
  const [newName, setNewName] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newPrice, setNewPrice] = useState(320);
  const [newPriceUnit, setNewPriceUnit] = useState('night');
  const [newTotalInventory, setNewTotalInventory] = useState(4);
  const [newMaxGuests, setNewMaxGuests] = useState(2);

  // Logs filter
  const [logFilter, setLogFilter] = useState<string>('all');

  // n8n MCP connection diagnostics
  const [n8nTesting, setN8nTesting] = useState(false);
  const [n8nTestResult, setN8nTestResult] = useState<{
    connected: boolean;
    mcpUrl: string;
    tokenConfigured: boolean;
    tools: Array<{ name: string; description?: string }>;
    workflowsText?: string;
    error?: string;
  } | null>(null);

  const handleTestN8n = async () => {
    setN8nTesting(true);
    try {
      const res = await api.adminTestN8nMcp();
      setN8nTestResult(res);
    } catch (err) {
      setN8nTestResult({
        connected: false,
        mcpUrl: data?.bootstrap.n8nMcpUrl || 'https://nemo300.app.n8n.cloud/mcp-server/http',
        tokenConfigured: Boolean(data?.bootstrap.n8nTokenConfigured),
        tools: [],
        error: err instanceof Error ? err.message : 'Test failed.',
      });
    } finally {
      setN8nTesting(false);
    }
  };

  const loadOverview = async () => {
    try {
      const overview = await api.getAdminOverview();
      setData(overview);
      setError('');
      if (!selectedUserId && overview.users.length > 0) {
        const firstGuest =
          overview.users.find((u) => u.role === 'guest') || overview.users[0];
        selectUserForEdit(firstGuest);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview();
  }, []);

  // Real-Time Activity Log SSE Stream
  useEffect(() => {
    const token = api.getToken();
    if (!token) return;

    const evtSource = new EventSource(
      `/api/admin/logs/stream?token=${encodeURIComponent(token)}`
    );

    evtSource.onopen = () => setStreamConnected(true);
    evtSource.onerror = () => setStreamConnected(false);
    evtSource.onmessage = (event) => {
      try {
        const newLog = JSON.parse(event.data) as ActivityLog;
        setData((prev) => {
          if (!prev) return prev;
          if (prev.logs.some((l) => l.id === newLog.id)) return prev;
          return {
            ...prev,
            logs: [newLog, ...prev.logs].slice(0, 120),
          };
        });
      } catch {
        // Ignore heartbeat comments
      }
    };

    return () => {
      evtSource.close();
      setStreamConnected(false);
    };
  }, []);

  const selectUserForEdit = (u: UserProfile) => {
    setSelectedUserId(u.id);
    setEditVipTier(u.vipTier);
    setEditWelcomeTitle(u.customWelcomeTitle);
    setEditWelcomeNote(u.customWelcomeNote);
    setEditServices(u.conciergeServices);
    setEditOffers(u.featuredOfferIds);
    setUserSaveStatus('');
  };

  const handleSaveUserCustomization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId) return;
    setUserSaveStatus('Saving...');
    try {
      const res = await api.adminUpdateUser(selectedUserId, {
        vipTier: editVipTier,
        customWelcomeTitle: editWelcomeTitle,
        customWelcomeNote: editWelcomeNote,
        conciergeServices: editServices,
        featuredOfferIds: editOffers,
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              users: prev.users.map((u) => (u.id === res.user.id ? res.user : u)),
            }
          : prev
      );
      setUserSaveStatus('Profile personalization saved.');
    } catch (err) {
      setUserSaveStatus(err instanceof Error ? err.message : 'Save failed.');
    }
  };

  const handleAdjustInventory = async (
    product: Product,
    patch: Partial<Pick<Product, 'availableInventory' | 'totalInventory' | 'priceUsd' | 'active'>>
  ) => {
    const res = await api.adminUpdateProduct(product.id, patch);
    setData((prev) =>
      prev
        ? {
            ...prev,
            products: prev.products.map((p) => (p.id === res.product.id ? res.product : p)),
          }
        : prev
    );
    onProductsChanged();
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api.adminCreateProduct({
      category: newCategory,
      name: newName,
      subtitle: newSubtitle,
      summary: newSummary,
      description: newSummary,
      image:
        newCategory === 'dining'
          ? '/src/assets/images/dining_nile_terrace_1796407456413.jpg'
          : newCategory === 'experience'
            ? '/src/assets/images/experience_felucca_nile_1796407457186.jpg'
            : '/src/assets/images/suite_royal_nile_1796407455329.jpg',
      priceUsd: newPrice,
      priceUnit: newPriceUnit,
      totalInventory: newTotalInventory,
      maxGuests: newMaxGuests,
      specs: [newSubtitle || 'Garden City', `${newMaxGuests} Guests Max`],
    });
    setData((prev) =>
      prev ? { ...prev, products: [res.product, ...prev.products] } : prev
    );
    setNewName('');
    setNewSubtitle('');
    setNewSummary('');
    setShowAddProduct(false);
    onProductsChanged();
  };

  const handleReservationStatusChange = async (
    reservationId: string,
    status: ReservationStatus
  ) => {
    const res = await api.adminUpdateReservationStatus(reservationId, status);
    setData((prev) =>
      prev
        ? {
            ...prev,
            reservations: prev.reservations.map((r) =>
              r.id === res.reservation.id ? res.reservation : r
            ),
          }
        : prev
    );
    onProductsChanged();
    void loadOverview();
  };

  const exportCsvReport = () => {
    if (!data) return;
    const rows = [
      ['Booking Ref', 'Guest Name', 'Guest Email', 'Product', 'Category', 'Check-In', 'Check-Out', 'Guests', 'Total USD', 'Status', 'Client Email', 'Admin Alert'],
      ...data.reservations.map((r) => [
        r.bookingRef,
        r.guestName,
        r.guestEmail,
        r.productName,
        r.productCategory,
        r.checkIn,
        r.checkOut,
        String(r.guestsCount),
        r.totalUsd.toFixed(2),
        r.status,
        r.clientEmailStatus,
        r.adminEmailStatus,
      ]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nile-pavilion-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return data.users;
    return data.users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.vipTier.toLowerCase().includes(q)
    );
  }, [data, userSearch]);

  const filteredLogs = useMemo(() => {
    if (!data) return [];
    if (logFilter === 'all') return data.logs;
    return data.logs.filter((l) => l.actionType.includes(logFilter));
  }, [data, logFilter]);

  if (loading) {
    return (
      <div className="min-h-screen pt-24 px-8 bg-[#f7f5f0] text-[#202321] text-sm">
        Loading Administrator Operations Console...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen pt-24 px-8 bg-[#f7f5f0] text-[#202321] space-y-4">
        <p className="text-sm text-[#dc2626]">{error || 'Unable to load dashboard.'}</p>
        <button
          type="button"
          onClick={onBackToStorefront}
          className="px-4 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold cursor-pointer"
        >
          Return to Storefront
        </button>
      </div>
    );
  }

  const { analytics } = data;
  const maxCategoryRevenue = Math.max(
    1,
    ...analytics.revenueByCategory.map((c) => c.revenueUsd)
  );

  return (
    <div className="min-h-screen pt-16 md:pt-20 bg-[#f7f5f0] text-[#202321] flex flex-col lg:flex-row">
      {/* Left Workspace Sidebar */}
      <aside className="w-full lg:w-[260px] shrink-0 bg-[#ffffff] border-b lg:border-b-0 lg:border-r border-[#e8e4dc] p-5 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="space-y-1 pb-4 border-b border-[#e8e4dc]">
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#a88d61] font-semibold">
              Operations Console
            </p>
            <p className="font-display text-xl font-semibold text-[#202321]">
              {currentUser.fullName}
            </p>
            <p className="text-xs text-[#6f716d] truncate">{currentUser.email}</p>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
            {[
              { id: 'overview', label: 'Client Statistics', icon: BarChart3 },
              { id: 'users', label: 'Users & Personalization', icon: Users },
              { id: 'inventory', label: 'Inventory Management', icon: Package },
              { id: 'reservations', label: 'Bookings & Email Alerts', icon: CalendarCheck },
              { id: 'logs', label: 'Real-Time Activity Logs', icon: Activity },
              { id: 'reports', label: 'Analytical Reporting', icon: Mail },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id as AdminTab)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-left transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#263d35] text-[#f7f5f0]'
                      : 'text-[#6f716d] hover:bg-[#f7f5f0] hover:text-[#202321]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:block pt-6 border-t border-[#e8e4dc] space-y-2">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="w-full py-2 px-3 border border-[#e8e4dc] text-xs font-medium text-[#202321] hover:border-[#263d35] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>View Public Site</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full py-2 px-3 text-xs text-[#6f716d] hover:text-[#dc2626] cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <main className="flex-1 p-5 md:p-8 lg:p-10 space-y-8 overflow-x-hidden">
        {/* Contextual Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#e8e4dc]">
          <div>
            <p className="text-xs text-[#6f716d]">
              Admin Operations /{' '}
              <span className="text-[#202321] font-medium capitalize">{activeTab}</span>
            </p>
            <h1 className="font-display text-3xl font-medium text-[#202321] mt-1">
              {activeTab === 'overview' && 'Client Statistics & Property Pulse'}
              {activeTab === 'users' && 'User Management & Profile Personalization'}
              {activeTab === 'inventory' && 'Suite, Dining & Experience Inventory'}
              {activeTab === 'reservations' && 'Reservations & Automated Email Ledger'}
              {activeTab === 'logs' && 'Real-Time Activity Stream'}
              {activeTab === 'reports' && 'Analytical Performance Reporting'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#6f716d] font-mono-tabular">
              {data.bootstrap.supabaseConfigured ? 'Supabase Connected' : 'Local Store'} ·{' '}
              {streamConnected ? 'Stream Live' : 'Stream Idle'}
            </span>
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="px-3.5 py-2 bg-[#ffffff] border border-[#e8e4dc] hover:border-[#263d35] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* TAB 1: OVERVIEW & CLIENT STATISTICS */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="p-5 bg-[#ffffff] border border-[#e8e4dc] space-y-1">
                <p className="text-xs text-[#6f716d]">Registered Clients</p>
                <p className="font-mono-tabular text-2xl font-semibold text-[#202321]">
                  {analytics.totalClients}
                </p>
                <p className="text-xs text-[#263d35]">
                  {analytics.activeClients30d} active (30d) · {analytics.vipClients} VIP tier
                </p>
              </div>

              <div className="p-5 bg-[#ffffff] border border-[#e8e4dc] space-y-1">
                <p className="text-xs text-[#6f716d]">Confirmed Revenue</p>
                <p className="font-mono-tabular text-2xl font-semibold text-[#202321]">
                  ${analytics.totalRevenueUsd.toLocaleString()}
                </p>
                <p className="text-xs text-[#6f716d] font-mono-tabular">
                  Avg ${analytics.averageBookingValueUsd.toFixed(0)} / booking
                </p>
              </div>

              <div className="p-5 bg-[#ffffff] border border-[#e8e4dc] space-y-1">
                <p className="text-xs text-[#6f716d]">Inventory Occupancy</p>
                <p className="font-mono-tabular text-2xl font-semibold text-[#202321]">
                  {analytics.occupancyRatePct}%
                </p>
                <p className="text-xs text-[#6f716d]">
                  {analytics.confirmedReservations} confirmed · {analytics.checkedInReservations} checked-in
                </p>
              </div>

              <div className="p-5 bg-[#ffffff] border border-[#e8e4dc] space-y-1">
                <p className="text-xs text-[#6f716d]">Guest Satisfaction</p>
                <p className="font-mono-tabular text-2xl font-semibold text-[#202321]">
                  {analytics.averageRating} / 5.0
                </p>
                <p className="text-xs text-[#6f716d]">
                  Across {analytics.totalReviews} verified reviews
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 p-6 bg-[#ffffff] border border-[#e8e4dc] space-y-4">
                <h2 className="font-display text-2xl font-medium">Revenue by Product Category</h2>
                <div className="space-y-4">
                  {analytics.revenueByCategory.map((cat) => (
                    <div key={cat.category} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#202321]">{cat.label}</span>
                        <span className="font-mono-tabular text-[#6f716d]">
                          ${cat.revenueUsd.toLocaleString()} ({cat.bookings} bookings)
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#f7f5f0] border border-[#e8e4dc]">
                        <div
                          className="h-full bg-[#263d35]"
                          style={{
                            width: `${Math.max(4, Math.round((cat.revenueUsd / maxCategoryRevenue) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 p-6 bg-[#ffffff] border border-[#e8e4dc] space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-medium">Latest Activity</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="text-xs text-[#263d35] underline underline-offset-4 cursor-pointer"
                  >
                    Open Live Stream
                  </button>
                </div>
                <div className="divide-y divide-[#e8e4dc]">
                  {data.logs.slice(0, 6).map((log) => (
                    <div key={log.id} className="py-2.5 text-xs space-y-0.5">
                      <p className="text-[#202321] font-medium">{log.summary}</p>
                      <p className="text-[#6f716d] font-mono-tabular">
                        {new Date(log.createdAt).toLocaleString()} · {log.actorEmail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: USER MANAGEMENT & PER-PROFILE PERSONALIZATION */}
        {activeTab === 'users' && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-7 bg-[#ffffff] border border-[#e8e4dc] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-medium">Client Directory</h2>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#6f716d] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Filter by name, email, VIP..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#e8e4dc] text-[#6f716d]">
                      <th className="py-2.5 pr-3 font-medium">Client</th>
                      <th className="py-2.5 pr-3 font-medium">Role</th>
                      <th className="py-2.5 pr-3 font-medium">VIP Tier</th>
                      <th className="py-2.5 pr-3 font-medium">Services</th>
                      <th className="py-2.5 font-medium text-right">Customize</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8e4dc]">
                    {filteredUsers.map((u) => (
                      <tr
                        key={u.id}
                        className={selectedUserId === u.id ? 'bg-[#f7f5f0]' : 'hover:bg-[#f7f5f0]/50'}
                      >
                        <td className="py-3 pr-3">
                          <p className="font-medium text-[#202321]">{u.fullName}</p>
                          <p className="text-[#6f716d]">{u.email}</p>
                        </td>
                        <td className="py-3 pr-3 capitalize">{u.role}</td>
                        <td className="py-3 pr-3 font-medium text-[#263d35]">{u.vipTier}</td>
                        <td className="py-3 pr-3 font-mono-tabular">
                          {u.conciergeServices.length}
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => selectUserForEdit(u)}
                            className="px-3 py-1 border border-[#263d35] text-[#263d35] hover:bg-[#263d35] hover:text-[#f7f5f0] transition-colors cursor-pointer"
                          >
                            Edit Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Per-User Content & Service Personalization Panel */}
            <form
              onSubmit={handleSaveUserCustomization}
              className="xl:col-span-5 bg-[#ffffff] border border-[#e8e4dc] p-6 space-y-4"
            >
              <div className="border-b border-[#e8e4dc] pb-3">
                <p className="text-[11px] uppercase tracking-wider text-[#a88d61]">
                  Profile Personalization
                </p>
                <h2 className="font-display text-2xl font-medium">
                  {data.users.find((u) => u.id === selectedUserId)?.fullName || 'Select a Client'}
                </h2>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1">
                  Membership / VIP Tier
                </label>
                <select
                  value={editVipTier}
                  onChange={(e) => setEditVipTier(e.target.value as VipTier)}
                  className="w-full px-3 py-2 text-xs border border-[#e8e4dc] bg-[#ffffff]"
                >
                  <option value="Standard">Standard</option>
                  <option value="Nile Gold">Nile Gold</option>
                  <option value="Patron">Patron</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1">
                  Custom Homepage Welcome Headline
                </label>
                <input
                  type="text"
                  value={editWelcomeTitle}
                  onChange={(e) => setEditWelcomeTitle(e.target.value)}
                  placeholder="Welcome back to your Nile Sanctuary..."
                  className="w-full px-3 py-2 text-xs border border-[#e8e4dc]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1">
                  Personalized Concierge Message
                </label>
                <textarea
                  rows={3}
                  value={editWelcomeNote}
                  onChange={(e) => setEditWelcomeNote(e.target.value)}
                  placeholder="Tailored suite notes, dining arrangements, or arrival perks..."
                  className="w-full px-3 py-2 text-xs border border-[#e8e4dc]"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6f716d]">
                  Assigned Concierge Services
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {CONCIERGE_PRESETS.map((service) => {
                    const checked = editServices.includes(service);
                    return (
                      <label
                        key={service}
                        className="flex items-center gap-2 text-xs text-[#202321] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditServices((prev) =>
                              checked ? prev.filter((s) => s !== service) : [...prev, service]
                            )
                          }
                        />
                        <span>{service}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6f716d]">
                  Featured Offers Displayed on Client Homepage
                </p>
                <div className="space-y-1.5">
                  {data.products
                    .filter((p) => p.category === 'offer' || p.category === 'experience')
                    .slice(0, 5)
                    .map((p) => {
                      const checked = editOffers.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className="flex items-center gap-2 text-xs text-[#202321] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEditOffers((prev) =>
                                checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                              )
                            }
                          />
                          <span>{p.name}</span>
                        </label>
                      );
                    })}
                </div>
              </div>

              {userSaveStatus && (
                <p className="text-xs text-[#263d35] font-medium">{userSaveStatus}</p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] cursor-pointer"
              >
                Save Client Personalization
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: INVENTORY MANAGEMENT */}
        {activeTab === 'inventory' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-[#6f716d]">
                Adjust real-time suite, dining table, and experience capacities or publish new
                offerings.
              </p>
              <button
                type="button"
                onClick={() => setShowAddProduct((prev) => !prev)}
                className="px-4 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddProduct ? 'Close Form' : 'Add Catalog Offering'}</span>
              </button>
            </div>

            {showAddProduct && (
              <form
                onSubmit={handleCreateProduct}
                className="p-6 bg-[#ffffff] border border-[#e8e4dc] grid grid-cols-1 md:grid-cols-3 gap-4"
              >
                <div>
                  <label className="block text-xs text-[#6f716d] mb-1">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 text-xs border border-[#e8e4dc]"
                  >
                    <option value="suite">Suite</option>
                    <option value="dining">Dining</option>
                    <option value="experience">Experience</option>
                    <option value="offer">Offer</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#6f716d] mb-1">Name</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Zamalek Penthouse Suite"
                    className="w-full px-3 py-2 text-xs border border-[#e8e4dc]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#6f716d] mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={newSubtitle}
                    onChange={(e) => setNewSubtitle(e.target.value)}
                    placeholder="140 sq. m. · Nile Horizon"
                    className="w-full px-3 py-2 text-xs border border-[#e8e4dc]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#6f716d] mb-1">Rate (USD)</label>
                  <input
                    type="number"
                    min={10}
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs border border-[#e8e4dc] font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#6f716d] mb-1">Billing Unit</label>
                  <input
                    type="text"
                    value={newPriceUnit}
                    onChange={(e) => setNewPriceUnit(e.target.value)}
                    placeholder="night / guest / charter"
                    className="w-full px-3 py-2 text-xs border border-[#e8e4dc]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs text-[#6f716d] mb-1">Units</label>
                    <input
                      type="number"
                      min={1}
                      value={newTotalInventory}
                      onChange={(e) => setNewTotalInventory(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs border border-[#e8e4dc] font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#6f716d] mb-1">Max Guests</label>
                    <input
                      type="number"
                      min={1}
                      value={newMaxGuests}
                      onChange={(e) => setNewMaxGuests(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs border border-[#e8e4dc] font-mono-tabular"
                    />
                  </div>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs text-[#6f716d] mb-1">Editorial Summary</label>
                  <input
                    type="text"
                    required
                    value={newSummary}
                    onChange={(e) => setNewSummary(e.target.value)}
                    placeholder="Concise editorial overview..."
                    className="w-full px-3 py-2 text-xs border border-[#e8e4dc]"
                  />
                </div>
                <div className="md:col-span-3 flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold cursor-pointer"
                  >
                    Create Catalog Item
                  </button>
                </div>
              </form>
            )}

            <div className="bg-[#ffffff] border border-[#e8e4dc] overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#e8e4dc] text-[#6f716d]">
                    <th className="p-3.5 font-medium">Product</th>
                    <th className="p-3.5 font-medium">Category</th>
                    <th className="p-3.5 font-medium">Rate (USD)</th>
                    <th className="p-3.5 font-medium">Available / Total</th>
                    <th className="p-3.5 font-medium">Visibility</th>
                    <th className="p-3.5 font-medium text-right">Quick Adjust</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e4dc]">
                  {data.products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#f7f5f0]/60">
                      <td className="p-3.5">
                        <p className="font-medium text-[#202321]">{p.name}</p>
                        <p className="text-[#6f716d]">{p.subtitle}</p>
                      </td>
                      <td className="p-3.5 capitalize">{p.category}</td>
                      <td className="p-3.5 font-mono-tabular">
                        ${p.priceUsd} / {p.priceUnit}
                      </td>
                      <td className="p-3.5 font-mono-tabular">
                        <span
                          className={
                            p.availableInventory <= 1 ? 'text-[#d97706] font-semibold' : ''
                          }
                        >
                          {p.availableInventory}
                        </span>{' '}
                        / {p.totalInventory}
                      </td>
                      <td className="p-3.5">
                        <button
                          type="button"
                          onClick={() => void handleAdjustInventory(p, { active: !p.active })}
                          className={`px-2.5 py-1 border text-[11px] font-medium cursor-pointer ${
                            p.active
                              ? 'border-[#16a34a]/40 text-[#16a34a]'
                              : 'border-[#dc2626]/40 text-[#dc2626]'
                          }`}
                        >
                          {p.active ? 'Active' : 'Paused'}
                        </button>
                      </td>
                      <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            void handleAdjustInventory(p, {
                              availableInventory: Math.max(0, p.availableInventory - 1),
                            })
                          }
                          className="px-2 py-1 border border-[#e8e4dc] hover:border-[#263d35] cursor-pointer"
                        >
                          -1 Avail
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleAdjustInventory(p, {
                              availableInventory: Math.min(
                                p.totalInventory,
                                p.availableInventory + 1
                              ),
                            })
                          }
                          className="px-2 py-1 border border-[#e8e4dc] hover:border-[#263d35] cursor-pointer"
                        >
                          +1 Avail
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleAdjustInventory(p, { priceUsd: p.priceUsd + 25 })
                          }
                          className="px-2 py-1 border border-[#e8e4dc] hover:border-[#263d35] cursor-pointer"
                        >
                          +$25
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: RESERVATIONS & EMAIL DISPATCH LEDGER */}
        {activeTab === 'reservations' && (
          <div className="space-y-8">
            <div className="bg-[#ffffff] border border-[#e8e4dc] overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#e8e4dc] text-[#6f716d]">
                    <th className="p-3.5 font-medium">Reference</th>
                    <th className="p-3.5 font-medium">Guest</th>
                    <th className="p-3.5 font-medium">Product</th>
                    <th className="p-3.5 font-medium">Dates</th>
                    <th className="p-3.5 font-medium text-right">Total</th>
                    <th className="p-3.5 font-medium">Emails</th>
                    <th className="p-3.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e4dc]">
                  {data.reservations.map((r) => (
                    <tr key={r.id} className="hover:bg-[#f7f5f0]/50">
                      <td className="p-3.5 font-mono-tabular font-medium">{r.bookingRef}</td>
                      <td className="p-3.5">
                        <p className="font-medium">{r.guestName}</p>
                        <p className="text-[#6f716d]">{r.guestEmail}</p>
                      </td>
                      <td className="p-3.5">{r.productName}</td>
                      <td className="p-3.5 font-mono-tabular">
                        {r.checkIn}
                        {r.checkOut !== r.checkIn ? ` → ${r.checkOut}` : ''}
                      </td>
                      <td className="p-3.5 text-right font-mono-tabular font-medium">
                        ${r.totalUsd.toFixed(2)}
                      </td>
                      <td className="p-3.5 text-[#6f716d]">
                        Client: {r.clientEmailStatus} · Admin: {r.adminEmailStatus}
                      </td>
                      <td className="p-3.5">
                        <select
                          value={r.status}
                          onChange={(e) =>
                            void handleReservationStatusChange(
                              r.id,
                              e.target.value as ReservationStatus
                            )
                          }
                          className="px-2 py-1 border border-[#e8e4dc] bg-[#ffffff] text-xs"
                        >
                          <option value="confirmed">Confirmed</option>
                          <option value="checked_in">Checked In</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* n8n MCP Server & Automated Email Workflow */}
            <div className="bg-[#ffffff] border border-[#e8e4dc] p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#e8e4dc]">
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.12em] text-[#a88d61] font-semibold">
                    Workflow Automation · n8n MCP Server
                  </p>
                  <h2 className="font-display text-2xl font-medium">
                    n8n Reservation Confirmation & Admin Alert Pipeline
                  </h2>
                  <p className="text-xs text-[#6f716d]">
                    Endpoint: <span className="font-mono-tabular text-[#202321]">{data.bootstrap.n8nMcpUrl}</span> ·
                    Admin Alert Target: <span className="font-mono-tabular text-[#202321]">{data.bootstrap.adminNotificationEmail}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleTestN8n()}
                    disabled={n8nTesting}
                    className="px-4 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] disabled:opacity-50 cursor-pointer"
                  >
                    {n8nTesting ? 'Testing MCP...' : 'Test n8n MCP Connection'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void api.adminDownloadN8nWorkflow()}
                    className="px-4 py-2 border border-[#263d35] text-[#263d35] text-xs font-semibold hover:bg-[#f7f5f0] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download n8n Workflow JSON</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-[#f7f5f0] border border-[#e8e4dc]">
                  <span className="block text-[#6f716d]">MCP Access Token</span>
                  <span className={`font-medium ${data.bootstrap.n8nTokenConfigured ? 'text-[#16a34a]' : 'text-[#d97706]'}`}>
                    {data.bootstrap.n8nTokenConfigured
                      ? 'Configured (N8N_MCP_ACCESS_TOKEN)'
                      : 'Awaiting N8N_MCP_ACCESS_TOKEN in Secrets'}
                  </span>
                </div>
                <div className="p-3.5 bg-[#f7f5f0] border border-[#e8e4dc]">
                  <span className="block text-[#6f716d]">Client Confirmation Email</span>
                  <span className="font-medium text-[#202321]">
                    Dispatched to guest booking email
                  </span>
                </div>
                <div className="p-3.5 bg-[#f7f5f0] border border-[#e8e4dc]">
                  <span className="block text-[#6f716d]">Admin Notification Email</span>
                  <span className="font-medium text-[#202321] font-mono-tabular">
                    {data.bootstrap.adminNotificationEmail}
                  </span>
                </div>
              </div>

              {n8nTestResult && (
                <div
                  className={`p-4 border text-xs space-y-2 ${
                    n8nTestResult.connected
                      ? 'border-[#16a34a]/40 bg-[#f7f5f0]'
                      : 'border-[#d97706]/40 bg-[#f7f5f0]'
                  }`}
                >
                  <p className="font-semibold text-[#202321]">
                    {n8nTestResult.connected
                      ? `Connected to ${n8nTestResult.mcpUrl} (${n8nTestResult.tools.length} MCP tools discovered)`
                      : `Connection Status: ${n8nTestResult.error}`}
                  </p>
                  {n8nTestResult.tools.length > 0 && (
                    <p className="text-[#6f716d] font-mono-tabular">
                      Tools: {n8nTestResult.tools.map((t) => t.name).join(', ')}
                    </p>
                  )}
                  {n8nTestResult.workflowsText && (
                    <pre className="text-[11px] bg-[#ffffff] border border-[#e8e4dc] p-2.5 overflow-x-auto font-mono-tabular">
                      {n8nTestResult.workflowsText}
                    </pre>
                  )}
                </div>
              )}
            </div>

            {/* Automated Email Dispatches Log */}
            <div className="bg-[#ffffff] border border-[#e8e4dc] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-medium">
                  Automated Client & Admin Email Notifications
                </h2>
                <span className="text-xs text-[#6f716d]">
                  Alert recipient: {data.bootstrap.adminNotificationEmail}
                </span>
              </div>

              <div className="divide-y divide-[#e8e4dc]">
                {data.emails.map((mail) => (
                  <div key={mail.id} className="py-3.5 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#202321]">
                        [{mail.recipientRole.toUpperCase()}] {mail.subject}
                      </span>
                      <span className="font-mono-tabular text-[#6f716d]">
                        {mail.provider} · {mail.status} · {mail.recipientEmail} ·{' '}
                        {new Date(mail.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[#6f716d]">{mail.bodyPreview}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: REAL-TIME ACTIVITY LOGS */}
        {activeTab === 'logs' && (
          <div className="bg-[#ffffff] border border-[#e8e4dc] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-1 p-1 bg-[#f7f5f0]">
                {[
                  { id: 'all', label: 'All Events' },
                  { id: 'booking', label: 'Bookings' },
                  { id: 'email', label: 'Email Alerts' },
                  { id: 'auth', label: 'Authentication' },
                  { id: 'inventory', label: 'Inventory' },
                  { id: 'profile', label: 'Personalization' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setLogFilter(f.id)}
                    className={`px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      logFilter === f.id
                        ? 'bg-[#263d35] text-[#f7f5f0]'
                        : 'text-[#6f716d] hover:text-[#202321]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <span className="text-xs font-mono-tabular text-[#263d35]">
                {streamConnected ? 'Real-Time SSE Stream Active' : 'Polling Fallback'}
              </span>
            </div>

            <div className="divide-y divide-[#e8e4dc]">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-[#202321]">{log.summary}</p>
                    <p className="text-[#6f716d]">
                      Actor: {log.actorEmail} ({log.actorRole}) · Action: {log.actionType}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-[#6f716d] shrink-0">
                    {new Date(log.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: ANALYTICAL REPORTING */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="p-6 bg-[#ffffff] border border-[#e8e4dc] flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-medium">
                  Inventory Utilization & Revenue Report
                </h2>
                <p className="text-xs text-[#6f716d]">
                  Export complete reservation, client email, and admin alert records to CSV.
                </p>
              </div>
              <button
                type="button"
                onClick={exportCsvReport}
                className="px-4 py-2.5 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download CSV Report</span>
              </button>
            </div>

            <div className="bg-[#ffffff] border border-[#e8e4dc] overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#e8e4dc] text-[#6f716d]">
                    <th className="p-3.5 font-medium">Catalog Item</th>
                    <th className="p-3.5 font-medium">Category</th>
                    <th className="p-3.5 font-medium text-right">Unit Rate</th>
                    <th className="p-3.5 font-medium text-right">Reserved</th>
                    <th className="p-3.5 font-medium text-right">Available</th>
                    <th className="p-3.5 font-medium text-right">Utilization</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e4dc]">
                  {analytics.inventoryUtilization.map((item) => (
                    <tr key={item.id}>
                      <td className="p-3.5 font-medium text-[#202321]">{item.name}</td>
                      <td className="p-3.5 capitalize">{item.category}</td>
                      <td className="p-3.5 text-right font-mono-tabular">${item.priceUsd}</td>
                      <td className="p-3.5 text-right font-mono-tabular">{item.reservedUnits}</td>
                      <td className="p-3.5 text-right font-mono-tabular">
                        {item.availableInventory} / {item.totalInventory}
                      </td>
                      <td className="p-3.5 text-right font-mono-tabular font-semibold">
                        {item.utilizationPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
