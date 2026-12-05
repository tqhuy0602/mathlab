import crypto from 'node:crypto';
import { and, desc, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  CreatePremiumOrderRequest,
  Me,
  PREMIUM_MONTHLY_PRICE_VND,
  PremiumOrderSummary,
  PremiumStatusResponse,
  PremiumSubscribeRequest,
} from '@mlab/schemas';
import type { Database } from '../db/index.js';
import { adminAuditLog, premiumRequests, users } from '../db/schema.js';
import { AppError } from '../errors.js';
import { assertPasswordChanged, authenticateRequest, isPremiumActive } from '../auth/middleware.js';
import { addOneMonth } from '../auth/premium.js';
import { buildMe } from '../auth/me.js';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generatePremiumReferenceCode(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
  }
  return `PRO-${out}`;
}

export interface PremiumRoutesDeps {
  db: Database;
}

export async function registerPremiumRoutes(
  app: FastifyInstance,
  deps: PremiumRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db } = deps;

  r.get(
    '/api/premium/status',
    {
      schema: {
        response: { 200: PremiumStatusResponse },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const active = isPremiumActive(user);
      return {
        plan: active ? ('premium' as const) : ('free' as const),
        isPremium: active,
        premiumUntil: active && user.premiumUntil ? user.premiumUntil.toISOString() : null,
        premiumCycle: active ? (user.premiumCycle ?? null) : null,
      };
    },
  );

  r.get(
    '/api/premium/requests',
    {
      schema: {
        response: { 200: z.array(PremiumOrderSummary) },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const rows = await db
        .select()
        .from(premiumRequests)
        .where(eq(premiumRequests.userId, user.id))
        .orderBy(desc(premiumRequests.createdAt));

      return rows.map((row) => ({
        id: row.id,
        referenceCode: row.referenceCode,
        amountVnd: row.amountVnd,
        durationMonths: row.durationMonths,
        transferNote: row.transferNote,
        status: row.status,
        paymentConfirmedAt: row.paymentConfirmedAt.toISOString(),
        createdAt: row.createdAt.toISOString(),
        reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
        rejectReason: row.rejectReason,
        activatedUntil: row.activatedUntil ? row.activatedUntil.toISOString() : null,
      }));
    },
  );

  r.post(
    '/api/premium/requests',
    {
      schema: {
        body: CreatePremiumOrderRequest,
        response: { 201: PremiumOrderSummary },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const existingPending = await db
        .select({ id: premiumRequests.id })
        .from(premiumRequests)
        .where(
          and(
            eq(premiumRequests.userId, user.id),
            eq(premiumRequests.status, 'pending'),
          ),
        )
        .limit(1);

      if (existingPending.length > 0) {
        throw new AppError(
          409,
          'PREMIUM_REQUEST_PENDING',
          'Bạn đang có yêu cầu mua gói Premium chờ Admin xác nhận chuyển khoản.',
        );
      }

      const now = new Date();
      const id = crypto.randomUUID();
      const referenceCode = generatePremiumReferenceCode();
      const transferNote = request.body.transferNote?.trim() || null;

      await db.insert(premiumRequests).values({
        id,
        referenceCode,
        userId: user.id,
        username: user.username,
        amountVnd: PREMIUM_MONTHLY_PRICE_VND,
        durationMonths: 1,
        transferNote,
        paymentConfirmed: true,
        paymentConfirmedAt: now,
        status: 'pending',
        reviewedBy: null,
        reviewedAt: null,
        rejectReason: null,
        activatedUntil: null,
        createdAt: now,
      });

      return reply.status(201).send({
        id,
        referenceCode,
        amountVnd: PREMIUM_MONTHLY_PRICE_VND,
        durationMonths: 1,
        transferNote,
        status: 'pending' as const,
        paymentConfirmedAt: now.toISOString(),
        createdAt: now.toISOString(),
        reviewedAt: null,
        rejectReason: null,
        activatedUntil: null,
      });
    },
  );

  // Chỉ Admin mới có thể kích hoạt trực tiếp không qua chuyển khoản QR
  r.post(
    '/api/premium/subscribe',
    {
      schema: {
        body: PremiumSubscribeRequest,
        response: { 200: Me },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      if (user.role !== 'admin') {
        throw new AppError(
          403,
          'PAYMENT_REQUIRED',
          'Vui lòng chuyển khoản 50.000đ qua mã QR và gửi xác nhận để kích hoạt gói Premium 1 tháng.',
        );
      }

      const baseDate =
        isPremiumActive(user) && user.premiumUntil && user.premiumUntil.getTime() > Date.now()
          ? user.premiumUntil
          : new Date();
      const premiumUntil = addOneMonth(baseDate);

      const [updated] = await db
        .update(users)
        .set({
          plan: 'premium',
          premiumUntil,
          premiumCycle: 'monthly',
        })
        .where(eq(users.id, user.id))
        .returning();

      await db.insert(adminAuditLog).values({
        id: crypto.randomUUID(),
        actorId: user.id,
        action: 'premium_subscribe',
        targetUserId: user.id,
        meta: { cycle: 'monthly', premiumUntil: premiumUntil.toISOString() },
        createdAt: new Date(),
      });

      return buildMe(db, updated ?? user);
    },
  );

  r.post(
    '/api/premium/cancel',
    {
      schema: {
        response: { 200: Me },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);

      const [updated] = await db
        .update(users)
        .set({
          plan: 'free',
          premiumUntil: null,
          premiumCycle: null,
        })
        .where(eq(users.id, user.id))
        .returning();

      await db.insert(adminAuditLog).values({
        id: crypto.randomUUID(),
        actorId: user.id,
        action: 'premium_cancel',
        targetUserId: user.id,
        meta: {},
        createdAt: new Date(),
      });

      return buildMe(db, updated ?? user);
    },
  );
}
