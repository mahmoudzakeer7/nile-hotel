import { useState } from 'react';
import { ArrowLeft, Lock, UserPlus } from 'lucide-react';
import type {
  AuthBootstrapStatus,
  PendingBookingSelection,
  Product,
  UserProfile,
} from '../../shared/types';
import { api } from '../../lib/api';
import { LuxuryImage } from '../ui/LuxuryImage';

interface AuthViewProps {
  bootstrap: AuthBootstrapStatus | null;
  pendingBooking: PendingBookingSelection | null;
  products: Product[];
  onAuthenticated: (token: string, user: UserProfile) => void;
  onCancel: () => void;
}

type AuthTab = 'signin' | 'signup';

export function AuthView({
  bootstrap,
  pendingBooking,
  products,
  onAuthenticated,
  onCancel,
}: AuthViewProps) {
  const [tab, setTab] = useState<AuthTab>('signin');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const pendingProduct = pendingBooking
    ? products.find((p) => p.id === pendingBooking.productId)
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (tab === 'signup') {
        const res = await api.register({ email, fullName, password, phone });
        onAuthenticated(res.token, res.user);
      } else {
        const res = await api.login({ email, password });
        onAuthenticated(res.token, res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen pt-20 bg-[#f7f5f0] text-[#202321] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Architectural Image Panel */}
      <div className="hidden lg:block lg:col-span-5 relative bg-[#202321]">
        <LuxuryImage
          src="/src/assets/images/suite_garden_terrace_1796407455568.jpg"
          alt="Nile Pavilion Cairo private residence parlor"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#202321]/90 via-[#202321]/35 to-transparent"
        />
        <div className="relative z-10 h-full p-12 flex flex-col justify-between text-[#f7f5f0]">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#e8e4dc] hover:text-[#cbb58e] self-start cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Residence</span>
          </button>

          <div className="space-y-4 max-w-md">
            <p className="text-xs tracking-[0.14em] uppercase text-[#cbb58e]">
              Private Guest & Management Access
            </p>
            <h1 className="font-display text-4xl font-medium leading-tight">
              Your Personalized Garden City Itinerary Awaits
            </h1>
            <p className="text-sm text-[#e8e4dc]/85 leading-relaxed">
              Sign in to confirm suite, dining, or felucca reservations with automated calendar
              sync, review past stays, and access bespoke concierge privileges.
            </p>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 md:p-12 lg:p-16">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#6f716d] hover:text-[#202321] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Residence</span>
            </button>
          </div>

          {pendingProduct && pendingBooking && (
            <div className="p-4 bg-[#ffffff] border border-[#a88d61] space-y-1">
              <p className="text-xs font-semibold text-[#263d35]">
                Pending Reservation Preserved
              </p>
              <p className="text-xs text-[#6f716d]">
                Sign in or register to complete your booking for{' '}
                <strong className="text-[#202321]">{pendingProduct.name}</strong> (
                <span className="font-mono-tabular">{pendingBooking.checkIn}</span> ·{' '}
                {pendingBooking.guestsCount} guests).
              </p>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="font-display text-3xl md:text-4xl font-medium text-[#202321]">
              {tab === 'signin' ? 'Sign In' : 'Create Guest Account'}
            </h2>
            <p className="text-sm text-[#6f716d]">
              {tab === 'signin'
                ? 'Access your reservations, reviews, and personalized concierge notes.'
                : 'Register once to reserve suites, dining tables, and Nile experiences.'}
            </p>
          </div>

          {/* Auth Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#e8e4dc]">
            <button
              type="button"
              onClick={() => {
                setTab('signin');
                setError('');
              }}
              className={`py-2 px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'signin'
                  ? 'bg-[#ffffff] text-[#202321]'
                  : 'text-[#6f716d] hover:text-[#202321]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setError('');
              }}
              className={`py-2 px-3 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'signup'
                  ? 'bg-[#ffffff] text-[#202321]'
                  : 'text-[#6f716d] hover:text-[#202321]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nadia El-Masry"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.com"
                className="w-full px-3.5 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
              />
            </div>

            {tab === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+20 100 000 0000"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                Password (minimum 6 characters)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-[#ffffff] border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs text-[#dc2626] bg-[#ffffff] border border-[#dc2626]/30 p-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-5 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold tracking-wide hover:bg-[#1c2f28] disabled:opacity-50 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {tab === 'signup' ? <UserPlus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>
                {submitting
                  ? 'Authenticating...'
                  : tab === 'signup'
                    ? 'Create Account & Continue'
                    : 'Sign In'}
              </span>
            </button>
          </form>

          {bootstrap && (
            <div className="pt-4 border-t border-[#e8e4dc] text-xs text-[#6f716d] space-y-1">
              <p>
                Backend Storage:{' '}
                <span className="font-medium text-[#202321]">
                  {bootstrap.supabaseConfigured
                    ? 'Connected to Supabase Postgres'
                    : 'Local Server Store (Ready for Supabase Secrets)'}
                </span>
              </p>
              <p>
                Email Notifications:{' '}
                <span className="font-medium text-[#202321]">
                  {bootstrap.n8nTokenConfigured
                    ? 'n8n MCP Workflow Active'
                    : 'Automated Dispatch Ledger (Add N8N_MCP_ACCESS_TOKEN in Secrets for live n8n delivery)'}
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
