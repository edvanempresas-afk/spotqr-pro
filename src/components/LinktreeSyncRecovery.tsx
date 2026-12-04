'use client';

import React, { useEffect, useState } from 'react';
import type { LinktreeConfig } from '@/lib/types';
import PublicLinktreeView from './PublicLinktreeView';

interface LinktreeSyncRecoveryProps {
  slug: string;
}

/**
 * Fallback resiliente exibido apenas se o banco na nuvem falhar em todas as tentativas SSR.
 * Tenta reconectar automaticamente em vez de mostrar um perfil padrão falso ("DF").
 */
export default function LinktreeSyncRecovery({ slug }: LinktreeSyncRecoveryProps) {
  const [loaded, setLoaded] = useState<{
    config: LinktreeConfig;
    isPro: boolean;
  } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const delays = [0, 600, 1200, 2000, 3000];

    const attemptLoad = async () => {
      for (let i = 0; i < delays.length; i++) {
        if (cancelled) return;
        if (delays[i] > 0) {
          await new Promise((r) => setTimeout(r, delays[i]));
        }
        try {
          const res = await fetch(
            `/api/linktree?slug=${encodeURIComponent(slug)}&t=${Date.now()}`,
            { cache: 'no-store' }
          );
          if (res.ok) {
            const data = await res.json();
            if (data?.success && data.linktree) {
              if (!cancelled) {
                setLoaded({
                  config: data.linktree as LinktreeConfig,
                  isPro: Boolean(data.isPro),
                });
              }
              return;
            }
          }
        } catch {
          // retry next backoff
        }
      }
      if (!cancelled) setFailed(true);
    };

    attemptLoad();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loaded) {
    return <PublicLinktreeView config={loaded.config} isPro={loaded.isPro} />;
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-200 flex flex-col items-center justify-center px-6 text-center">
      <div className="w-16 h-16 rounded-full border-2 border-emerald-400/40 border-t-emerald-400 animate-spin mb-5" />
      <p className="text-sm font-bold text-white">
        {failed
          ? 'Conexão instável ao carregar esta página.'
          : 'Carregando links oficiais...'}
      </p>
      {failed && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-4 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider transition"
        >
          Recarregar Página
        </button>
      )}
    </div>
  );
}
