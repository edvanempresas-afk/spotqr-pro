'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calculator,
  Check,
  Clock,
  Copy,
  DollarSign,
  History,
  Info,
  Loader2,
  Lock,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  BUSINESS_SEGMENTS,
  BusinessSegmentId,
  getBusinessSegmentPreset,
} from '@/lib/business-segments';
import type {
  MaterialCostItemInput,
  PricingCalculationResult,
} from '@/lib/pricing-calculator';
import type { PricingCalculationHistoryItem } from '@/lib/types';

interface PricingCalculatorPanelProps {
  themeMode?: 'dark' | 'light';
  onRequirePro: (title?: string, description?: string) => void;
  onSegmentSaved?: (segmentId: BusinessSegmentId) => void;
}

export default function PricingCalculatorPanel({
  themeMode = 'dark',
  onRequirePro,
  onSegmentSaved,
}: PricingCalculatorPanelProps) {
  const isLight = themeMode === 'light';

  const [loadingQuota, setLoadingQuota] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [savingSegment, setSavingSegment] = useState(false);
  const [savedSegmentToast, setSavedSegmentToast] = useState(false);

  const [isPro, setIsPro] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [usedToday, setUsedToday] = useState(0);
  const [dailyLimit, setDailyLimit] = useState<number | null>(2);
  const [remainingToday, setRemainingToday] = useState<number | null>(2);
  const [savedSegment, setSavedSegment] = useState<BusinessSegmentId | null>(null);
  const [history, setHistory] = useState<PricingCalculationHistoryItem[]>([]);

  // Form States
  const [segmentId, setSegmentId] = useState<BusinessSegmentId>('artesanato');
  const [productName, setProductName] = useState('');
  const [useItemizedMaterials, setUseItemizedMaterials] = useState(false);
  const [materialsCost, setMaterialsCost] = useState<string>('20');
  const [materialItems, setMaterialItems] = useState<MaterialCostItemInput[]>([
    { id: 'mat-1', name: 'Matéria-prima / Insumos', cost: 18 },
    { id: 'mat-2', name: 'Complementos / Acabamento', cost: 5 },
  ]);
  const [packagingCost, setPackagingCost] = useState<string>('3.5');
  const [shippingExtraCost, setShippingExtraCost] = useState<string>('0');
  const [batchQuantity, setBatchQuantity] = useState<string>('1');

  // Optional Manual Labor Hours
  const [includeManualLabor, setIncludeManualLabor] = useState(true);
  const [laborHours, setLaborHours] = useState<string>('2');
  const [laborMinutes, setLaborMinutes] = useState<string>('0');
  const [hourlyRate, setHourlyRate] = useState<string>('22');
  const [showHourlyHelper, setShowHourlyHelper] = useState(false);
  const [monthlyProLabore, setMonthlyProLabore] = useState<string>('2500');
  const [monthlyWorkingHours, setMonthlyWorkingHours] = useState<string>('160');

  // Machine / Fixed Overhead
  const [machineCost, setMachineCost] = useState<string>('3');
  const [includeFixedOverhead, setIncludeFixedOverhead] = useState(false);
  const [monthlyFixedCosts, setMonthlyFixedCosts] = useState<string>('400');
  const [estimatedMonthlyUnits, setEstimatedMonthlyUnits] = useState<string>('80');

  // Taxes, Fees & Profit
  const [channelFeePercent, setChannelFeePercent] = useState<string>('0');
  const [taxPercent, setTaxPercent] = useState<string>('4');
  const [profitMarginPercent, setProfitMarginPercent] = useState<string>('40');
  const [applyPsychologicalRounding, setApplyPsychologicalRounding] =
    useState(true);

  const [result, setResult] = useState<PricingCalculationResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [limitReachedBanner, setLimitReachedBanner] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);

  const activePreset = getBusinessSegmentPreset(segmentId);

  const applySegmentDefaults = (segId: BusinessSegmentId) => {
    const preset = getBusinessSegmentPreset(segId);
    setSegmentId(segId);
    setIncludeManualLabor(preset.isManualLabor);
    setLaborHours(String(Math.floor(preset.defaultHoursExample)));
    setLaborMinutes(
      String(Math.round((preset.defaultHoursExample % 1) * 60))
    );
    setHourlyRate(String(preset.defaultHourlyRate));
    setPackagingCost(String(preset.defaultPackagingCost));
    setProfitMarginPercent(String(preset.defaultProfitMarginPercent));
    setMaterialItems(
      preset.sampleIngredients.map((s, idx) => ({
        id: `mat-${Date.now()}-${idx}`,
        name: s.name,
        cost: s.defaultCost,
      }))
    );
    const sampleSum = preset.sampleIngredients.reduce(
      (sum, item) => sum + item.defaultCost,
      0
    );
    setMaterialsCost(sampleSum.toFixed(2));
  };

  useEffect(() => {
    let mounted = true;
    setLoadingQuota(true);
    fetch('/api/pricing-calculator', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (!mounted || !data?.success) return;
        setIsPro(Boolean(data.isPro));
        setAuthenticated(Boolean(data.authenticated));
        setUsedToday(Number(data.usedToday || 0));
        setDailyLimit(
          typeof data.limit === 'number' ? data.limit : null
        );
        setRemainingToday(
          typeof data.remainingToday === 'number' ? data.remainingToday : null
        );
        setSavedSegment(data.savedSegment || null);
        if (Array.isArray(data.history)) {
          setHistory(data.history);
        }
        const initialSeg = (data.savedSegment ||
          data.suggestedSegment ||
          'artesanato') as BusinessSegmentId;
        applySegmentDefaults(initialSeg);
        if (!data.isPro && typeof data.limit === 'number' && data.usedToday >= data.limit) {
          setLimitReachedBanner(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingQuota(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const itemizedTotal = materialItems.reduce(
    (sum, item) => sum + (Number(item.cost) || 0),
    0
  );

  const handleSaveSegmentToProfile = async () => {
    if (!authenticated) return;
    setSavingSegment(true);
    try {
      const res = await fetch('/api/pricing-calculator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_segment',
          segmentId,
        }),
      });
      if (res.ok) {
        setSavedSegment(segmentId);
        setSavedSegmentToast(true);
        setTimeout(() => setSavedSegmentToast(false), 2200);
        onSegmentSaved?.(segmentId);
      }
    } catch {
      // ignore
    } finally {
      setSavingSegment(false);
    }
  };

  const handleCalculate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    if (!isPro && limitReachedBanner) {
      onRequirePro(
        'Limite Diário Atingido (2/2 Cálculos Grátis Hoje)',
        'Você já usou suas 2 simulações gratuitas de hoje na Calculadora Inteligente de Precificação. Assine o SpotQR PRO para calcular quantos produtos quiser de forma ILIMITADA, além de liberar o Linktree PRO e remover todos os anúncios!'
      );
      return;
    }

    setCalculating(true);
    try {
      const res = await fetch('/api/pricing-calculator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'calculate',
          segmentId,
          productName,
          materialsCost: useItemizedMaterials
            ? itemizedTotal
            : Number(materialsCost || 0),
          materialItems: useItemizedMaterials ? materialItems : undefined,
          packagingCost: Number(packagingCost || 0),
          shippingOrExtraCost: Number(shippingExtraCost || 0),
          batchQuantity: Number(batchQuantity || 1),
          includeManualLabor,
          laborHours: Number(laborHours || 0),
          laborMinutes: Number(laborMinutes || 0),
          hourlyRate: Number(hourlyRate || 0),
          monthlyProLaboreTarget: Number(monthlyProLabore || 0),
          monthlyWorkingHours: Number(monthlyWorkingHours || 0),
          machineEnergyAndWearCost: activePreset.hasMachineCost
            ? Number(machineCost || 0)
            : 0,
          includeFixedOverhead,
          monthlyFixedCosts: Number(monthlyFixedCosts || 0),
          estimatedMonthlyUnits: Number(estimatedMonthlyUnits || 1),
          channelFeePercent: Number(channelFeePercent || 0),
          taxPercent: Number(taxPercent || 0),
          profitMarginPercent: Number(profitMarginPercent || 0),
          applyPsychologicalRounding,
        }),
      });

      const data = await res.json();
      if (res.status === 403 && data?.limitReached) {
        setLimitReachedBanner(true);
        setUsedToday(Number(data.usedToday ?? 2));
        setRemainingToday(0);
        onRequirePro(
          'Limite Diário Atingido (2/2 Cálculos Grátis Hoje)',
          data.error ||
            'Para fazer a 3ª simulação hoje e usar a Calculadora de Precificação ilimitadamente, ative o Plano PRO!'
        );
        return;
      }

      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || 'Não foi possível calcular o preço.');
        return;
      }

      setResult(data.result);
      setIsPro(Boolean(data.isPro));
      setUsedToday(Number(data.usedToday || 0));
      setDailyLimit(typeof data.limit === 'number' ? data.limit : null);
      setRemainingToday(
        typeof data.remainingToday === 'number' ? data.remainingToday : null
      );
      if (Array.isArray(data.history)) {
        setHistory(data.history);
      }
      if (!data.isPro && typeof data.limit === 'number' && data.usedToday >= data.limit) {
        setLimitReachedBanner(true);
      }
    } catch {
      setErrorMsg('Erro de conexão ao calcular precificação.');
    } finally {
      setCalculating(false);
    }
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const summaryText = [
      `📊 PRECIFICAÇÃO: ${result.productName}`,
      `Ramo: ${result.segmentLabel}`,
      `• Custo Total de Produção (unid.): R$ ${result.unitTotalDirectCost.toFixed(2)}`,
      result.unitLaborCost > 0
        ? `• Mão de Obra (${result.totalLaborHours}h): R$ ${result.unitLaborCost.toFixed(2)}`
        : null,
      `• Preço Sugerido de Venda: R$ ${result.suggestedPrice.toFixed(2)}`,
      `• Lucro Líquido Real: R$ ${result.netProfitPerUnit.toFixed(2)} (${result.realProfitMarginPercent}%)`,
      `• Preço Mínimo Piso (0 prejuízo): R$ ${result.breakEvenPrice.toFixed(2)}`,
      `• Oferta Catálogo SpotQR: De R$ ${result.suggestedAnchorOriginalPrice.toFixed(2)} por R$ ${result.suggestedPrice.toFixed(2)} (PIX à vista: R$ ${result.suggestedPixPromoPrice.toFixed(2)})`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2200);
    } catch {
      // ignore
    }
  };

  const cardBg = isLight
    ? 'bg-white border-slate-200 text-slate-900'
    : 'bg-[#101726] border-slate-800 text-white';
  const subCardBg = isLight
    ? 'bg-slate-50 border-slate-200'
    : 'bg-slate-900/75 border-slate-800';
  const inputClass = `w-full rounded-xl border px-3 py-2 text-xs font-semibold outline-none transition ${
    isLight
      ? 'bg-white border-slate-300 text-slate-900 focus:border-emerald-500'
      : 'bg-slate-950 border-slate-700 text-white focus:border-emerald-500'
  }`;

  return (
    <div className="space-y-5">
      {/* Quota & Plan Banner */}
      <div
        className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
          isPro
            ? isLight
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-emerald-500/10 border-emerald-500/35'
            : limitReachedBanner
            ? isLight
              ? 'bg-amber-50 border-amber-300'
              : 'bg-amber-500/15 border-amber-500/45'
            : isLight
            ? 'bg-sky-50 border-sky-200'
            : 'bg-slate-900/90 border-slate-700/80'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isPro
                ? 'bg-emerald-500/20 text-emerald-400'
                : limitReachedBanner
                ? 'bg-amber-500/20 text-amber-400'
                : 'bg-sky-500/20 text-sky-400'
            }`}
          >
            {isPro ? (
              <ShieldCheck className="w-5 h-5" />
            ) : limitReachedBanner ? (
              <Lock className="w-5 h-5" />
            ) : (
              <Calculator className="w-5 h-5" />
            )}
          </div>
          <div>
            {loadingQuota ? (
              <span className="text-xs font-semibold opacity-75">
                Verificando seu plano e cota diária...
              </span>
            ) : isPro ? (
              <>
                <div className="text-xs font-extrabold text-emerald-400 uppercase">
                  Plano PRO Ativo • Uso Ilimitado Liberado
                </div>
                <p
                  className={`text-[11px] ${
                    isLight ? 'text-slate-600' : 'text-slate-300'
                  }`}
                >
                  Calcule quantos produtos quiser por dia + histórico salvo na nuvem.
                </p>
              </>
            ) : (
              <>
                <div className="text-xs font-extrabold flex items-center gap-2 flex-wrap">
                  <span>
                    Versão Gratuita: {usedToday} de {dailyLimit ?? 2} cálculos usados hoje
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      remainingToday === 0
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                        : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/35'
                    }`}
                  >
                    {remainingToday === 0
                      ? 'Limite diário atingido'
                      : `Restam ${remainingToday} hoje`}
                  </span>
                </div>
                <p
                  className={`text-[11px] ${
                    isLight ? 'text-slate-600' : 'text-slate-400'
                  }`}
                >
                  Usuários Free podem calcular até 2x por dia. No Plano PRO o uso é 100% ilimitado!
                </p>
              </>
            )}
          </div>
        </div>

        {!isPro && (
          <button
            type="button"
            onClick={() =>
              onRequirePro(
                'Calculadora de Precificação Ilimitada é do Plano PRO',
                'No Plano Grátis você tem direito a 2 simulações por dia. Assine o SpotQR PRO para liberar cálculos ilimitados todos os dias, além do Linktree PRO e catálogo sem anúncios!'
              )
            }
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:brightness-110 text-slate-950 font-black text-xs uppercase tracking-wider shadow transition flex items-center gap-1.5 shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Liberar Ilimitado (PRO)</span>
          </button>
        )}
      </div>

      {/* Step 1: Business Segment Selector */}
      <div className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold flex items-center gap-2">
              <Tag className="w-4 h-4 text-emerald-400" />
              <span>1. Qual o Tipo de Produto você Trabalha?</span>
            </h3>
            <p
              className={`text-[11px] mt-0.5 ${
                isLight ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              {savedSegment
                ? 'Carregado automaticamente do seu cadastro. Você pode trocar a qualquer momento:'
                : 'Detectado pelo nome da sua loja ou escolha abaixo para adaptar insumos e margem:'}
            </p>
          </div>

          {authenticated && savedSegment !== segmentId && (
            <button
              type="button"
              onClick={handleSaveSegmentToProfile}
              disabled={savingSegment}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 text-[11px] font-bold transition"
            >
              {savingSegment ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedSegmentToast ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {savedSegmentToast
                  ? 'Ramo Salvo no Cadastro!'
                  : 'Definir como Meu Ramo Padrão'}
              </span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {BUSINESS_SEGMENTS.map((seg) => {
            const active = seg.id === segmentId;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => applySegmentDefaults(seg.id)}
                className={`p-2.5 rounded-xl border text-left transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500/40'
                    : isLight
                    ? 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                }`}
              >
                <div className="text-base leading-none mb-1">{seg.emoji}</div>
                <div className="text-[11px] font-bold leading-tight">
                  {seg.shortLabel}
                </div>
                <div className="text-[10px] opacity-65 mt-0.5 truncate">
                  {seg.isManualLabor ? 'Aceita horas manuais' : 'Revenda / Giro'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Calculator Form & Result */}
      <form
        onSubmit={handleCalculate}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5"
      >
        {/* LEFT COLUMN: Inputs */}
        <div className="lg:col-span-7 space-y-4">
          {/* Costs & Materials */}
          <div className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">
                2. Custos dos Materiais / Insumos
              </h3>
              <button
                type="button"
                onClick={() => setUseItemizedMaterials((prev) => !prev)}
                className="text-[11px] font-bold text-emerald-400 hover:underline"
              >
                {useItemizedMaterials
                  ? 'Digitar Valor Total Único'
                  : 'Detalhar Ficha Técnica (Item por Item)'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                  Nome do Produto (Opcional)
                </label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder={`Ex: Produto de ${activePreset.shortLabel}`}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                  Rendimento (Unid.)
                </label>
                <input
                  type="number"
                  min={1}
                  value={batchQuantity}
                  onChange={(e) => setBatchQuantity(e.target.value)}
                  className={inputClass}
                  title="Se os custos forem para um lote (ex: 10 doces), informe 10 para dividir por unidade"
                />
              </div>
            </div>

            {useItemizedMaterials ? (
              <div className={`p-3 rounded-xl border space-y-2.5 ${subCardBg}`}>
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>Ficha Técnica de Insumos</span>
                  <span className="text-emerald-400">
                    Total: R$ {itemizedTotal.toFixed(2)}
                  </span>
                </div>
                {materialItems.map((it) => (
                  <div key={it.id} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={it.name}
                      onChange={(e) =>
                        setMaterialItems((prev) =>
                          prev.map((m) =>
                            m.id === it.id ? { ...m, name: e.target.value } : m
                          )
                        )
                      }
                      placeholder="Nome do insumo"
                      className={`${inputClass} flex-1`}
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={it.cost}
                      onChange={(e) =>
                        setMaterialItems((prev) =>
                          prev.map((m) =>
                            m.id === it.id
                              ? { ...m, cost: parseFloat(e.target.value) || 0 }
                              : m
                          )
                        )
                      }
                      placeholder="R$"
                      className={`${inputClass} w-24`}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMaterialItems((prev) =>
                          prev.filter((m) => m.id !== it.id)
                        )
                      }
                      className="p-2 rounded-xl bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setMaterialItems((prev) => [
                      ...prev,
                      { id: `mat-${Date.now()}`, name: 'Novo insumo', cost: 0 },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Adicionar Insumo</span>
                </button>
              </div>
            ) : (
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                  Custo Direto dos Materiais / Produto Base (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={materialsCost}
                  onChange={(e) => setMaterialsCost(e.target.value)}
                  placeholder={activePreset.materialsPlaceholder}
                  className={inputClass}
                />
                <p className="text-[10px] opacity-65 mt-1">
                  {activePreset.materialsPlaceholder}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                  Embalagem / Etiqueta / Sacola (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={packagingCost}
                  onChange={(e) => setPackagingCost(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                  Frete de Compra / Outros Custos (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={shippingExtraCost}
                  onChange={(e) => setShippingExtraCost(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Optional Manual Labor Hours Section (Featured for manual products, optional toggle for all) */}
          <div className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <h3 className="text-sm font-extrabold">
                    3. Horas Trabalhadas na Elaboração{' '}
                    <span className="text-[10px] font-bold text-amber-400 uppercase">
                      (Opcional)
                    </span>
                  </h3>
                  <p className="text-[11px] opacity-70">{activePreset.laborHint}</p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold">
                <input
                  type="checkbox"
                  checked={includeManualLabor}
                  onChange={(e) => setIncludeManualLabor(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
                <span>{includeManualLabor ? 'Incluído' : 'Não incluir'}</span>
              </label>
            </div>

            {includeManualLabor && (
              <div className={`p-3.5 rounded-xl border space-y-3 ${subCardBg}`}>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                      Horas Gastas
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="500"
                      value={laborHours}
                      onChange={(e) => setLaborHours(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                      Minutos
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      value={laborMinutes}
                      onChange={(e) => setLaborMinutes(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                      Sua Hora (R$/h)
                    </label>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setShowHourlyHelper((p) => !p)}
                    className="text-amber-400 font-bold hover:underline"
                  >
                    {showHourlyHelper
                      ? 'Fechar ajudante de salário/hora'
                      : 'Não sei meu R$/hora → Calcular pelo salário mensal desejado'}
                  </button>
                  <span className="font-bold text-emerald-400">
                    Custo mão de obra: R${' '}
                    {(
                      ((Number(laborHours || 0) +
                        Number(laborMinutes || 0) / 60) *
                        Number(hourlyRate || 0)) /
                      Math.max(1, Number(batchQuantity || 1))
                    ).toFixed(2)}
                  </span>
                </div>

                {showHourlyHelper && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-700/50 items-end">
                    <div>
                      <label className="text-[10px] font-bold opacity-75 block mb-1">
                        Salário Mensal Desejado (R$)
                      </label>
                      <input
                        type="number"
                        value={monthlyProLabore}
                        onChange={(e) => setMonthlyProLabore(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold opacity-75 block mb-1">
                        Horas Trabalhadas / Mês
                      </label>
                      <input
                        type="number"
                        value={monthlyWorkingHours}
                        onChange={(e) => setMonthlyWorkingHours(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const sal = Number(monthlyProLabore || 0);
                        const hrs = Math.max(1, Number(monthlyWorkingHours || 160));
                        setHourlyRate((sal / hrs).toFixed(2));
                      }}
                      className="py-2 px-3 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-[11px]"
                    >
                      Aplicar R$ {(Number(monthlyProLabore || 0) / Math.max(1, Number(monthlyWorkingHours || 160))).toFixed(2)}/h
                    </button>
                  </div>
                )}

                {activePreset.hasMachineCost && (
                  <div className="pt-2 border-t border-slate-700/50">
                    <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                      Energia da Impressora 3D + Desgaste de Bico/Peças (R$)
                    </label>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={machineCost}
                      onChange={(e) => setMachineCost(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Taxes, Channel Fees & Profit Margin */}
          <div className={`p-4 sm:p-5 rounded-2xl border space-y-3.5 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold">
                4. Canal de Venda, Impostos &amp; Margem de Lucro
              </h3>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeFixedOverhead}
                  onChange={(e) => setIncludeFixedOverhead(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span>Ratear Custos Fixos (Aluguel/Luz/MEI)</span>
              </label>
            </div>

            {includeFixedOverhead && (
              <div className={`grid grid-cols-2 gap-3 p-3 rounded-xl border ${subCardBg}`}>
                <div>
                  <label className="text-[10px] font-bold opacity-75 block mb-1">
                    Despesas Fixas Mensais (R$)
                  </label>
                  <input
                    type="number"
                    value={monthlyFixedCosts}
                    onChange={(e) => setMonthlyFixedCosts(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold opacity-75 block mb-1">
                    Unidades Vendidas / Mês
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={estimatedMonthlyUnits}
                    onChange={(e) => setEstimatedMonthlyUnits(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            {/* Quick Channel Presets */}
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '⚡ PIX / Catálogo SpotQR (0%)', fee: '0' },
                { label: '💳 Maquininha (4%)', fee: '4' },
                { label: '🛵 iFood / Marketplace (18%)', fee: '18' },
              ].map((ch) => (
                <button
                  key={ch.label}
                  type="button"
                  onClick={() => setChannelFeePercent(ch.fee)}
                  className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold transition ${
                    channelFeePercent === ch.fee
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                      : isLight
                      ? 'border-slate-200 bg-slate-50 text-slate-700'
                      : 'border-slate-800 bg-slate-900 text-slate-300'
                  }`}
                >
                  {ch.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                  Taxa Canal / Cartão (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="50"
                  value={channelFeePercent}
                  onChange={(e) => setChannelFeePercent(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                  Impostos (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="40"
                  value={taxPercent}
                  onChange={(e) => setTaxPercent(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase opacity-75 block mb-1">
                  Margem de Lucro (%)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="80"
                  value={profitMarginPercent}
                  onChange={(e) => setProfitMarginPercent(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <input
                type="range"
                min={5}
                max={70}
                value={Number(profitMarginPercent || 30)}
                onChange={(e) => setProfitMarginPercent(e.target.value)}
                className="w-full accent-emerald-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] opacity-70 mt-0.5">
                <span>5% (Agressivo)</span>
                <span className="text-emerald-400 font-bold">
                  Faixa ideal {activePreset.shortLabel}:{' '}
                  {activePreset.defaultRecommendedMarginMin}%–
                  {activePreset.defaultRecommendedMarginMax}%
                </span>
                <span>70% (Exclusivo)</span>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={applyPsychologicalRounding}
                onChange={(e) => setApplyPsychologicalRounding(e.target.checked)}
                className="accent-emerald-500"
              />
              <span>Aplicar preço psicológico comercial (terminado em ,90)</span>
            </label>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={calculating || loadingQuota}
              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-glow transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {calculating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Calculando Precificação...</span>
                </>
              ) : !isPro && limitReachedBanner ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Limite 2/2 Atingido • Desbloquear Uso Ilimitado no PRO</span>
                </>
              ) : (
                <>
                  <Calculator className="w-4 h-4" />
                  <span>
                    Calcular Preço Ideal{' '}
                    {!isPro && remainingToday !== null
                      ? `(Restam ${remainingToday} hoje)`
                      : '(PRO Ilimitado)'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Results & Insights */}
        <div className="lg:col-span-5 space-y-4">
          <div className={`p-5 rounded-2xl border space-y-4 ${cardBg}`}>
            {!result ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                  <DollarSign className="w-7 h-7" />
                </div>
                <h4 className="text-base font-extrabold">
                  Pronto para Calcular o Preço Certo
                </h4>
                <p className="text-xs opacity-70 max-w-xs mx-auto leading-relaxed">
                  Preencha seus custos e clique em{' '}
                  <strong>&quot;Calcular Preço Ideal&quot;</strong> para descobrir a margem líquida exata pelo método SEBRAE (Markup Divisor).
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      Resultado Oficial • {result.segmentLabel}
                    </span>
                    <h4 className="text-lg font-black mt-0.5">
                      {result.productName}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 shrink-0"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copiar</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Main Price Highlight */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 border border-emerald-500/40 text-center space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                    Preço Ideal de Venda Sugerido
                  </span>
                  <div className="text-4xl font-black text-white font-mono">
                    R$ {result.suggestedPrice.toFixed(2).replace('.', ',')}
                  </div>
                  <div className="text-[11px] text-emerald-200 font-semibold">
                    Lucro Líquido Real:{' '}
                    <strong>R$ {result.netProfitPerUnit.toFixed(2)}</strong> (
                    {result.realProfitMarginPercent}%) • Markup{' '}
                    <strong>{result.markupMultiplier}x</strong>
                  </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className={`p-3 rounded-xl border ${subCardBg}`}>
                    <span className="text-[10px] opacity-70 block">
                      Custo Produção (Unid.)
                    </span>
                    <strong className="text-sm font-black">
                      R$ {result.unitTotalDirectCost.toFixed(2)}
                    </strong>
                  </div>
                  <div className={`p-3 rounded-xl border ${subCardBg}`}>
                    <span className="text-[10px] opacity-70 block">
                      Preço Piso (Zero Prejuízo)
                    </span>
                    <strong className="text-sm font-black text-amber-400">
                      R$ {result.breakEvenPrice.toFixed(2)}
                    </strong>
                  </div>
                  {result.unitLaborCost > 0 && (
                    <div className={`p-3 rounded-xl border ${subCardBg}`}>
                      <span className="text-[10px] opacity-70 block">
                        Seu Tempo ({result.totalLaborHours}h)
                      </span>
                      <strong className="text-sm font-black text-sky-400">
                        R$ {result.unitLaborCost.toFixed(2)}
                      </strong>
                    </div>
                  )}
                  <div className={`p-3 rounded-xl border ${subCardBg}`}>
                    <span className="text-[10px] opacity-70 block">
                      Taxas + Impostos
                    </span>
                    <strong className="text-sm font-black text-rose-400">
                      R$ {(result.channelFeeValue + result.taxValue).toFixed(2)}
                    </strong>
                  </div>
                </div>

                {/* Stacked Composition Bar */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold">
                    Para onde vai cada real do preço de venda:
                  </div>
                  <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-800">
                    <div
                      style={{ width: `${result.breakdown.materialsPct}%` }}
                      className="bg-sky-500"
                      title={`Insumos: ${result.breakdown.materialsPct}%`}
                    />
                    <div
                      style={{ width: `${result.breakdown.laborPct}%` }}
                      className="bg-amber-400"
                      title={`Seu Tempo: ${result.breakdown.laborPct}%`}
                    />
                    <div
                      style={{ width: `${result.breakdown.overheadPct}%` }}
                      className="bg-purple-400"
                      title={`Fixos/Máquina: ${result.breakdown.overheadPct}%`}
                    />
                    <div
                      style={{ width: `${result.breakdown.feesAndTaxPct}%` }}
                      className="bg-rose-500"
                      title={`Taxas/Impostos: ${result.breakdown.feesAndTaxPct}%`}
                    />
                    <div
                      style={{ width: `${result.breakdown.profitPct}%` }}
                      className="bg-emerald-500"
                      title={`Lucro Líquido: ${result.breakdown.profitPct}%`}
                    />
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] font-semibold opacity-80">
                    <span className="text-sky-400">● Insumos {result.breakdown.materialsPct}%</span>
                    {result.breakdown.laborPct > 0 && (
                      <span className="text-amber-400">● Hora {result.breakdown.laborPct}%</span>
                    )}
                    <span className="text-rose-400">● Taxas {result.breakdown.feesAndTaxPct}%</span>
                    <span className="text-emerald-400">● Lucro {result.breakdown.profitPct}%</span>
                  </div>
                </div>

                {/* Catalog Promo Tip */}
                <div className={`p-3 rounded-xl border text-[11px] space-y-1 ${subCardBg}`}>
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Sugestão Pronta para Anunciar no Catálogo PRO:</span>
                  </div>
                  <p>
                    Preço De: <strong>R$ {result.suggestedAnchorOriginalPrice.toFixed(2)}</strong> • Por:{' '}
                    <strong>R$ {result.suggestedPrice.toFixed(2)}</strong> • À vista PIX (-5%):{' '}
                    <strong className="text-emerald-400">
                      R$ {result.suggestedPixPromoPrice.toFixed(2)}
                    </strong>
                  </p>
                </div>

                {/* Insights */}
                {result.insights.length > 0 && (
                  <div className="space-y-1.5">
                    {result.insights.map((ins, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] leading-relaxed flex items-start gap-2"
                      >
                        <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{ins}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Calculation History (PRO Unlimited perk / teaser for Free) */}
          {history.length > 0 && (
            <div className={`p-4 rounded-2xl border space-y-2.5 ${cardBg}`}>
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Cálculos Recentes</span>
                </h4>
                {!isPro && (
                  <span className="text-[10px] font-bold text-amber-400">
                    Histórico completo no PRO
                  </span>
                )}
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${subCardBg}`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{h.productName}</div>
                      <div className="text-[10px] opacity-70">
                        Custo R$ {h.unitTotalDirectCost.toFixed(2)} • Lucro{' '}
                        {h.realProfitMarginPercent}%
                      </div>
                    </div>
                    <strong className="text-emerald-400 font-mono shrink-0">
                      R$ {h.suggestedPrice.toFixed(2)}
                    </strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
