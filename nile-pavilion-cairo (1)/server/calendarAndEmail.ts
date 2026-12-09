import crypto from 'node:crypto';
import type { EmailDispatch, Reservation } from '../src/shared/types.js';
import { triggerN8nReservationWorkflow } from './n8nMcp.js';

function formatIcsDate(dateStr: string, hour = 15, minute = 0): string {
  const clean = dateStr.replaceAll('-', '');
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${clean}T${hh}${mm}00Z`;
}

export function buildIcsContent(reservation: Reservation): string {
  const isSuite = reservation.productCategory === 'suite' || reservation.productCategory === 'offer';
  const startStamp = formatIcsDate(reservation.checkIn, isSuite ? 15 : 17, 0);
  const endDate = reservation.checkOut >= reservation.checkIn ? reservation.checkOut : reservation.checkIn;
  const endStamp = formatIcsDate(endDate, isSuite ? 12 : 20, 0);
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const clean = (val: string) => val.replace(/[\r\n]+/g, ' ').trim();
  const summary = `Nile Pavilion Cairo: ${clean(reservation.productName)} (${clean(reservation.bookingRef)})`;
  const description = [
    `Booking Reference: ${clean(reservation.bookingRef)}`,
    `Guest: ${clean(reservation.guestName)}`,
    `Category: ${clean(reservation.productCategory.toUpperCase())}`,
    `Guests: ${reservation.guestsCount}`,
    reservation.timeSlot ? `Time Slot: ${clean(reservation.timeSlot)}` : '',
    `Total: $${reservation.totalUsd.toFixed(2)} USD`,
    reservation.specialRequests ? `Notes: ${clean(reservation.specialRequests)}` : '',
  ]
    .filter(Boolean)
    .join('\\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nile Pavilion Cairo//Reservation Concierge//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${reservation.bookingRef}@nilepavilion.cairo`,
    `DTSTAMP:${nowStamp}`,
    `DTSTART:${startStamp}`,
    `DTEND:${endStamp}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    'LOCATION:1089 Corniche El Nil, Garden City, Cairo, Egypt',
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export async function dispatchBookingEmails(params: {
  reservation: Reservation;
  adminRecipientEmail: string;
}): Promise<{
  clientDispatch: EmailDispatch;
  adminDispatch: EmailDispatch;
}> {
  const { reservation, adminRecipientEmail } = params;
  const targetAdminEmail = adminRecipientEmail || 'mahmoudzakeer300@gmail.com';
  const icsContent = buildIcsContent(reservation);

  const n8nResult = await triggerN8nReservationWorkflow({
    reservation,
    adminNotificationEmail: targetAdminEmail,
    icsContent,
  });

  const clientSubject = `Reservation Confirmed · Nile Pavilion Cairo (${reservation.bookingRef})`;
  const clientDispatch: EmailDispatch = {
    id: crypto.randomUUID(),
    recipientEmail: reservation.guestEmail,
    recipientRole: 'client',
    subject: clientSubject,
    bodyPreview: `Dear ${reservation.guestName}, your reservation for ${reservation.productName} (${reservation.checkIn} to ${reservation.checkOut}, ${reservation.guestsCount} guests) is confirmed. Total: $${reservation.totalUsd.toFixed(2)}. Calendar (.ics) invite attached. [${n8nResult.detail}]`,
    bookingRef: reservation.bookingRef,
    provider: n8nResult.provider,
    status: n8nResult.status,
    createdAt: new Date().toISOString(),
  };

  // Trigger Admin Alert Email record sequentially AFTER client confirmation dispatch
  const adminSubject = `New Booking Request Alert · ${reservation.bookingRef} ($${reservation.totalUsd.toFixed(2)})`;
  const adminDispatch: EmailDispatch = {
    id: crypto.randomUUID(),
    recipientEmail: targetAdminEmail,
    recipientRole: 'admin',
    subject: adminSubject,
    bodyPreview: `Admin Alert to ${targetAdminEmail}: ${reservation.guestName} (${reservation.guestEmail}) confirmed ${reservation.productName} for ${reservation.checkIn} to ${reservation.checkOut}. Total: $${reservation.totalUsd.toFixed(2)}. Client mail status: ${clientDispatch.status}.`,
    bookingRef: reservation.bookingRef,
    provider: n8nResult.provider,
    status: n8nResult.status,
    createdAt: new Date().toISOString(),
  };

  return { clientDispatch, adminDispatch };
}
