import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Lock, Mail, X } from 'lucide-react';
import type {
  EmailDispatch,
  PendingBookingSelection,
  Product,
  UserProfile,
} from '../../shared/types';
import { api, type ReservationWithCalendar } from '../../lib/api';

interface BookingModalProps {
  open: boolean;
  products: Product[];
  initialSelection: PendingBookingSelection;
  user: UserProfile | null;
  onClose: () => void;
  onRequireAuth: (selection: PendingBookingSelection) => void;
  onReservationConfirmed: (reservation: ReservationWithCalendar) => void;
}

const TIME_SLOTS: Record<string, string[]> = {
  suite: ['15:00 Standard Check-in', '12:00 Early Arrival Request', '20:00 Evening Arrival'],
  dining: ['14:30 Afternoon Seating', '18:30 Sunset Seating', '20:30 Candlelight Seating'],
  experience: ['08:30 Morning Departure', '16:00 Golden Hour Departure', '18:00 Twilight Slot'],
  offer: ['15:00 Standard Check-in', '13:00 Early Arrival Request'],
};

export function BookingModal({
  open,
  products,
  initialSelection,
  user,
  onClose,
  onRequireAuth,
  onReservationConfirmed,
}: BookingModalProps) {
  const [productId, setProductId] = useState(initialSelection.productId);
  const [checkIn, setCheckIn] = useState(initialSelection.checkIn);
  const [checkOut, setCheckOut] = useState(initialSelection.checkOut);
  const [timeSlot, setTimeSlot] = useState(initialSelection.timeSlot);
  const [guestsCount, setGuestsCount] = useState(initialSelection.guestsCount);
  const [units, setUnits] = useState(initialSelection.units);
  const [promoCode, setPromoCode] = useState(initialSelection.promoCode);
  const [specialRequests, setSpecialRequests] = useState(initialSelection.specialRequests);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<{
    reservation: ReservationWithCalendar;
    clientDispatch: EmailDispatch;
    adminDispatch: EmailDispatch;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setProductId(initialSelection.productId || products[0]?.id || '');
    setCheckIn(initialSelection.checkIn);
    setCheckOut(initialSelection.checkOut);
    setTimeSlot(initialSelection.timeSlot);
    setGuestsCount(initialSelection.guestsCount);
    setUnits(initialSelection.units || 1);
    setPromoCode(initialSelection.promoCode || '');
    setSpecialRequests(initialSelection.specialRequests || '');
    setError('');
    setConfirmed(null);
  }, [open, initialSelection, products]);

  if (!open) return null;

  const selectedProduct = products.find((p) => p.id === productId) || products[0];
  if (!selectedProduct) return null;

  const slots = TIME_SLOTS[selectedProduct.category] || TIME_SLOTS.suite;
  const activeSlot = slots.includes(timeSlot) ? timeSlot : slots[0];

  const startMs = new Date(`${checkIn}T00:00:00Z`).getTime();
  const endMs = new Date(`${checkOut}T00:00:00Z`).getTime();
  const nights =
    selectedProduct.category === 'suite'
      ? Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)))
      : 1;

  const multiplier =
    selectedProduct.category === 'dining'
      ? guestsCount
      : selectedProduct.category === 'suite'
        ? nights * units
        : units;

  let subtotal = selectedProduct.priceUsd * multiplier;
  const cleanPromo = promoCode.trim().toUpperCase();
  const promoApplied = cleanPromo === 'NILE10' || cleanPromo === 'NILEGOLD';
  if (promoApplied) {
    subtotal = subtotal * 0.9;
  }
  const tax = subtotal * 0.14;
  const total = subtotal + tax;

  const currentSelection: PendingBookingSelection = {
    productId: selectedProduct.id,
    checkIn,
    checkOut: selectedProduct.category === 'suite' ? checkOut : checkIn,
    timeSlot: activeSlot,
    guestsCount,
    units,
    promoCode,
    specialRequests,
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (selectedProduct.category === 'suite' && checkOut <= checkIn) {
      setError('Check-out date must be after check-in date.');
      return;
    }

    if (guestsCount > selectedProduct.maxGuests) {
      setError(
        `${selectedProduct.name} accommodates up to ${selectedProduct.maxGuests} guests.`
      );
      return;
    }

    if (!user) {
      onRequireAuth(currentSelection);
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.createReservation(currentSelection);
      setConfirmed(result);
      onReservationConfirmed(result.reservation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Reservation Scheduling"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202321]/60 backdrop-blur-sm p-4"
    >
      <div className="bg-[#ffffff] text-[#202321] border border-[#e8e4dc] w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#ffffff] border-b border-[#e8e4dc] px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-[#a88d61] uppercase tracking-[0.12em]">
              Nile Pavilion Concierge
            </p>
            <h2 className="font-display text-2xl font-medium">
              {confirmed ? 'Reservation Confirmed' : 'Schedule Your Reservation'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking window"
            className="p-2 border border-[#e8e4dc] hover:border-[#263d35] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmed ? (
          <div className="p-6 md:p-8 space-y-6">
            <div className="p-5 bg-[#f7f5f0] border border-[#263d35] space-y-2">
              <div className="flex items-center gap-2 text-[#263d35] font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5" />
                <span>Booking Reference: {confirmed.reservation.bookingRef}</span>
              </div>
              <p className="text-sm text-[#202321]">
                {confirmed.reservation.productName} ·{' '}
                <span className="font-mono-tabular">
                  {confirmed.reservation.checkIn}
                  {confirmed.reservation.checkOut !== confirmed.reservation.checkIn
                    ? ` to ${confirmed.reservation.checkOut}`
                    : ''}
                </span>{' '}
                · {confirmed.reservation.guestsCount} guests
              </p>
              <p className="text-xs text-[#6f716d]">
                Total confirmed: <strong className="font-mono-tabular text-[#202321]">${confirmed.reservation.totalUsd.toFixed(2)} USD</strong> (including 14% service & taxes)
              </p>
            </div>

            {/* Automated Email Notifications Status */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6f716d]">
                Automated Notification Sequence
              </h3>

              <div className="p-4 border border-[#e8e4dc] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#263d35]">
                    <Mail className="w-3.5 h-3.5" />
                    1. Client Confirmation Email
                  </span>
                  <span className="font-mono-tabular text-[#6f716d]">
                    {confirmed.clientDispatch.status} · {confirmed.clientDispatch.recipientEmail}
                  </span>
                </div>
                <p className="text-xs text-[#6f716d] leading-relaxed">
                  {confirmed.clientDispatch.bodyPreview}
                </p>
              </div>

              <div className="p-4 border border-[#e8e4dc] space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#263d35]">
                    <Mail className="w-3.5 h-3.5" />
                    2. Administrator Alert Email
                  </span>
                  <span className="font-mono-tabular text-[#6f716d]">
                    {confirmed.adminDispatch.status} · {confirmed.adminDispatch.recipientEmail}
                  </span>
                </div>
                <p className="text-xs text-[#6f716d] leading-relaxed">
                  {confirmed.adminDispatch.bodyPreview}
                </p>
              </div>
            </div>

            {/* Calendar Integration Actions */}
            <div className="pt-2 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6f716d]">
                Calendar Integration
              </h3>
              <div className="flex">
                <a
                  href={`/api/reservations/${encodeURIComponent(confirmed.reservation.bookingRef)}/calendar.ics`}
                  download
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download .ics Calendar File</span>
                </a>
              </div>
            </div>

            <div className="pt-4 border-t border-[#e8e4dc] flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 border border-[#e8e4dc] text-xs font-semibold hover:border-[#263d35] cursor-pointer"
              >
                Return to Residence
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="p-6 md:p-8 space-y-5">
            {!user && (
              <div className="p-4 bg-[#f7f5f0] border border-[#a88d61] flex items-start gap-3">
                <Lock className="w-4 h-4 text-[#263d35] shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-[#202321]">Sign-In Required to Confirm</p>
                  <p className="text-[#6f716d]">
                    Configure your dates and party below. When you click Proceed, you will be
                    prompted to sign in or create a guest account before final confirmation.
                  </p>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                Select Suite, Dining, Experience or Offer
              </label>
              <select
                value={selectedProduct.id}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] bg-[#ffffff] focus:outline-none focus:border-[#263d35]"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id} disabled={p.availableInventory === 0}>
                    {p.name} — ${p.priceUsd}/{p.priceUnit} ({p.availableInventory} available)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  {selectedProduct.category === 'suite' ? 'Check-In Date' : 'Reservation Date'}
                </label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] font-mono-tabular focus:outline-none focus:border-[#263d35]"
                />
              </div>

              {selectedProduct.category === 'suite' ? (
                <div>
                  <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                    Check-Out Date
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] font-mono-tabular focus:outline-none focus:border-[#263d35]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                    Preferred Time Slot
                  </label>
                  <select
                    value={activeSlot}
                    onChange={(e) => setTimeSlot(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
                  >
                    {slots.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  Guests (Max {selectedProduct.maxGuests})
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedProduct.maxGuests}
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] font-mono-tabular focus:outline-none focus:border-[#263d35]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  Units / Rooms
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, selectedProduct.availableInventory)}
                  value={units}
                  onChange={(e) => setUnits(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] font-mono-tabular focus:outline-none focus:border-[#263d35]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                  Promo Code (e.g. NILE10)
                </label>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] uppercase font-mono-tabular focus:outline-none focus:border-[#263d35]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6f716d] mb-1.5">
                Concierge & Dietary Requests
              </label>
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder={
                  user?.dietaryNotes
                    ? `Profile note: ${user.dietaryNotes}`
                    : 'Airport transfer, pillow preference, or allergy notes'
                }
                className="w-full px-3 py-2.5 text-sm border border-[#e8e4dc] focus:outline-none focus:border-[#263d35]"
              />
            </div>

            {/* Transparent Rate Breakdown */}
            <div className="p-4 bg-[#f7f5f0] border border-[#e8e4dc] space-y-2 text-xs">
              <div className="flex justify-between text-[#6f716d]">
                <span>
                  Base Rate ({selectedProduct.category === 'suite' ? `${nights} night(s) × ${units}` : `${multiplier} unit(s)`})
                  {promoApplied ? ' · 10% Courtesy Applied' : ''}
                </span>
                <span className="font-mono-tabular text-[#202321]">${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[#6f716d]">
                <span>Taxes & Municipal Fees (14%)</span>
                <span className="font-mono-tabular text-[#202321]">${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#e8e4dc] text-sm font-semibold text-[#202321]">
                <span>Estimated Total (USD)</span>
                <span className="font-mono-tabular">${total.toFixed(2)}</span>
              </div>
            </div>

            {error && <p role="alert" className="text-xs text-[#dc2626]">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 border border-[#e8e4dc] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || selectedProduct.availableInventory === 0}
                className="px-6 py-2.5 bg-[#263d35] text-[#f7f5f0] text-xs font-semibold hover:bg-[#1c2f28] disabled:opacity-50 cursor-pointer"
              >
                {!user
                  ? 'Sign In to Complete Booking'
                  : submitting
                    ? 'Confirming & Sending Emails...'
                    : 'Confirm Reservation'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
