'use client';

import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import PricingCalculatorPanel from '@/components/PricingCalculatorPanel';
import ProFeatureLockModal from '@/components/ProFeatureLockModal';
import { Calculator } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function CalculadoraPrecificacaoPage() {
  const router = useRouter();
  const [isLockOpen, setIsLockOpen] = useState(false);
  const [lockTitle, setLockTitle] = useState<string | undefined>();
  const [lockDesc, setLockDesc] = useState<string | undefined>();

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0f17] text-white">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="text-center max-w-3xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
            <Calculator className="w-3.5 h-3.5" />
            <span>FERRAMENTA INTELIGENTE SPOTQR • FREE (2x/DIA) &amp; PRO (ILIMITADO)</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            Calculadora de Precificação &amp; Lucro Real
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Calcule exatamente quanto cobrar no seu produto artesanal, impressão 3D, marmita, doce ou vestuário — sem esquecer suas horas trabalhadas e taxas.
          </p>
        </div>

        <PricingCalculatorPanel
          themeMode="dark"
          onRequirePro={(title, desc) => {
            setLockTitle(title);
            setLockDesc(desc);
            setIsLockOpen(true);
          }}
        />
      </main>

      <Footer />

      <ProFeatureLockModal
        isOpen={isLockOpen}
        onClose={() => setIsLockOpen(false)}
        onUpgrade={() => router.push('/dashboard')}
        featureTitle={
          lockTitle || 'Calculadora Ilimitada + Linktree PRO no SpotQR PRO'
        }
        featureDescription={
          lockDesc ||
          'Desbloqueie cálculos ilimitados todos os dias, Criador de Linktree Dinâmico e catálogo sem anúncios!'
        }
      />
    </div>
  );
}
