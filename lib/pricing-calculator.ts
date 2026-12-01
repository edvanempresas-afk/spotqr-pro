import {
  BusinessSegmentId,
  getBusinessSegmentPreset,
} from './business-segments';

export interface MaterialCostItemInput {
  id: string;
  name: string;
  cost: number;
}

export interface PricingCalculationInput {
  segmentId: BusinessSegmentId;
  productName?: string;
  /** Custo direto único ou soma automática dos itens da ficha técnica */
  materialsCost: number;
  materialItems?: MaterialCostItemInput[];
  packagingCost: number;
  shippingOrExtraCost?: number;
  /** Opcional para produtos manuais / artesanais / sob encomenda */
  includeManualLabor: boolean;
  laborHours: number;
  laborMinutes?: number;
  hourlyRate: number;
  /** Se usuário preferir calcular valor/hora pelo salário desejado mensal */
  monthlyProLaboreTarget?: number;
  monthlyWorkingHours?: number;
  /** Impressão 3D / energia e desgaste de máquina por peça (opcional) */
  machineEnergyAndWearCost?: number;
  /** Rateio opcional de custos fixos (aluguel, internet, energia do ateliê/loja) */
  includeFixedOverhead: boolean;
  monthlyFixedCosts?: number;
  estimatedMonthlyUnits?: number;
  /** Despesas variáveis (%) sobre o preço de venda */
  channelFeePercent: number;
  taxPercent: number;
  /** Margem de lucro líquida desejada sobre o preço de venda (%) */
  profitMarginPercent: number;
  /** Quantidade de unidades no lote (default: 1) */
  batchQuantity?: number;
  /** Aplicar arredondamento psicológico (.90) */
  applyPsychologicalRounding?: boolean;
}

export interface PricingCalculationResult {
  segmentId: BusinessSegmentId;
  segmentLabel: string;
  productName: string;
  batchQuantity: number;
  /** Custos por 1 unidade */
  unitMaterialsCost: number;
  unitPackagingCost: number;
  unitLaborCost: number;
  totalLaborHours: number;
  effectiveHourlyRate: number;
  unitMachineCost: number;
  unitFixedOverheadCost: number;
  unitTotalDirectCost: number;
  /** Percentuais aplicados */
  channelFeePercent: number;
  taxPercent: number;
  desiredProfitMarginPercent: number;
  totalVariableAndProfitPercent: number;
  markupDivisor: number;
  /** Preços e lucro final */
  exactSuggestedPrice: number;
  suggestedPrice: number;
  channelFeeValue: number;
  taxValue: number;
  netProfitPerUnit: number;
  realProfitMarginPercent: number;
  markupMultiplier: number;
  /** Preço piso (empate/custo + taxas, sem lucro) */
  breakEvenPrice: number;
  /** Comparativo SpotQR PIX (0% comissão) vs Marketplace */
  spotqrDirectGainDifference: number;
  marketplaceEquivalentPrice: number;
  /** Sugestão de preço âncora ("De:") e desconto PIX (-5%) */
  suggestedAnchorOriginalPrice: number;
  suggestedPixPromoPrice: number;
  /** Distribuição percentual para gráfico de barras */
  breakdown: {
    materialsPct: number;
    laborPct: number;
    overheadPct: number;
    feesAndTaxPct: number;
    profitPct: number;
  };
  insights: string[];
  calculatedAt: string;
}

export function getTodayBrtDateKey(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // Fallback ISO UTC-3
  }
  const brt = new Date(now.getTime() - 3 * 60 * 60 * 1000);
  return brt.toISOString().slice(0, 10);
}

function clampNonNegative(val: unknown, max: number = 1_000_000): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(max, num);
}

function roundMoney(val: number): number {
  return Number(Math.max(0, val).toFixed(2));
}

function toPsychologicalPrice(exact: number): number {
  if (exact <= 1) return roundMoney(exact);
  const floorInt = Math.floor(exact);
  const decimal = exact - floorInt;
  if (decimal <= 0.45) {
    return Number((Math.max(1, floorInt) - 0.1).toFixed(2));
  }
  return Number((floorInt + 0.9).toFixed(2));
}

export function calculateProductPricing(
  input: PricingCalculationInput
): PricingCalculationResult {
  const preset = getBusinessSegmentPreset(input.segmentId);
  const batchQuantity = Math.max(
    1,
    Math.floor(clampNonNegative(input.batchQuantity ?? 1, 10_000) || 1)
  );

  const itemsSum = Array.isArray(input.materialItems)
    ? input.materialItems.reduce((acc, it) => acc + clampNonNegative(it.cost), 0)
    : 0;
  const rawMaterials =
    itemsSum > 0 ? itemsSum : clampNonNegative(input.materialsCost);

  const rawPackaging = clampNonNegative(input.packagingCost);
  const rawShippingExtra = clampNonNegative(input.shippingOrExtraCost ?? 0);
  const unitMaterialsCost = roundMoney((rawMaterials + rawShippingExtra) / batchQuantity);
  const unitPackagingCost = roundMoney(rawPackaging / batchQuantity);

  const proLabore = clampNonNegative(input.monthlyProLaboreTarget ?? 0);
  const monthlyHrs = clampNonNegative(input.monthlyWorkingHours ?? 0);
  const computedHourlyFromSalary =
    proLabore > 0 && monthlyHrs > 0 ? roundMoney(proLabore / monthlyHrs) : 0;
  const effectiveHourlyRate =
    clampNonNegative(input.hourlyRate) ||
    computedHourlyFromSalary ||
    preset.defaultHourlyRate;

  const hoursPart = clampNonNegative(input.laborHours, 1000);
  const minutesPart = clampNonNegative(input.laborMinutes ?? 0, 59);
  const totalLaborHours = Number((hoursPart + minutesPart / 60).toFixed(2));
  const unitLaborCost = input.includeManualLabor
    ? roundMoney((totalLaborHours * effectiveHourlyRate) / batchQuantity)
    : 0;

  const unitMachineCost = preset.hasMachineCost
    ? roundMoney(clampNonNegative(input.machineEnergyAndWearCost ?? 0) / batchQuantity)
    : 0;

  let unitFixedOverheadCost = 0;
  if (input.includeFixedOverhead) {
    const monthlyFixed = clampNonNegative(input.monthlyFixedCosts ?? 0);
    const monthlyUnits = Math.max(
      1,
      clampNonNegative(input.estimatedMonthlyUnits ?? 1, 1_000_000) || 1
    );
    unitFixedOverheadCost = roundMoney(monthlyFixed / monthlyUnits);
  }

  const unitTotalDirectCost = roundMoney(
    unitMaterialsCost +
      unitPackagingCost +
      unitLaborCost +
      unitMachineCost +
      unitFixedOverheadCost
  );

  const channelFeePercent = clampNonNegative(input.channelFeePercent, 60);
  const taxPercent = clampNonNegative(input.taxPercent, 45);
  const desiredProfitMarginPercent = clampNonNegative(input.profitMarginPercent, 85);

  const totalPct = channelFeePercent + taxPercent + desiredProfitMarginPercent;
  if (totalPct >= 95) {
    throw new Error(
      'A soma de taxas, impostos e margem de lucro deve ser menor que 95% do preço de venda.'
    );
  }

  const markupDivisor = Number((1 - totalPct / 100).toFixed(4));
  const exactSuggestedPrice =
    unitTotalDirectCost > 0
      ? roundMoney(unitTotalDirectCost / markupDivisor)
      : 0;
  const suggestedPrice = input.applyPsychologicalRounding
    ? toPsychologicalPrice(exactSuggestedPrice)
    : exactSuggestedPrice;

  const channelFeeValue = roundMoney((suggestedPrice * channelFeePercent) / 100);
  const taxValue = roundMoney((suggestedPrice * taxPercent) / 100);
  const netProfitPerUnit = roundMoney(
    suggestedPrice - unitTotalDirectCost - channelFeeValue - taxValue
  );
  const realProfitMarginPercent =
    suggestedPrice > 0
      ? Number(((netProfitPerUnit / suggestedPrice) * 100).toFixed(1))
      : 0;
  const markupMultiplier =
    unitTotalDirectCost > 0
      ? Number((suggestedPrice / unitTotalDirectCost).toFixed(2))
      : 1;

  const breakEvenDivisor = Math.max(
    0.1,
    1 - (channelFeePercent + taxPercent) / 100
  );
  const breakEvenPrice =
    unitTotalDirectCost > 0
      ? roundMoney(unitTotalDirectCost / breakEvenDivisor)
      : 0;

  // Comparison against marketplace fee preset (e.g. iFood/Shopee/ML 18-23%)
  const mktPct = Math.min(
    94,
    preset.defaultMarketplacesFeePercent + taxPercent + desiredProfitMarginPercent
  );
  const marketplaceEquivalentPrice =
    unitTotalDirectCost > 0
      ? roundMoney(unitTotalDirectCost / Math.max(0.08, 1 - mktPct / 100))
      : 0;
  const spotqrDirectGainDifference = roundMoney(
    Math.max(0, marketplaceEquivalentPrice - suggestedPrice)
  );

  // Catalog PRO suggestions
  const suggestedAnchorOriginalPrice =
    suggestedPrice > 0 ? roundMoney(suggestedPrice * 1.18) : 0;
  const pixCandidate = roundMoney(suggestedPrice * 0.95);
  const suggestedPixPromoPrice =
    pixCandidate > breakEvenPrice ? pixCandidate : suggestedPrice;

  const denom = Math.max(suggestedPrice, 0.01);
  const materialsPct = Number(
    (((unitMaterialsCost + unitPackagingCost) / denom) * 100).toFixed(1)
  );
  const laborPct = Number(((unitLaborCost / denom) * 100).toFixed(1));
  const overheadPct = Number(
    (((unitMachineCost + unitFixedOverheadCost) / denom) * 100).toFixed(1)
  );
  const feesAndTaxPct = Number(
    (((channelFeeValue + taxValue) / denom) * 100).toFixed(1)
  );
  const profitPct = Number(
    Math.max(0, 100 - materialsPct - laborPct - overheadPct - feesAndTaxPct).toFixed(1)
  );

  const insights: string[] = [];
  if (unitTotalDirectCost <= 0) {
    insights.push(
      'Preencha seus custos diretos ou horas trabalhadas para obter a formação exata do preço.'
    );
  } else {
    if (preset.isManualLabor && (!input.includeManualLabor || totalLaborHours === 0)) {
      insights.push(
        `Atenção: você não incluiu suas horas manuais neste cálculo. Caso produza sob encomenda, ativar "Horas Trabalhadas" garante que você também receba pelo seu tempo.`
      );
    } else if (unitLaborCost > 0) {
      insights.push(
        `Seu trabalho manual está valorizado em R$ ${unitLaborCost.toFixed(
          2
        )} (${totalLaborHours}h a R$ ${effectiveHourlyRate.toFixed(2)}/h), além do lucro líquido do negócio.`
      );
    }
    if (realProfitMarginPercent < preset.defaultRecommendedMarginMin) {
      insights.push(
        `Sua margem líquida final (${realProfitMarginPercent}%) está abaixo da faixa saudável para ${preset.shortLabel} (${preset.defaultRecommendedMarginMin}% a ${preset.defaultRecommendedMarginMax}%).`
      );
    } else {
      insights.push(
        `Margem saudável de ${realProfitMarginPercent}% (Markup ${markupMultiplier}x). Preço mínimo para não ter prejuízo: R$ ${breakEvenPrice.toFixed(2)}.`
      );
    }
    if (channelFeePercent <= 1.5 && spotqrDirectGainDifference > 1) {
      insights.push(
        `Vendendo pelo seu Catálogo SpotQR (PIX direto sem comissão), seu produto pode sair R$ ${spotqrDirectGainDifference.toFixed(
          2
        )} mais competitivo que em marketplaces (${preset.defaultMarketplacesFeePercent}% de taxa) mantendo o mesmo lucro!`
      );
    }
  }

  return {
    segmentId: preset.id,
    segmentLabel: preset.label,
    productName: (input.productName || '').trim() || 'Produto Calculado',
    batchQuantity,
    unitMaterialsCost,
    unitPackagingCost,
    unitLaborCost,
    totalLaborHours,
    effectiveHourlyRate,
    unitMachineCost,
    unitFixedOverheadCost,
    unitTotalDirectCost,
    channelFeePercent,
    taxPercent,
    desiredProfitMarginPercent,
    totalVariableAndProfitPercent: Number(totalPct.toFixed(1)),
    markupDivisor,
    exactSuggestedPrice,
    suggestedPrice,
    channelFeeValue,
    taxValue,
    netProfitPerUnit,
    realProfitMarginPercent,
    markupMultiplier,
    breakEvenPrice,
    spotqrDirectGainDifference,
    marketplaceEquivalentPrice,
    suggestedAnchorOriginalPrice,
    suggestedPixPromoPrice,
    breakdown: {
      materialsPct,
      laborPct,
      overheadPct,
      feesAndTaxPct,
      profitPct,
    },
    insights,
    calculatedAt: new Date().toISOString(),
  };
}
