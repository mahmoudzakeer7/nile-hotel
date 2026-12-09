import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import type {
  AuthBootstrapStatus,
  ProductCategory,
  ReservationStatus,
  UserProfile,
} from './src/shared/types.js';
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './server/auth.js';
import {
  buildIcsContent,
  dispatchBookingEmails,
} from './server/calendarAndEmail.js';
import {
  DEFAULT_N8N_MCP_URL,
  testN8nMcpConnection,
} from './server/n8nMcp.js';
import { activityBus, repo } from './server/repository.js';

interface AuthenticatedRequest extends Request {
  authUser?: UserProfile;
}

const PORT = 3000;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice('Bearer '.length).trim();
}

async function resolveAuthUser(req: Request): Promise<UserProfile | null> {
  const token = getBearerToken(req);
  if (!token) return null;

  // 1. Verify HMAC app session token
  const payload = verifySessionToken(token);
  if (payload) {
    const user = await repo.getUserById(payload.sub);
    if (!user) return null;
    const { passwordHash: _ignored, ...safeUser } = user;
    return safeUser;
  }

  // 2. If Supabase configured, also accept verified Supabase JWTs
  const supabase = repo.getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.auth.getUser(token);
    if (!error && data?.user?.email) {
      const existing = await repo.getUserByEmail(data.user.email);
      if (existing) {
        const { passwordHash: _ignored, ...safeUser } = existing;
        return safeUser;
      }
    }
  }

  return null;
}

async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const user = await resolveAuthUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  req.authUser = user;
  next();
}

async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const user = await resolveAuthUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (user.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  req.authUser = user;
  next();
}

function getBootstrapStatus(): AuthBootstrapStatus {
  const envPasscode = Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim());
  const n8nTokenConfigured = Boolean(process.env.N8N_MCP_ACCESS_TOKEN?.trim());
  const n8nWebhookConfigured = Boolean(process.env.N8N_WEBHOOK_URL?.trim());
  return {
    supabaseConfigured: repo.isSupabaseConfigured(),
    emailProviderConfigured: n8nTokenConfigured || n8nWebhookConfigured,
    adminClaimed: envPasscode || repo.hasClaimedAdmin(),
    adminPasscodeFromEnv: envPasscode,
    adminNotificationEmail: repo.getAdminNotificationEmail(),
    n8nMcpUrl: process.env.N8N_MCP_URL?.trim() || DEFAULT_N8N_MCP_URL,
    n8nTokenConfigured,
    n8nWorkflowIdConfigured: Boolean(process.env.N8N_WORKFLOW_ID?.trim()),
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // --- Public System & Catalog Routes ---
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, status: getBootstrapStatus() });
  });

  app.get('/api/bootstrap', (_req, res) => {
    res.json(getBootstrapStatus());
  });

  app.get('/api/products', async (_req, res) => {
    const products = await repo.listProducts(false);
    res.json({ products });
  });

  app.get('/api/reviews', async (req, res) => {
    const productId = typeof req.query.productId === 'string' ? req.query.productId : undefined;
    const reviews = await repo.listReviews(productId);
    res.json({ reviews });
  });

  // --- Authentication Routes ---
  app.post('/api/auth/register', async (req, res) => {
    const { email, fullName, password, phone } = req.body ?? {};
    if (
      typeof email !== 'string' ||
      !EMAIL_REGEX.test(email.trim()) ||
      typeof fullName !== 'string' ||
      fullName.trim().length < 2 ||
      typeof password !== 'string' ||
      password.length < 6
    ) {
      res.status(400).json({
        error: 'Please enter a valid email, full name, and password (minimum 6 characters).',
      });
      return;
    }

    const existing = await repo.getUserByEmail(email);
    if (existing && existing.passwordHash) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const passwordHash = hashPassword(password);
    const created = await repo.createUser({
      email,
      fullName,
      passwordHash,
      role: 'guest',
      phone: typeof phone === 'string' ? phone : '',
    });

    const token = signSessionToken({
      sub: created.id,
      email: created.email,
      role: created.role,
    });

    await repo.appendActivityLog({
      actorEmail: created.email,
      actorRole: 'guest',
      actionType: 'auth_signup',
      targetType: 'user',
      targetId: created.id,
      summary: `${created.fullName} registered a new guest account.`,
    });

    res.status(201).json({ token, user: created });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    const envAdminPasscode = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
    const existing = await repo.getUserByEmail(cleanEmail);

    // Support configured env admin passcode override
    if (
      envAdminPasscode &&
      password === envAdminPasscode &&
      (!existing || existing.role === 'admin')
    ) {
      const adminUser =
        existing ||
        (await repo.createUser({
          email: cleanEmail,
          fullName: 'Property Administrator',
          passwordHash: hashPassword(envAdminPasscode),
          role: 'admin',
        }));

      const { passwordHash: _ignored, ...safeAdmin } = {
        ...adminUser,
        passwordHash: '',
      };
      const token = signSessionToken({
        sub: safeAdmin.id,
        email: safeAdmin.email,
        role: 'admin',
      });
      await repo.touchUserActivity(safeAdmin.id);
      await repo.appendActivityLog({
        actorEmail: safeAdmin.email,
        actorRole: 'admin',
        actionType: 'auth_signin',
        targetType: 'user',
        targetId: safeAdmin.id,
        summary: `Administrator ${safeAdmin.email} signed in.`,
      });
      res.json({ token, user: safeAdmin });
      return;
    }

    if (!existing || !verifyPassword(password, existing.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    await repo.touchUserActivity(existing.id);
    const { passwordHash: _ignored, ...safeUser } = existing;
    const token = signSessionToken({
      sub: safeUser.id,
      email: safeUser.email,
      role: safeUser.role,
    });

    await repo.appendActivityLog({
      actorEmail: safeUser.email,
      actorRole: safeUser.role,
      actionType: 'auth_signin',
      targetType: 'user',
      targetId: safeUser.id,
      summary: `${safeUser.fullName} (${safeUser.role}) signed in.`,
    });

    res.json({ token, user: safeUser });
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    const fresh = await repo.getUserById(req.authUser!.id);
    if (!fresh) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const { passwordHash: _ignored, ...safe } = fresh;
    res.json({ user: safe });
  });

  app.patch('/api/profile/preferences', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { fullName, phone, preferredLanguage, dietaryNotes, roomPreferences } = req.body ?? {};
    const updated = await repo.updateUserProfile(req.authUser!.id, {
      ...(typeof fullName === 'string' && fullName.trim().length >= 2
        ? { fullName: fullName.trim() }
        : {}),
      ...(typeof phone === 'string' ? { phone: phone.trim() } : {}),
      ...(preferredLanguage === 'en' || preferredLanguage === 'ar'
        ? { preferredLanguage }
        : {}),
      ...(typeof dietaryNotes === 'string' ? { dietaryNotes: dietaryNotes.trim() } : {}),
      ...(typeof roomPreferences === 'string' ? { roomPreferences: roomPreferences.trim() } : {}),
    });

    if (!updated) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ user: updated });
  });

  // --- Authenticated Guest Reservations & Reviews ---
  app.get('/api/reservations/mine', requireAuth, async (req: AuthenticatedRequest, res) => {
    const reservations = await repo.listReservationsForUser(req.authUser!.id);
    res.json({ reservations });
  });

  app.post('/api/reservations', requireAuth, async (req: AuthenticatedRequest, res) => {
    const {
      productId,
      checkIn,
      checkOut,
      timeSlot,
      guestsCount,
      units,
      promoCode,
      specialRequests,
    } = req.body ?? {};

    if (typeof productId !== 'string' || typeof checkIn !== 'string') {
      res.status(400).json({ error: 'Product and check-in date are required.' });
      return;
    }

    const product = await repo.getProductById(productId);
    if (!product || !product.active) {
      res.status(404).json({ error: 'Selected product is unavailable.' });
      return;
    }

    const cleanCheckIn = checkIn.trim();
    const cleanCheckOut =
      typeof checkOut === 'string' && checkOut.trim() ? checkOut.trim() : cleanCheckIn;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanCheckIn) || !/^\d{4}-\d{2}-\d{2}$/.test(cleanCheckOut)) {
      res.status(400).json({ error: 'Dates must follow YYYY-MM-DD format.' });
      return;
    }

    if (product.category === 'suite' && cleanCheckOut <= cleanCheckIn) {
      res.status(400).json({ error: 'Check-out date must be after check-in date for suite stays.' });
      return;
    }

    const cleanGuests = Math.max(1, Math.min(product.maxGuests, Number(guestsCount) || 1));
    const cleanUnits = Math.max(1, Math.min(product.availableInventory || 1, Number(units) || 1));

    try {
      const reservation = await repo.createReservation({
        user: req.authUser!,
        product,
        checkIn: cleanCheckIn,
        checkOut: cleanCheckOut,
        timeSlot: typeof timeSlot === 'string' ? timeSlot.trim() : '',
        guestsCount: cleanGuests,
        units: cleanUnits,
        promoCode: typeof promoCode === 'string' ? promoCode.trim() : '',
        specialRequests: typeof specialRequests === 'string' ? specialRequests.trim() : '',
      });

      // 1. Send confirmation email to Client, THEN send alert email to Admin
      const { clientDispatch, adminDispatch } = await dispatchBookingEmails({
        reservation,
        adminRecipientEmail: repo.getAdminNotificationEmail(),
      });

      await repo.appendEmailDispatch(clientDispatch);
      await repo.appendEmailDispatch(adminDispatch);
      await repo.updateReservationEmailStatuses(
        reservation.id,
        clientDispatch.status,
        adminDispatch.status
      );

      reservation.clientEmailStatus = clientDispatch.status;
      reservation.adminEmailStatus = adminDispatch.status;

      await repo.appendActivityLog({
        actorEmail: req.authUser!.email,
        actorRole: req.authUser!.role,
        actionType: 'booking_created',
        targetType: 'reservation',
        targetId: reservation.bookingRef,
        summary: `${req.authUser!.fullName} reserved ${product.name} (${reservation.bookingRef}, $${reservation.totalUsd.toFixed(2)}).`,
        metadata: { amountUsd: reservation.totalUsd, units: cleanUnits },
      });

      await repo.appendActivityLog({
        actorEmail: 'concierge@nilepavilion.cairo',
        actorRole: 'system',
        actionType: 'email_client_sent',
        targetType: 'email',
        targetId: reservation.bookingRef,
        summary: `Client confirmation email (${clientDispatch.status}) sent to ${reservation.guestEmail}.`,
      });

      await repo.appendActivityLog({
        actorEmail: 'concierge@nilepavilion.cairo',
        actorRole: 'system',
        actionType: 'email_admin_alert',
        targetType: 'email',
        targetId: reservation.bookingRef,
        summary: `Admin booking alert (${adminDispatch.status}) dispatched to ${adminDispatch.recipientEmail} for ${reservation.bookingRef}.`,
      });

      res.status(201).json({
        reservation,
        clientDispatch,
        adminDispatch,
      });
    } catch (error) {
      res.status(409).json({
        error: error instanceof Error ? error.message : 'Unable to complete reservation.',
      });
    }
  });

  app.get('/api/reservations/:bookingRef/calendar.ics', async (req, res) => {
    const reservation = await repo.getReservationByRef(req.params.bookingRef);
    if (!reservation) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }
    const ics = buildIcsContent(reservation);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="nile-pavilion-${reservation.bookingRef}.ics"`
    );
    res.send(ics);
  });

  app.post('/api/reviews', requireAuth, async (req: AuthenticatedRequest, res) => {
    const { productId, rating, title, comment, authorLocation } = req.body ?? {};
    if (
      typeof productId !== 'string' ||
      typeof title !== 'string' ||
      title.trim().length < 3 ||
      typeof comment !== 'string' ||
      comment.trim().length < 10
    ) {
      res.status(400).json({
        error: 'Please provide a product, review headline, and comment (at least 10 characters).',
      });
      return;
    }

    const product = await repo.getProductById(productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const review = await repo.createReview({
      user: req.authUser!,
      product,
      rating: Number(rating) || 5,
      title,
      comment,
      authorLocation: typeof authorLocation === 'string' ? authorLocation : undefined,
    });

    await repo.appendActivityLog({
      actorEmail: req.authUser!.email,
      actorRole: req.authUser!.role,
      actionType: 'review_posted',
      targetType: 'review',
      targetId: review.id,
      summary: `${req.authUser!.fullName} rated ${product.name} ${review.rating}/5: "${review.title}".`,
    });

    res.status(201).json({ review });
  });

  // --- Admin Dashboard Routes ---
  app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
    const [analytics, users, products, reservations, logs, emails, reviews] =
      await Promise.all([
        repo.getAnalyticsSummary(),
        repo.listUsers(),
        repo.listProducts(true),
        repo.listAllReservations(),
        repo.listActivityLogs(100),
        repo.listEmailDispatches(50),
        repo.listReviews(),
      ]);

    res.json({
      analytics,
      users,
      products,
      reservations,
      logs,
      emails,
      reviews,
      bootstrap: getBootstrapStatus(),
    });
  });

  app.patch('/api/admin/users/:userId', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const {
      vipTier,
      role,
      customWelcomeTitle,
      customWelcomeNote,
      conciergeServices,
      featuredOfferIds,
      dietaryNotes,
      roomPreferences,
    } = req.body ?? {};

    const updated = await repo.updateUserProfile(req.params.userId, {
      ...(vipTier === 'Standard' || vipTier === 'Nile Gold' || vipTier === 'Patron'
        ? { vipTier }
        : {}),
      ...(role === 'guest' || role === 'admin' ? { role } : {}),
      ...(typeof customWelcomeTitle === 'string' ? { customWelcomeTitle } : {}),
      ...(typeof customWelcomeNote === 'string' ? { customWelcomeNote } : {}),
      ...(Array.isArray(conciergeServices)
        ? { conciergeServices: conciergeServices.map(String) }
        : {}),
      ...(Array.isArray(featuredOfferIds)
        ? { featuredOfferIds: featuredOfferIds.map(String) }
        : {}),
      ...(typeof dietaryNotes === 'string' ? { dietaryNotes } : {}),
      ...(typeof roomPreferences === 'string' ? { roomPreferences } : {}),
    });

    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    await repo.appendActivityLog({
      actorEmail: req.authUser!.email,
      actorRole: 'admin',
      actionType: 'profile_customized',
      targetType: 'user',
      targetId: updated.email,
      summary: `Customized VIP tier (${updated.vipTier}) & concierge services for ${updated.fullName}.`,
    });

    res.json({ user: updated });
  });

  app.post('/api/admin/products', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const {
      category,
      name,
      subtitle,
      summary,
      description,
      image,
      priceUsd,
      priceUnit,
      totalInventory,
      maxGuests,
      specs,
    } = req.body ?? {};

    const validCategories: ProductCategory[] = ['suite', 'dining', 'experience', 'offer'];
    if (
      !validCategories.includes(category) ||
      typeof name !== 'string' ||
      name.trim().length < 2 ||
      typeof summary !== 'string' ||
      summary.trim().length < 4
    ) {
      res.status(400).json({ error: 'Valid category, name, and summary are required.' });
      return;
    }

    const total = Math.max(1, Math.floor(Number(totalInventory) || 4));
    const created = await repo.createProduct({
      category,
      name: name.trim(),
      subtitle: typeof subtitle === 'string' ? subtitle.trim() : 'Garden City Residence',
      summary: summary.trim(),
      description: typeof description === 'string' && description.trim() ? description.trim() : summary.trim(),
      image:
        typeof image === 'string' && image.startsWith('/src/assets/images/')
          ? image
          : '/src/assets/images/suite_royal_nile_1796407455329.jpg',
      imageAlt: `${name.trim()} at Nile Pavilion Cairo`,
      priceUsd: Math.max(0, Number(priceUsd) || 250),
      priceUnit: typeof priceUnit === 'string' && priceUnit.trim() ? priceUnit.trim() : 'night',
      totalInventory: total,
      availableInventory: total,
      maxGuests: Math.max(1, Math.floor(Number(maxGuests) || 2)),
      specs: Array.isArray(specs) ? specs.map(String) : ['Garden City', 'Curated Service'],
      highlights: ['Included in concierge catalog', 'Real-time availability tracking'],
      policies: 'Standard Nile Pavilion Cairo cancellation policy applies.',
      active: true,
    });

    await repo.appendActivityLog({
      actorEmail: req.authUser!.email,
      actorRole: 'admin',
      actionType: 'inventory_created',
      targetType: 'product',
      targetId: created.id,
      summary: `Added new ${created.category} catalog item: ${created.name} ($${created.priceUsd}).`,
    });

    res.status(201).json({ product: created });
  });

  app.patch('/api/admin/products/:productId', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const updated = await repo.updateProduct(req.params.productId, req.body ?? {});
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    await repo.appendActivityLog({
      actorEmail: req.authUser!.email,
      actorRole: 'admin',
      actionType: 'inventory_updated',
      targetType: 'product',
      targetId: updated.id,
      summary: `Updated inventory for ${updated.name}: ${updated.availableInventory}/${updated.totalInventory} available at $${updated.priceUsd}.`,
    });

    res.json({ product: updated });
  });

  app.patch(
    '/api/admin/reservations/:reservationId',
    requireAdmin,
    async (req: AuthenticatedRequest, res) => {
      const { status } = req.body ?? {};
      const valid: ReservationStatus[] = ['confirmed', 'checked_in', 'completed', 'cancelled'];
      if (!valid.includes(status)) {
        res.status(400).json({ error: 'Invalid reservation status.' });
        return;
      }

      const updated = await repo.updateReservationStatus(req.params.reservationId, status);
      if (!updated) {
        res.status(404).json({ error: 'Reservation not found.' });
        return;
      }

      await repo.appendActivityLog({
        actorEmail: req.authUser!.email,
        actorRole: 'admin',
        actionType: 'booking_status_updated',
        targetType: 'reservation',
        targetId: updated.bookingRef,
        summary: `Updated reservation ${updated.bookingRef} status to ${updated.status}.`,
      });

      res.json({ reservation: updated });
    }
  );

  // n8n MCP Connection Test & Workflow Download (Admin Only)
  app.post('/api/admin/n8n/test', requireAdmin, async (_req, res) => {
    const result = await testN8nMcpConnection();
    res.json(result);
  });

  app.get('/api/admin/n8n/workflow.json', requireAdmin, (_req, res) => {
    const workflowPath = path.resolve(
      process.cwd(),
      'n8n',
      'reservation-confirmation-workflow.json'
    );
    if (!fs.existsSync(workflowPath)) {
      res.status(404).json({ error: 'n8n workflow template not found.' });
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="nile-pavilion-n8n-workflow.json"'
    );
    res.sendFile(workflowPath);
  });

  // Real-time Server-Sent Events stream for Admin Activity Logs
  app.get('/api/admin/logs/stream', async (req, res) => {
    const token = typeof req.query.token === 'string' ? req.query.token : getBearerToken(req);
    const payload = token ? verifySessionToken(token) : null;
    if (!payload || payload.role !== 'admin') {
      res.status(401).json({ error: 'Admin authorization required for live stream.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const onActivity = (log: unknown) => {
      res.write(`data: ${JSON.stringify(log)}\n\n`);
    };

    activityBus.on('activity', onActivity);
    const heartbeat = setInterval(() => {
      res.write(': ping\n\n');
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      activityBus.off('activity', onActivity);
    });
  });

  // --- Vite / Production Static Assets ---
  if (process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'))) {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nile Pavilion Cairo server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
