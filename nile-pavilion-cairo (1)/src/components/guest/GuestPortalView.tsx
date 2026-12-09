import { useEffect, useState } from 'react';
import { ArrowLeft, Download, Save } from 'lucide-react';
import type { UserProfile } from '../../shared/types';
import { api, type ReservationWithCalendar } from '../../lib/api';

interface GuestPortalViewProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
  onBack: () => void;
  onSignOut: () => void;
}

export function GuestPortalView({
  user,
  onUserUpdated,
  onBack,
  onSignOut,
}: GuestPortalViewProps) {
  const [reservations, setReservations] = useState<ReservationWithCalendar[]>([]);
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [dietaryNotes, setDietaryNotes] = useState(user.dietaryNotes);
  const [roomPreferences, setRoomPreferences] = useState(user.roomPreferences);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  useEffect(() => {
    let mounted = true;
    api
      .getMyReservations()
      .then((res) => {
        if (mounted) setReservations(res.reservations);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage('');
    try {
      const res = await api.updateMyPreferences({
        fullName,
        phone,
        dietaryNotes,
        roomPreferences,
      });
      onUserUpdated(res.user);
      setSaveMessage('Preferences updated for your upcoming stays.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen pt-24 pb-20 bg-[#f7f5f0] text-[#202321]">
      <div className="max-w-[1200px] mx-auto px-5 md:px-12 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#e8e4dc]">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs text-[#6f716d] hover:text-[#202321] mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Residence</span>
            </button>
            <h1 className="font-display text-3xl md:text-4xl font-medium">
              {user.customWelcomeTitle || `My Residence Profile · ${user.fullName}`}
            </h1>
            <p className="text-xs text-[#6f716d]">
              {user.email} · {user.vipTier} Member · {user.conciergeServices.join(' · ')}
            </p>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="px-4 py-2 border border-[#202321]/30 text-xs font-medium hover:border-[#263d35] self-start cursor-pointer"
          >
            Sign Out
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Reservations Column */}
          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-display text-2xl font-medium">My Reservations & Calendar</h2>

            {loading ? (
              <div className="p-6 bg-[#ffffff] border border-[#e8e4dc] text-sm text-[#6f716d]">
                Loading reservations...
              </div>
            ) : reservations.length === 0 ? (
              <div className="p-6 bg-[#ffffff] border border-[#e8e4dc] space-y-3">
                <p className="text-sm text-[#6f716d]">
                  You do not have any scheduled reservations yet.
                </p>
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold cursor-pointer"
                >
                  Explore Suites & Dining
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {reservations.map((res) => (
                  <article
                    key={res.id}
                    className="p-6 bg-[#ffffff] border border-[#e8e4dc] space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono-tabular text-[#a88d61]">
                          {res.bookingRef} · {res.status.replace('_', ' ')}
                        </p>
                        <h3 className="font-display text-2xl font-medium text-[#202321]">
                          {res.productName}
                        </h3>
                        <p className="text-xs text-[#6f716d] font-mono-tabular mt-1">
                          {res.checkIn}
                          {res.checkOut !== res.checkIn ? ` to ${res.checkOut}` : ''} · {res.timeSlot} ·{' '}
                          {res.guestsCount} guests
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="font-mono-tabular text-lg font-medium text-[#202321]">
                          ${res.totalUsd.toFixed(2)}
                        </span>
                        <span className="block text-[11px] text-[#6f716d]">
                          Client mail: {res.clientEmailStatus}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#e8e4dc] flex flex-wrap gap-3">
                      <a
                        href={`/api/reservations/${encodeURIComponent(res.bookingRef)}/calendar.ics`}
                        download
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#263d35] text-[#f7f5f0] text-xs font-medium"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download .ics Calendar</span>
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Guest Preferences Column */}
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-display text-2xl font-medium">Stay & Dietary Preferences</h2>

            <form
              onSubmit={handleSavePreferences}
              className="p-6 bg-[#ffffff] border border-[#e8e4dc] space-y-4"
            >
              {user.customWelcomeNote && (
                <div className="p-3.5 bg-[#f7f5f0] border border-[#e8e4dc] text-xs text-[#6f716d]">
                  <strong className="block text-[#263d35] mb-1">Concierge Note</strong>
                  {user.customWelcomeNote}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1">
                  Room Preferences
                </label>
                <textarea
                  rows={2}
                  value={roomPreferences}
                  onChange={(e) => setRoomPreferences(e.target.value)}
                  placeholder="Floor height, pillow type, quiet corner..."
                  className="w-full px-3 py-2 text-sm border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1">
                  Dietary Notes
                </label>
                <textarea
                  rows={2}
                  value={dietaryNotes}
                  onChange={(e) => setDietaryNotes(e.target.value)}
                  placeholder="Allergies, tea or breakfast preferences..."
                  className="w-full px-3 py-2 text-sm border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                />
              </div>

              {saveMessage && <p className="text-xs text-[#263d35]">{saveMessage}</p>}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 px-4 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#1c2f28] cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}
