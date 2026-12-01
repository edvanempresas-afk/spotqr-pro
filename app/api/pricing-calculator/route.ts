import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedClientUser } from '@/lib/client-auth';
import { isAdminRequestAuthenticated } from '@/lib/admin-auth';
import {
  FREE_CALCULATOR_DAILY_LIMIT,
  consumeCalculatorDailyUseAsync,
  getCalculatorDailyUsageAsync,
  getSuggestedSegmentForUser,
  isUserProActive,
  persistSliceToCloud,
  syncDbFromCloud,
  updateClientBusinessSegment,
} from '@/lib/db';
import {
  BusinessSegmentId,
  isValidBusinessSegment,
} from '@/lib/business-segments';
import {
  PricingCalculationInput,
  calculateProductPricing,
} from '@/lib/pricing-calculator';

export const dynamic = 'force-dynamic';

function buildAnonActorKey(req: NextRequest): string {
  const fwd =
    req.headers.get('x-forwarded-for') ||
    req.headers.get('x-real-ip') ||
    'unknown';
  const ip = fwd.split(',')[0].trim();
  const ua = req.headers.get('user-agent') || '';
  const digest = crypto
    .createHash('sha256')
    .update(`${ip}|${ua.slice(0, 60)}`)
    .digest('hex')
    .slice(0, 16);
  return `anon-${digest}`;
}

async function resolveCalculatorActor(req: NextRequest) {
  await syncDbFromCloud();
  const clientUser = getAuthenticatedClientUser(req);
  const isAdmin = isAdminRequestAuthenticated(req);
  const isPro = clientUser
    ? isUserProActive(clientUser.id, clientUser.email, isAdmin)
    : isAdmin;
  const userKey = clientUser
    ? `user-${clientUser.id}`
    : isAdmin
    ? 'admin-spotqr'
    : buildAnonActorKey(req);

  const savedSegment: BusinessSegmentId | null =
    clientUser?.businessSegment &&
    isValidBusinessSegment(clientUser.businessSegment)
      ? clientUser.businessSegment
      : null;

  const suggestedSegment = getSuggestedSegmentForUser(clientUser);

  return {
    clientUser,
    isAdmin,
    isPro,
    userKey,
    savedSegment,
    suggestedSegment,
  };
}

export async function GET(req: NextRequest) {
  const actor = await resolveCalculatorActor(req);
  const usage = await getCalculatorDailyUsageAsync(actor.userKey);
  const limit = actor.isPro ? null : FREE_CALCULATOR_DAILY_LIMIT;
  const remainingToday = actor.isPro
    ? null
    : Math.max(0, FREE_CALCULATOR_DAILY_LIMIT - usage.count);

  return NextResponse.json(
    {
      success: true,
      authenticated: Boolean(actor.clientUser || actor.isAdmin),
      isPro: actor.isPro,
      usedToday: usage.count,
      limit,
      remainingToday,
      dateKey: usage.dateKey,
      savedSegment: actor.savedSegment,
      suggestedSegment: actor.suggestedSegment,
      history: actor.isPro ? usage.history : usage.history.slice(0, 2),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  try {
    const actor = await resolveCalculatorActor(req);
    const body = await req.json();
    const action = String(body.action || 'calculate');

    if (action === 'save_segment') {
      if (!actor.clientUser) {
        return NextResponse.json(
          { error: 'Faça login para salvar seu ramo no cadastro.' },
          { status: 401 }
        );
      }
      const segment = body.segmentId;
      if (!isValidBusinessSegment(segment)) {
        return NextResponse.json(
          { error: 'Segmento inválido.' },
          { status: 400 }
        );
      }
      const updated = updateClientBusinessSegment(
        actor.clientUser.id,
        actor.clientUser.email,
        segment
      );
      if (!updated) {
        return NextResponse.json(
          { error: 'Conta não encontrada.' },
          { status: 404 }
        );
      }
      await persistSliceToCloud('users');
      return NextResponse.json({
        success: true,
        businessSegment: updated.businessSegment,
      });
    }

    const input: PricingCalculationInput = {
      segmentId: isValidBusinessSegment(body.segmentId)
        ? body.segmentId
        : actor.suggestedSegment,
      productName:
        typeof body.productName === 'string' ? body.productName : undefined,
      materialsCost: Number(body.materialsCost || 0),
      materialItems: Array.isArray(body.materialItems)
        ? body.materialItems
        : undefined,
      packagingCost: Number(body.packagingCost || 0),
      shippingOrExtraCost: Number(body.shippingOrExtraCost || 0),
      includeManualLabor: Boolean(body.includeManualLabor),
      laborHours: Number(body.laborHours || 0),
      laborMinutes: Number(body.laborMinutes || 0),
      hourlyRate: Number(body.hourlyRate || 0),
      monthlyProLaboreTarget: Number(body.monthlyProLaboreTarget || 0),
      monthlyWorkingHours: Number(body.monthlyWorkingHours || 0),
      machineEnergyAndWearCost: Number(body.machineEnergyAndWearCost || 0),
      includeFixedOverhead: Boolean(body.includeFixedOverhead),
      monthlyFixedCosts: Number(body.monthlyFixedCosts || 0),
      estimatedMonthlyUnits: Number(body.estimatedMonthlyUnits || 1),
      channelFeePercent: Number(body.channelFeePercent || 0),
      taxPercent: Number(body.taxPercent || 0),
      profitMarginPercent: Number(body.profitMarginPercent || 0),
      batchQuantity: Number(body.batchQuantity || 1),
      applyPsychologicalRounding: Boolean(body.applyPsychologicalRounding),
    };

    const result = calculateProductPricing(input);
    const usage = await consumeCalculatorDailyUseAsync({
      userKey: actor.userKey,
      isPro: actor.isPro,
      result,
    });

    if (!usage.allowed) {
      return NextResponse.json(
        {
          success: false,
          limitReached: true,
          isPro: false,
          usedToday: usage.usedToday,
          limit: usage.limit,
          remainingToday: 0,
          dateKey: usage.dateKey,
          error:
            'Você já utilizou seus 2 cálculos gratuitos de hoje na Calculadora de Precificação. Assine o Plano PRO para liberar cálculos ilimitados todos os dias!',
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      result,
      isPro: actor.isPro,
      usedToday: usage.usedToday,
      limit: usage.limit,
      remainingToday: usage.remainingToday,
      dateKey: usage.dateKey,
      history: actor.isPro ? usage.history : usage.history.slice(0, 2),
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Não foi possível calcular o preço.',
      },
      { status: 400 }
    );
  }
}
