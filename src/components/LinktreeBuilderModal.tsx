'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  LayoutTemplate,
  Link2,
  Loader2,
  Lock,
  Palette,
  Plus,
  Save,
  Share2,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  DynamicQRRecord,
  LinktreeConfig,
  LinktreeCustomLink,
  LinktreeSocialLink,
  LinktreeSocialNetwork,
  QRConfig,
} from '@/lib/types';
import {
  LINKTREE_ANIMATIONS,
  LINKTREE_AVATAR_SHAPES,
  LINKTREE_BG_STYLES,
  LINKTREE_SHAPES,
  LINKTREE_SOCIAL_DOCK_STYLES,
  LINKTREE_THEMES,
  SOCIAL_NETWORKS_CATALOG,
  buildCatalogPrimaryHref,
  detectSocialNetworkFromUrl,
} from '@/lib/linktree';
import {
  compressImageFileToDataUrl,
  normalizeAvatarDataUrlForShare,
} from '@/lib/image-upload';
import { normalizeFriendlySlug } from '@/lib/slugs';
import { getDefaultFrameTexts, renderStyledQR } from '@/lib/qr-canvas';
import { SocialBrandIcon } from './SocialBrandIcon';
import PublicLinktreeView from './PublicLinktreeView';

interface LinktreeBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  slug: string;
  availableStores?: DynamicQRRecord[];
  onSwitchSlug?: (newSlug: string) => void;
  onSaved?: () => void;
  onRequirePro?: (slug: string) => void;
}

type BuilderTab = 'links' | 'appearance' | 'social';

const QUICK_LINK_ICONS = ['🔗', '💬', '🛍️', '🔥', '📍', '⭐', '🎥', '🎁', '📅', '💳'];

export default function LinktreeBuilderModal({
  isOpen,
  onClose,
  slug,
  availableStores = [],
  onSwitchSlug,
  onSaved,
  onRequirePro,
}: LinktreeBuilderModalProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [config, setConfig] = useState<LinktreeConfig | null>(null);
  const [isPro, setIsPro] = useState(true);
  const [activeTab, setActiveTab] = useState<BuilderTab>('links');
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [bioSlugDraft, setBioSlugDraft] = useState('');
  const [slugSuggestions, setSlugSuggestions] = useState<string[]>([]);
  const [applyingSlug, setApplyingSlug] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [localBackupConfig, setLocalBackupConfig] = useState<LinktreeConfig | null>(null);
  const [slugFeedback, setSlugFeedback] = useState<{
    type: 'success' | 'error' | 'available' | 'same';
    text: string;
  } | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const slugCardRef = useRef<HTMLDivElement | null>(null);

  const saveLocalDraftSnapshot = (lt: LinktreeConfig) => {
    if (typeof window === 'undefined') return;
    const isRich =
      Boolean(lt.avatarUrl) ||
      (lt.themePreset !== 'midnight_neon' && lt.themePreset !== 'emerald_pro') ||
      (lt.customLinks?.length || 0) > 3;
    if (!isRich) return;
    try {
      const key = `spotqr_linktree_backup_${lt.storeSlug || slug}`;
      localStorage.setItem(key, JSON.stringify(lt));
    } catch {
      // Ignore storage quota errors
    }
  };

  const loadSlugMetadata = async (backing: string, titleStr?: string) => {
    try {
      const url = `/api/linktree/friendly-slug?slug=${encodeURIComponent(
        backing
      )}&title=${encodeURIComponent(titleStr || '')}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.suggestions)) {
          setSlugSuggestions(data.suggestions);
        }
      }
    } catch {
      // Ignore slug suggestion load errors
    }
  };

  useEffect(() => {
    if (!isOpen || !slug) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    setSlugFeedback(null);
    setLocalBackupConfig(null);

    const fetchWithRetry = async () => {
      const retryWaits = [0, 700, 1200];
      for (let attempt = 0; attempt < retryWaits.length; attempt++) {
        if (!active) return;
        if (retryWaits[attempt] > 0) {
          await new Promise((r) => setTimeout(r, retryWaits[attempt]));
        }
        try {
          const res = await fetch(
            `/api/linktree?slug=${encodeURIComponent(slug)}&t=${Date.now()}`,
            { cache: 'no-store' }
          );
          const data = await res.json().catch(() => null);
          if (!active) return;

          if (res.ok && data?.success && data.linktree) {
            const lt = data.linktree as LinktreeConfig;
            setConfig(lt);
            setBioSlugDraft(lt.slug || lt.storeSlug || slug);
            setIsPro(Boolean(data.isPro));
            saveLocalDraftSnapshot(lt);
            loadSlugMetadata(lt.storeSlug || slug, lt.displayName);

            // Offer 1-click restore if cloud holds uncustomized defaults while local browser kept an edited snapshot
            if (typeof window !== 'undefined' && !lt.avatarUrl) {
              try {
                const rawBak = localStorage.getItem(
                  `spotqr_linktree_backup_${lt.storeSlug || slug}`
                );
                if (rawBak) {
                  const parsedBak = JSON.parse(rawBak) as LinktreeConfig;
                  const cloudLooksDefault =
                    !lt.avatarUrl &&
                    lt.themePreset === 'midnight_neon' &&
                    (lt.customLinks?.length || 0) <= 3;
                  const bakLooksRich =
                    Boolean(parsedBak?.avatarUrl) ||
                    parsedBak?.themePreset !== 'midnight_neon' ||
                    (parsedBak?.customLinks?.length || 0) > 3;
                  if (cloudLooksDefault && bakLooksRich) {
                    setLocalBackupConfig(parsedBak);
                  }
                }
              } catch {
                // ignore malformed local backup
              }
            }

            if (lt.avatarUrl?.startsWith('data:image/webp')) {
              normalizeAvatarDataUrlForShare(lt.avatarUrl).then((upgraded) => {
                if (active && upgraded !== lt.avatarUrl) {
                  setConfig((prev) =>
                    prev ? { ...prev, avatarUrl: upgraded } : prev
                  );
                }
              });
            }
            setLoading(false);
            return;
          }

          if (res.status !== 503 || attempt === retryWaits.length - 1) {
            setErrorMsg(
              data?.error ||
                'Não foi possível sincronizar o Linktree da nuvem agora.'
            );
            setLoading(false);
            return;
          }
        } catch {
          if (attempt === retryWaits.length - 1 && active) {
            setErrorMsg('Erro de conexão ao carregar Linktree.');
            setLoading(false);
          }
        }
      }
    };

    fetchWithRetry();

    return () => {
      active = false;
    };
  }, [isOpen, slug, reloadNonce]);

  useEffect(() => {
    if (!isOpen || !config) return;
    const currentBio = (config.slug || config.storeSlug || '').toLowerCase();
    const normalized = normalizeFriendlySlug(bioSlugDraft);
    if (!normalized) {
      setSlugFeedback(null);
      return;
    }
    if (normalized === currentBio) {
      setSlugFeedback({
        type: 'same',
        text: 'Endereço atual publicado',
      });
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/linktree/friendly-slug?slug=${encodeURIComponent(
            config.storeSlug || slug
          )}&candidate=${encodeURIComponent(normalized)}`,
          { cache: 'no-store' }
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        if (data.check?.available) {
          setSlugFeedback({
            type: 'available',
            text: `Disponível: /bio/${data.check.normalized}`,
          });
        } else {
          setSlugFeedback({
            type: 'error',
            text: data.check?.reason || 'Link indisponível.',
          });
        }
      } catch {
        // Ignore live check failure
      }
    }, 320);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [bioSlugDraft, config, isOpen, slug]);

  if (!isOpen) return null;

  const publicOrigin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://www.spotqr.com.br';
  const effectiveSlug = config?.storeSlug || slug;
  const activeBioSlug = config?.slug || effectiveSlug;
  const bioPublicPath = `/bio/${activeBioSlug}`;
  const bioPublicFullUrl = `${publicOrigin}${bioPublicPath}`;
  const primaryCatalogUrl = config
    ? buildCatalogPrimaryHref(config.storeSlug, config.storeMode)
    : `/catalogo/${slug}`;

  const handleApplyBioSlug = async (explicitCandidate?: string) => {
    if (!config) return;
    if (!isPro) {
      onRequirePro?.(effectiveSlug);
      return;
    }
    const targetSlug = normalizeFriendlySlug(
      explicitCandidate ?? bioSlugDraft
    );
    if (!targetSlug) {
      setSlugFeedback({
        type: 'error',
        text: 'Digite um nome amigável com pelo menos 3 letras.',
      });
      return;
    }
    if (explicitCandidate) {
      setBioSlugDraft(targetSlug);
    }

    setApplyingSlug(true);
    setErrorMsg(null);
    try {
      const upgradedAvatar = config.avatarUrl?.startsWith('data:image/webp')
        ? await normalizeAvatarDataUrlForShare(config.avatarUrl)
        : config.avatarUrl;
      const res = await fetch('/api/linktree', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          slug: effectiveSlug,
          config: {
            ...config,
            avatarUrl: upgradedAvatar,
            slug: targetSlug,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setSlugFeedback({
          type: 'error',
          text: data.error || 'Não foi possível aplicar o novo endereço.',
        });
        return;
      }
      if (data.linktree) {
        setConfig(data.linktree);
        setBioSlugDraft(data.linktree.slug || targetSlug);
        saveLocalDraftSnapshot(data.linktree);
      }
      setSlugFeedback({
        type: 'success',
        text: `Link atualizado para /bio/${data.linktree?.slug || targetSlug}!`,
      });
      loadSlugMetadata(effectiveSlug, config.displayName);
      onSaved?.();
    } catch {
      setSlugFeedback({
        type: 'error',
        text: 'Erro de conexão ao atualizar link.',
      });
    } finally {
      setApplyingSlug(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;
    if (!isPro) {
      onRequirePro?.(effectiveSlug);
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const upgradedAvatar = config.avatarUrl?.startsWith('data:image/webp')
        ? await normalizeAvatarDataUrlForShare(config.avatarUrl)
        : config.avatarUrl;
      const desiredBioSlug = normalizeFriendlySlug(bioSlugDraft);
      const payloadConfig: LinktreeConfig = {
        ...config,
        avatarUrl: upgradedAvatar,
        slug:
          desiredBioSlug && desiredBioSlug.length >= 3
            ? desiredBioSlug
            : activeBioSlug,
      };

      const res = await fetch('/api/linktree', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          slug: effectiveSlug,
          config: payloadConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Erro ao salvar Linktree.');
        return;
      }
      setConfig(data.linktree);
      setBioSlugDraft(data.linktree.slug || effectiveSlug);
      saveLocalDraftSnapshot(data.linktree);
      setLocalBackupConfig(null);
      loadSlugMetadata(effectiveSlug, data.linktree.displayName);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2600);
      onSaved?.();
    } catch {
      setErrorMsg('Erro de rede ao salvar alterações.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(bioPublicFullUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleDownloadBioQR = async () => {
    if (!qrCanvasRef.current || !config) return;
    const defaults = getDefaultFrameTexts('instagram');
    const qrCfg: QRConfig = {
      type: 'url',
      url: bioPublicFullUrl,
      whatsappPhone: '',
      whatsappMessage: '',
      pixKey: '',
      pixKeyType: 'email',
      pixName: config.displayName,
      pixCity: 'BRASIL',
      wifiSSID: '',
      wifiPassword: '',
      wifiEncryption: 'WPA',
      googleReviewUrl: '',
      fgColor: '#0f172a',
      fgGradientColor: config.accentColor || '#10b981',
      useGradient: true,
      bgColor: '#ffffff',
      cornerColor: config.accentColor || '#10b981',
      dotStyle: 'rounded',
      logoUrl: isPro ? config.avatarUrl || '' : '',
      logoSize: 22,
      frameStyle: 'badge',
      frameTopText: config.displayName.slice(0, 24) || defaults.topText,
      frameText: 'ACESSE NOSSOS LINKS',
      frameColor: config.accentColor || '#10b981',
      frameTextColor: '#ffffff',
      isDynamic: true,
      dynamicSlug: effectiveSlug,
      title: config.displayName,
    };

    await renderStyledQR({
      config: qrCfg,
      targetContent: bioPublicFullUrl,
      canvas: qrCanvasRef.current,
      width: 1080,
      height: 1080,
    });
    const link = document.createElement('a');
    link.href = qrCanvasRef.current.toDataURL('image/png');
    link.download = `spotqr-linktree-${effectiveSlug}.png`;
    link.click();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !config) return;
    setUploadingAvatar(true);
    try {
      const compressed = await compressImageFileToDataUrl(file, 'avatar');
      setConfig({ ...config, avatarUrl: compressed });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Erro ao carregar imagem.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const addCustomLink = (preset?: Partial<LinktreeCustomLink>) => {
    if (!config) return;
    const newLink: LinktreeCustomLink = {
      id: `lnk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title: preset?.title || 'Novo Link Personalizado',
      subtitle: preset?.subtitle || '',
      url: preset?.url || 'https://',
      icon: preset?.icon || '🔗',
      badge: preset?.badge || '',
      highlight: Boolean(preset?.highlight),
      isActive: true,
      clicks: 0,
    };
    setConfig({
      ...config,
      customLinks: [...config.customLinks, newLink],
    });
  };

  const updateCustomLink = (id: string, patch: Partial<LinktreeCustomLink>) => {
    if (!config) return;
    setConfig({
      ...config,
      customLinks: config.customLinks.map((l) =>
        l.id === id ? { ...l, ...patch } : l
      ),
    });
  };

  const moveCustomLink = (idx: number, dir: -1 | 1) => {
    if (!config) return;
    const target = idx + dir;
    if (target < 0 || target >= config.customLinks.length) return;
    const copy = [...config.customLinks];
    const [removed] = copy.splice(idx, 1);
    copy.splice(target, 0, removed);
    setConfig({ ...config, customLinks: copy });
  };

  const removeCustomLink = (id: string) => {
    if (!config) return;
    setConfig({
      ...config,
      customLinks: config.customLinks.filter((l) => l.id !== id),
    });
  };

  const addSocialLink = (network: LinktreeSocialNetwork) => {
    if (!config) return;
    const meta = SOCIAL_NETWORKS_CATALOG.find((s) => s.id === network);
    const nextSocial: LinktreeSocialLink = {
      id: `soc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      network,
      url: '',
      label: meta?.label || network,
    };
    setConfig({
      ...config,
      socialLinks: [...config.socialLinks, nextSocial],
    });
  };

  const updateSocialLink = (id: string, patch: Partial<LinktreeSocialLink>) => {
    if (!config) return;
    setConfig({
      ...config,
      socialLinks: config.socialLinks.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const removeSocialLink = (id: string) => {
    if (!config) return;
    setConfig({
      ...config,
      socialLinks: config.socialLinks.filter((s) => s.id !== id),
    });
  };

  const totalExtraClicks = (config?.customLinks || []).reduce(
    (sum, l) => sum + (l.clicks || 0),
    0
  );
  const isPortfolioMode = Boolean(
    config?.linktreeMode === 'portfolio' || config?.lockFirstCatalogLink === false
  );
  const iconPalette = isPortfolioMode
    ? ['🌐', '💻', '🚀', '🤖', '🛒', '📱', '🎨', '💼', '⚡', '💬']
    : QUICK_LINK_ICONS;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4 animate-fade-in">
      <canvas ref={qrCanvasRef} className="hidden" />

      <div className="w-full max-w-6xl h-[94vh] bg-[#0d1422] border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Top Studio Bar */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 bg-[#090e18] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center shadow-glow shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black tracking-tight">
                  {isPortfolioMode
                    ? 'Meu Linktree de Portfólio & Sites'
                    : 'Criador de Linktree Dinâmico PRO'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
                  {isPortfolioMode
                    ? 'Links 100% Livres • Portfólio Dev'
                    : 'Bio Oficial da Loja'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5 flex-wrap">
                <span className="font-mono text-emerald-400 truncate max-w-[230px] sm:max-w-xs">
                  {bioPublicPath}
                </span>
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] transition"
                >
                  {copiedUrl ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedUrl ? 'Copiado!' : 'Copiar Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('links');
                    setMobileView('editor');
                    setTimeout(() => {
                      slugCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 60);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 font-bold text-[10px] transition"
                >
                  <Link2 className="w-3 h-3" />
                  <span>Personalizar URL</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {availableStores.length > 1 && onSwitchSlug && (
              <select
                value={slug}
                onChange={(e) => onSwitchSlug(e.target.value)}
                className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-200 max-w-[170px]"
                title="Alternar loja"
              >
                {availableStores.map((st) => (
                  <option key={st.slug} value={st.slug}>
                    {st.title || st.slug}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handleDownloadBioQR}
              disabled={!config}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/35 text-sky-300 text-xs font-bold transition"
              title="Baixar QR Code apontando para o seu Linktree"
            >
              <Download className="w-3.5 h-3.5" />
              <span>QR do Linktree</span>
            </button>

            <a
              href={bioPublicPath}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition"
            >
              <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Abrir Ao Vivo</span>
            </a>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !config}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-black text-xs uppercase tracking-wider shadow-glow transition disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : savedToast ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>
                {saving ? 'Salvando...' : savedToast ? 'Publicado!' : 'Salvar & Publicar'}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Metrics & Mobile Preview Switcher Strip */}
        {config && (
          <div className="shrink-0 px-4 sm:px-6 py-2 bg-[#101827] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-3 text-slate-300 font-semibold">
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                <strong>{config.viewsCount || 0}</strong> acessos na Bio
              </span>
              {!isPortfolioMode && (
                <>
                  <span className="text-slate-600">•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    <strong>{config.primaryCatalogClicks || 0}</strong> cliques no Catálogo #1
                  </span>
                </>
              )}
              <span className="text-slate-600">•</span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Link2 className="w-3.5 h-3.5 text-amber-400" />
                <strong>{totalExtraClicks}</strong>{' '}
                {isPortfolioMode ? 'cliques nos links do portfólio' : 'cliques nos links extras'}
              </span>
            </div>

            <div className="flex lg:hidden items-center gap-1 bg-slate-900 border border-slate-800 rounded-xl p-0.5">
              <button
                type="button"
                onClick={() => setMobileView('editor')}
                className={`px-3 py-1 rounded-lg font-bold text-[11px] transition ${
                  mobileView === 'editor'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                Editar
              </button>
              <button
                type="button"
                onClick={() => setMobileView('preview')}
                className={`px-3 py-1 rounded-lg font-bold text-[11px] flex items-center gap-1 transition ${
                  mobileView === 'preview'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>Preview</span>
              </button>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="px-3 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 text-white font-bold text-[11px] transition"
            >
              Tentar Reconectar
            </button>
          </div>
        )}

        {localBackupConfig && config && (
          <div className="mx-4 mt-3 px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
            <span>
              Encontramos uma versão personalizada anterior salva neste navegador (com seu tema/foto/links).
            </span>
            <button
              type="button"
              onClick={() => {
                setConfig({
                  ...localBackupConfig,
                  storeSlug: config.storeSlug,
                  slug: bioSlugDraft || localBackupConfig.slug || config.slug,
                });
                setLocalBackupConfig(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] transition"
            >
              Restaurar Edições Locais
            </button>
          </div>
        )}

        {/* Main Workspace Split Screen */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-slate-400 text-xs gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
            <span>Montando seu Studio de Linktree...</span>
          </div>
        ) : !config ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300 text-xs gap-3 px-6 text-center">
            <p className="max-w-md text-slate-400">
              Por segurança, bloqueamos a abertura do editor no modo padrão enquanto a conexão com a nuvem é reestabelecida, para não sobrescrever suas edições.
            </p>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs uppercase tracking-wider transition"
            >
              Reconectar e Carregar Dados
            </button>
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* LEFT PANEL: Editor Controls */}
            <div
              className={`lg:col-span-7 flex flex-col min-h-0 border-r border-slate-800/80 ${
                mobileView === 'preview' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              {/* Tabs */}
              <div className="shrink-0 grid grid-cols-3 gap-1.5 p-3 bg-[#0b111d] border-b border-slate-800/80">
                <button
                  type="button"
                  onClick={() => setActiveTab('links')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'links'
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{isPortfolioMode ? 'Portfólio & Links' : 'Links & Catálogo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('appearance')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'appearance'
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Formas &amp; Animações</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('social')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'social'
                      ? 'bg-emerald-500 text-slate-950 shadow'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Redes Sociais</span>
                </button>
              </div>

              {/* Scrollable Editor Content */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
                {activeTab === 'links' && (
                  <>
                    {/* FRIENDLY BIO URL SLUG EDITOR */}
                    <div
                      ref={slugCardRef}
                      className="p-4 rounded-2xl bg-slate-900/90 border border-cyan-500/35 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Link Amigável do Seu Linktree</span>
                        </label>
                        {slugFeedback && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              slugFeedback.type === 'error'
                                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                : slugFeedback.type === 'available' ||
                                  slugFeedback.type === 'success'
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                            }`}
                          >
                            {slugFeedback.text}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <div className="flex-1 flex items-center bg-slate-950 border border-slate-700 focus-within:border-cyan-400 rounded-xl px-3 py-2 overflow-hidden">
                          <span className="text-[11px] font-mono text-slate-500 shrink-0 select-none">
                            spotqr.com.br/bio/
                          </span>
                          <input
                            type="text"
                            value={bioSlugDraft}
                            onChange={(e) =>
                              setBioSlugDraft(
                                e.target.value
                                  .toLowerCase()
                                  .replace(/\s+/g, '-')
                                  .replace(/[^a-z0-9-]/g, '')
                              )
                            }
                            placeholder={isPortfolioMode ? 'edvan-dev' : 'minha-loja'}
                            className="flex-1 min-w-0 bg-transparent text-xs font-mono font-bold text-emerald-300 outline-none ml-0.5"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleApplyBioSlug()}
                          disabled={
                            applyingSlug ||
                            !normalizeFriendlySlug(bioSlugDraft) ||
                            normalizeFriendlySlug(bioSlugDraft) === activeBioSlug ||
                            slugFeedback?.type === 'error'
                          }
                          className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition disabled:opacity-45 shrink-0 flex items-center justify-center gap-1.5"
                        >
                          {applyingSlug ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>Aplicar Link</span>
                        </button>
                      </div>

                      {slugSuggestions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <span className="text-[10px] text-slate-400 font-semibold">
                            Sugestões:
                          </span>
                          {slugSuggestions.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => setBioSlugDraft(sug)}
                              className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-400/50 text-[11px] font-mono text-cyan-300 transition"
                            >
                              /bio/{sug}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* FIXED LINK #1 FOR STORES, OR UNLOCKED PORTFOLIO MODE FOR DEVELOPER */}
                    {isPortfolioMode ? (
                      <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-950/60 to-slate-900 border border-sky-500/40 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-sky-400 text-slate-950 font-black text-[10px] uppercase">
                              MODO PORTFÓLIO LIVRE
                            </span>
                            <span className="text-xs font-bold text-sky-200">
                              Sem link travado — adicione os sites do seu portfólio!
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">
                            Todos os botões abaixo são editáveis, reordenáveis e podem ser destacados com brilho/pulso.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-950/60 to-slate-900 border-2 border-emerald-500/50 space-y-3 shadow-lg">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black text-[10px] uppercase">
                              LINK #1 FIXO
                            </span>
                            <span className="text-xs font-bold text-emerald-300 flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Sempre no topo apontando para sua vitrine
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-lg">
                            {primaryCatalogUrl}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <div className="sm:col-span-2">
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Ícone
                            </label>
                            <input
                              type="text"
                              maxLength={4}
                              value={config.primaryCatalogIcon || ''}
                              onChange={(e) =>
                                setConfig({
                                  ...config,
                                  primaryCatalogIcon: e.target.value,
                                })
                              }
                              placeholder="🛍️"
                              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-2 text-center text-sm"
                            />
                          </div>
                          <div className="sm:col-span-6">
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Título do Botão Principal *
                            </label>
                            <input
                              type="text"
                              value={config.primaryCatalogTitle}
                              onChange={(e) =>
                                setConfig({
                                  ...config,
                                  primaryCatalogTitle: e.target.value,
                                })
                              }
                              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Etiqueta (Badge)
                            </label>
                            <input
                              type="text"
                              maxLength={16}
                              value={config.primaryCatalogBadge || ''}
                              onChange={(e) =>
                                setConfig({
                                  ...config,
                                  primaryCatalogBadge: e.target.value,
                                })
                              }
                              placeholder="EX: PRINCIPAL"
                              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-emerald-300"
                            />
                          </div>
                          <div className="sm:col-span-12">
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                              Subtítulo (Opcional)
                            </label>
                            <input
                              type="text"
                              value={config.primaryCatalogSubtitle || ''}
                              onChange={(e) =>
                                setConfig({
                                  ...config,
                                  primaryCatalogSubtitle: e.target.value,
                                })
                              }
                              placeholder="Ex: Peça pelo WhatsApp ou pague no PIX em segundos"
                              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Quick Add Presets */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                          {isPortfolioMode
                            ? `Sites & Projetos no Portfólio (${config.customLinks.length})`
                            : `Links Adicionais (${config.customLinks.length})`}
                        </h3>
                        <button
                          type="button"
                          onClick={() =>
                            addCustomLink(
                              isPortfolioMode
                                ? {
                                    title: 'Novo Projeto / Site Publicado',
                                    subtitle: 'Descrição curta do site ou sistema entregue',
                                    icon: '🌐',
                                    badge: 'SITE',
                                  }
                                : undefined
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isPortfolioMode ? 'Adicionar Site / Link' : 'Novo Link'}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(isPortfolioMode
                          ? [
                              {
                                label: '+ Site / Landing Page',
                                preset: {
                                  title: 'Site Institucional / Landing Page',
                                  subtitle: 'Site rápido em Next.js com foco em conversão',
                                  icon: '🌐',
                                  badge: 'SITE',
                                  url: 'https://',
                                },
                              },
                              {
                                label: '+ Sistema Web / SaaS',
                                preset: {
                                  title: 'Sistema Web / Agendamento / Delivery',
                                  subtitle: 'Painel completo + pagamentos + automação',
                                  icon: '🚀',
                                  badge: 'SAAS',
                                  highlight: true,
                                  url: 'https://',
                                },
                              },
                              {
                                label: '+ Bot de IA WhatsApp',
                                preset: {
                                  title: 'IA de Atendimento 24h no WhatsApp',
                                  subtitle: 'Agente inteligente para responder e vender',
                                  icon: '🤖',
                                  badge: 'IA',
                                  url: 'https://',
                                },
                              },
                              {
                                label: '+ Orçamento WhatsApp',
                                preset: {
                                  title: 'Solicitar Orçamento Agora',
                                  subtitle: 'Fale comigo direto pelo WhatsApp',
                                  icon: '💬',
                                  badge: 'CONTATO',
                                  url: 'https://wa.me/5511999998888',
                                },
                              },
                            ]
                          : [
                              {
                                label: '+ Atendimento WhatsApp',
                                preset: {
                                  title: 'Falar no WhatsApp Agora',
                                  subtitle: 'Orçamentos e encomendas personalizadas',
                                  icon: '💬',
                                  badge: 'ONLINE',
                                  url: 'https://wa.me/5511999998888',
                                },
                              },
                              {
                                label: '+ Ofertas & Promoções',
                                preset: {
                                  title: 'Ofertas Especiais da Semana',
                                  subtitle: 'Aproveite descontos exclusivos por tempo limitado',
                                  icon: '🔥',
                                  badge: 'OFERTA',
                                  highlight: true,
                                  url: primaryCatalogUrl,
                                },
                              },
                              {
                                label: '+ Localização Maps',
                                preset: {
                                  title: 'Como Chegar na Nossa Loja',
                                  subtitle: 'Abrir rota direta no Google Maps',
                                  icon: '📍',
                                  url: 'https://maps.google.com',
                                },
                              },
                              {
                                label: '+ Vídeo / Bastidores',
                                preset: {
                                  title: 'Veja Como Produzimos',
                                  subtitle: 'Assista ao vídeo no YouTube / Reels',
                                  icon: '🎥',
                                  url: 'https://youtube.com',
                                },
                              },
                            ]
                        ).map((q) => (
                          <button
                            key={q.label}
                            type="button"
                            onClick={() => addCustomLink(q.preset)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 transition"
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Extra / Portfolio Links List */}
                    <div className="space-y-3">
                      {config.customLinks.length === 0 ? (
                        <div className="p-6 rounded-2xl border border-dashed border-slate-700 text-center text-xs text-slate-400">
                          Nenhum link adicionado ainda. Clique acima para incluir seu primeiro site ou projeto!
                        </div>
                      ) : (
                        config.customLinks.map((lnk, idx) => (
                          <div
                            key={lnk.id}
                            className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                              lnk.isActive === false
                                ? 'bg-slate-900/40 border-slate-800 opacity-65'
                                : 'bg-slate-900/90 border-slate-700/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-400">
                                {isPortfolioMode ? `Projeto / Link #${idx + 1}` : `Link #${idx + 2}`} •{' '}
                                {lnk.clicks || 0} cliques
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCustomLink(lnk.id, {
                                      highlight: !lnk.highlight,
                                    })
                                  }
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 border transition ${
                                    lnk.highlight
                                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                                      : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                                  }`}
                                  title="Destacar botão com a cor principal"
                                >
                                  <Star className="w-3 h-3" />
                                  <span>Destaque</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveCustomLink(idx, -1)}
                                  disabled={idx === 0}
                                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30"
                                  title="Subir"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => moveCustomLink(idx, 1)}
                                  disabled={idx === config.customLinks.length - 1}
                                  className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30"
                                  title="Descer"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeCustomLink(lnk.id)}
                                  className="p-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                                  title="Excluir link"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                              <div className="sm:col-span-2">
                                <input
                                  type="text"
                                  maxLength={4}
                                  value={lnk.icon || ''}
                                  onChange={(e) =>
                                    updateCustomLink(lnk.id, { icon: e.target.value })
                                  }
                                  placeholder="🔗"
                                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 text-center text-sm"
                                />
                              </div>
                              <div className="sm:col-span-6">
                                <input
                                  type="text"
                                  value={lnk.title}
                                  onChange={(e) =>
                                    updateCustomLink(lnk.id, { title: e.target.value })
                                  }
                                  placeholder="Título do botão"
                                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-white"
                                />
                              </div>
                              <div className="sm:col-span-4">
                                <input
                                  type="text"
                                  maxLength={14}
                                  value={lnk.badge || ''}
                                  onChange={(e) =>
                                    updateCustomLink(lnk.id, { badge: e.target.value })
                                  }
                                  placeholder="Etiqueta (opcional)"
                                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-amber-300"
                                />
                              </div>
                              <div className="sm:col-span-6">
                                <input
                                  type="text"
                                  value={lnk.url}
                                  onChange={(e) =>
                                    updateCustomLink(lnk.id, { url: e.target.value })
                                  }
                                  placeholder="https://..."
                                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono text-emerald-300"
                                />
                              </div>
                              <div className="sm:col-span-6">
                                <input
                                  type="text"
                                  value={lnk.subtitle || ''}
                                  onChange={(e) =>
                                    updateCustomLink(lnk.id, {
                                      subtitle: e.target.value,
                                    })
                                  }
                                  placeholder="Subtítulo curto (opcional)"
                                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-300"
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex flex-wrap gap-1">
                                {iconPalette.map((ico) => (
                                  <button
                                    key={ico}
                                    type="button"
                                    onClick={() =>
                                      updateCustomLink(lnk.id, { icon: ico })
                                    }
                                    className={`w-6 h-6 rounded text-xs hover:bg-slate-800 ${
                                      lnk.icon === ico ? 'bg-slate-700' : ''
                                    }`}
                                  >
                                    {ico}
                                  </button>
                                ))}
                              </div>
                              <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={lnk.isActive !== false}
                                  onChange={(e) =>
                                    updateCustomLink(lnk.id, {
                                      isActive: e.target.checked,
                                    })
                                  }
                                  className="accent-emerald-500"
                                />
                                <span>Exibir botão</span>
                              </label>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                )}

                {activeTab === 'appearance' && (
                  <div className="space-y-6">
                    {/* Profile Card */}
                    <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                        <LayoutTemplate className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Perfil &amp; Foto da Bio</span>
                      </h3>

                      <div className="flex flex-wrap items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                          {config.avatarUrl ? (
                            <img
                              src={config.avatarUrl}
                              alt="Avatar"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs text-slate-500 font-bold">
                              Sem Foto
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold transition">
                            <Upload className="w-3.5 h-3.5" />
                            <span>
                              {uploadingAvatar ? 'Enviando...' : 'Subir Logo / Foto'}
                            </span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarUpload}
                              className="hidden"
                            />
                          </label>
                          {config.avatarUrl && (
                            <button
                              type="button"
                              onClick={() => setConfig({ ...config, avatarUrl: '' })}
                              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold"
                            >
                              Remover Foto
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                            Nome da Marca / Loja
                          </label>
                          <input
                            type="text"
                            value={config.displayName}
                            onChange={(e) =>
                              setConfig({ ...config, displayName: e.target.value })
                            }
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                            Formato da Foto
                          </label>
                          <div className="grid grid-cols-3 gap-1.5">
                            {LINKTREE_AVATAR_SHAPES.map((av) => (
                              <button
                                key={av.id}
                                type="button"
                                onClick={() =>
                                  setConfig({ ...config, avatarShape: av.id })
                                }
                                className={`py-2 px-1.5 rounded-xl border text-[10px] font-bold transition ${
                                  config.avatarShape === av.id
                                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                                    : 'bg-slate-950 border-slate-800 text-slate-400'
                                }`}
                              >
                                {av.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">
                          Descrição / Bio Curta
                        </label>
                        <textarea
                          rows={2}
                          value={config.bio}
                          onChange={(e) =>
                            setConfig({ ...config, bio: e.target.value })
                          }
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200"
                        />
                      </div>
                    </div>

                    {/* Themes + Accent Color */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                          Temas Pré-Definidos
                        </h3>
                        <label className="flex items-center gap-2 text-xs font-bold text-slate-300">
                          <span>Cor Destaque:</span>
                          <input
                            type="color"
                            value={config.accentColor}
                            onChange={(e) =>
                              setConfig({ ...config, accentColor: e.target.value })
                            }
                            className="w-8 h-7 rounded bg-transparent border border-slate-700 cursor-pointer"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {LINKTREE_THEMES.map((t) => {
                          const selected = config.themePreset === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() =>
                                setConfig({
                                  ...config,
                                  themePreset: t.id,
                                  accentColor: t.defaultAccentColor,
                                })
                              }
                              className={`p-3 rounded-2xl border text-left transition flex items-center gap-2.5 ${
                                selected
                                  ? 'border-emerald-400 bg-emerald-500/10 ring-1 ring-emerald-400/50'
                                  : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                              }`}
                            >
                              <span
                                style={{ backgroundImage: t.previewSwatch }}
                                className="w-8 h-8 rounded-xl border border-white/20 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">
                                  {t.name}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate">
                                  {t.badge}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Button Shapes */}
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                        Formas dos Botões
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {LINKTREE_SHAPES.map((sh) => (
                          <button
                            key={sh.id}
                            type="button"
                            onClick={() =>
                              setConfig({ ...config, buttonShape: sh.id })
                            }
                            className={`p-2.5 rounded-xl border text-left transition ${
                              config.buttonShape === sh.id
                                ? 'border-emerald-400 bg-emerald-500/15 text-white'
                                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
                            }`}
                          >
                            <div className="text-xs font-bold">{sh.label}</div>
                            <div className="text-[10px] opacity-75">{sh.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Animations */}
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                        Animações Dinâmicas
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {LINKTREE_ANIMATIONS.map((anim) => (
                          <button
                            key={anim.id}
                            type="button"
                            onClick={() =>
                              setConfig({ ...config, animationStyle: anim.id })
                            }
                            className={`p-2.5 rounded-xl border text-left transition ${
                              config.animationStyle === anim.id
                                ? 'border-amber-400 bg-amber-500/15 text-white'
                                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
                            }`}
                          >
                            <div className="text-xs font-bold">{anim.label}</div>
                            <div className="text-[10px] opacity-75">{anim.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Background Style */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                        Efeito de Fundo
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {LINKTREE_BG_STYLES.map((bg) => (
                          <button
                            key={bg.id}
                            type="button"
                            onClick={() =>
                              setConfig({ ...config, backgroundStyle: bg.id })
                            }
                            className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                              config.backgroundStyle === bg.id
                                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                                : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-white'
                            }`}
                          >
                            {bg.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'social' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-900/90 border border-slate-800">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">
                          Posição das Logos Sociais
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {[
                            { id: 'top' as const, label: 'Topo (Logo abaixo da Bio)' },
                            { id: 'bottom' as const, label: 'Rodapé (Abaixo dos Links)' },
                          ].map((pos) => (
                            <button
                              key={pos.id}
                              type="button"
                              onClick={() =>
                                setConfig({ ...config, socialPosition: pos.id })
                              }
                              className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition ${
                                config.socialPosition === pos.id
                                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-800 bg-slate-950 text-slate-400'
                              }`}
                            >
                              {pos.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">
                          Estilo dos Ícones
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {LINKTREE_SOCIAL_DOCK_STYLES.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                setConfig({ ...config, socialDockStyle: st.id })
                              }
                              className={`py-2 px-1.5 rounded-xl border text-[10px] font-bold transition ${
                                config.socialDockStyle === st.id
                                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                                  : 'border-slate-800 bg-slate-950 text-slate-400'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Add Social Buttons Palette */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                        Clique para Adicionar Rede Social / Marketplace
                      </h3>
                      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {SOCIAL_NETWORKS_CATALOG.map((net) => (
                          <button
                            key={net.id}
                            type="button"
                            onClick={() => addSocialLink(net.id)}
                            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/40 flex flex-col items-center gap-1.5 transition"
                          >
                            <SocialBrandIcon network={net.id} className="w-6 h-6" />
                            <span className="text-[10px] font-bold text-slate-300 truncate max-w-full">
                              {net.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Configured Social Links */}
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                        Suas Redes Configuradas ({config.socialLinks.length})
                      </h3>
                      {config.socialLinks.length === 0 ? (
                        <div className="p-5 rounded-2xl border border-dashed border-slate-700 text-center text-xs text-slate-400">
                          Selecione acima os ícones das suas redes sociais para exibir na sua bio.
                        </div>
                      ) : (
                        config.socialLinks.map((soc) => {
                          const meta = SOCIAL_NETWORKS_CATALOG.find(
                            (n) => n.id === soc.network
                          );
                          return (
                            <div
                              key={soc.id}
                              className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                            >
                              <div className="flex items-center gap-2.5 shrink-0">
                                <SocialBrandIcon
                                  network={soc.network}
                                  className="w-7 h-7"
                                />
                                <select
                                  value={soc.network}
                                  onChange={(e) =>
                                    updateSocialLink(soc.id, {
                                      network: e.target.value as LinktreeSocialNetwork,
                                    })
                                  }
                                  className="bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold text-white"
                                >
                                  {SOCIAL_NETWORKS_CATALOG.map((opt) => (
                                    <option key={opt.id} value={opt.id}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <input
                                type="text"
                                value={soc.url}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  const autoNet =
                                    raw.includes('http') || raw.includes('.com')
                                      ? detectSocialNetworkFromUrl(raw)
                                      : soc.network;
                                  updateSocialLink(soc.id, {
                                    url: raw,
                                    network: autoNet,
                                  });
                                }}
                                placeholder={meta?.placeholder || 'https://...'}
                                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-mono text-emerald-300"
                              />

                              <button
                                type="button"
                                onClick={() => removeSocialLink(soc.id)}
                                className="p-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 self-end sm:self-center"
                                title="Remover"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT PANEL: Live Interactive Smartphone Mockup */}
            <div
              className={`lg:col-span-5 bg-[#070b14] p-4 sm:p-6 flex flex-col items-center justify-center overflow-y-auto ${
                mobileView === 'editor' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <div className="mb-2.5 flex items-center gap-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Preview Ao Vivo no Celular</span>
              </div>

              <div className="w-full max-w-[360px] h-[640px] max-h-full rounded-[2.6rem] border-[6px] border-slate-800 shadow-2xl overflow-y-auto bg-slate-950 relative">
                <PublicLinktreeView config={config} isPro={isPro} isPreview />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
