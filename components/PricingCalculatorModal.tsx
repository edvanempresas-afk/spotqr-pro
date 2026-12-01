'use client';

import React from 'react';
import { Calculator, X } from 'lucide-react';
import type { BusinessSegmentId } from '@/lib/business-segments';
import PricingCalculatorPanel from './PricingCalculatorPanel';

interface PricingCalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeMode?: 'dark' | 'light';
  onRequirePro: (title?: string, description?: string) => void;
  onSegmentSaved?: (segmentId: BusinessSegmentId) => void;
}

export default function PricingCalculatorModal({
  isOpen,
  onClose,
  themeMode = 'dark',
  onRequirePro,
  onSegmentSaved,
}: PricingCalculatorModalProps) {
  if (!isOpen) return null;
  const isLight = themeMode === 'light';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        className={`w-full max-w-5xl max-h-[94vh] rounded-3xl border shadow-2xl flex flex-col overflow-hidden ${
          isLight
            ? 'bg-slate-50 border-slate-200 text-slate-900'
            : 'bg-[#0b0f17] border-slate-700/80 text-white'
        }`}
      >
        <div
          className={`shrink-0 px-5 py-4 border-b flex items-center justify-between gap-3 ${
            isLight
              ? 'bg-white border-slate-200'
              : 'bg-[#090e18] border-slate-800'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center shadow-glow shrink-0">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-tight">
                Calculadora Inteligente de Precificação
              </h2>
              <p
                className={`text-[11px] ${
                  isLight ? 'text-slate-600' : 'text-slate-400'
                }`}
              >
                Metodologia SEBRAE com hora trabalhada opcional, taxas e comparativo PIX vs Marketplace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`p-2 rounded-xl transition ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
            aria-label="Fechar calculadora"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          <PricingCalculatorPanel
            themeMode={themeMode}
            onRequirePro={onRequirePro}
            onSegmentSaved={onSegmentSaved}
          />
        </div>
      </div>
    </div>
  );
}
