'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  Copy,
  ExternalLink,
  QrCode,
  Share2,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react';
import type { LinktreeConfig, LinktreeCustomLink } from '@/lib/types';
import {
  SOCIAL_NETWORKS_CATALOG,
  buildCatalogPrimaryHref,
  getLinktreeThemePreset,
  sanitizePublicHref,
} from '@/lib/linktree';
import { SocialBrandIcon } from './SocialBrandIcon';

interface PublicLinktreeViewProps {
  config: LinktreeConfig;
  isPro: boolean;
  isPreview?: boolean;
}

const PARTICLE_POSITIONS = [
  { top: '8%', left: '12%', size: 6, delay: '0s' },
  { top: '18%', left: '84%', size: 8, delay: '1.1s' },
  { top: '34%', left: '20%', size: 5, delay: '2.2s' },
  { top: '48%', left: '88%', size: 7, delay: '0.6s' },
  { top: '66%', left: '10%', size: 6, delay: '1.8s' },
  { top: '78%', left: '78%', size: 8, delay: '2.7s' },
  { top: '88%', left: '34%', size: 5, delay: '0.9s' },
];

export default function PublicLinktreeView({
  config: initialConfig,
  isPro,
  isPreview = false,
}: PublicLinktreeViewProps) {
  const [config, setConfig] = useState<LinktreeConfig>(initialConfig);
  const [copiedBio, setCopiedBio] = useState(false);

  useEffect(() => {
    setConfig(initialConfig);
  }, [initialConfig]);

  useEffect(() => {
    if (isPreview || !isPro) return;
    let cancelled = false;
    fetch(
      `/api/linktree?slug=${encodeURIComponent(initialConfig.storeSlug)}&t=${Date.now()}`,
      { cache: 'no-store' }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.success && data.linktree) {
          const fresh = data.linktree as LinktreeConfig;
          if (
            fresh.updatedAt !== initialConfig.updatedAt ||
            fresh.themePreset !== initialConfig.themePreset ||
            fresh.avatarUrl !== initialConfig.avatarUrl ||
            fresh.slug !== initialConfig.slug
          ) {
            setConfig(fresh);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    initialConfig.storeSlug,
    initialConfig.updatedAt,
    initialConfig.themePreset,
    initialConfig.avatarUrl,
    initialConfig.slug,
    isPreview,
    isPro,
  ]);

  const theme = useMemo(
    () => getLinktreeThemePreset(config.themePreset),
    [config.themePreset]
  );
  const accent = config.accentColor || theme.defaultAccentColor;
  const primaryCatalogUrl = buildCatalogPrimaryHref(
    config.storeSlug,
    config.storeMode
  );
  const showPrimaryCatalogLink =
    config.linktreeMode !== 'portfolio' &&
    config.lockFirstCatalogLink !== false;

  useEffect(() => {
    if (isPreview || !isPro) return;
    fetch('/api/linktree', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'track',
        slug: config.storeSlug,
        event: 'view',
      }),
    }).catch(() => {});
  }, [config.storeSlug, isPreview, isPro]);

  const trackClick = (event: 'primary_click' | 'custom_click', linkId?: string) => {
    if (isPreview || !isPro) return;
    try {
      fetch('/api/linktree', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'track',
          slug: config.storeSlug,
          event,
          linkId,
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore analytics error
    }
  };

  const handleCopyPageLink = async () => {
    if (typeof window === 'undefined') return;
    const activeSlug = config.slug || config.storeSlug;
    const url = `${window.location.origin}/bio/${activeSlug}`;
    try {
      if (navigator.share && !isPreview) {
        await navigator.share({
          title: config.displayName,
          text: config.bio || `Acesse o Linktree de ${config.displayName}`,
          url,
        });
        return;
      }
    } catch {
      // Fallback to clipboard
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedBio(true);
      setTimeout(() => setCopiedBio(false), 2200);
    } catch {
      // ignore
    }
  };

  const shapeClass = (() => {
    switch (config.buttonShape) {
      case 'pill':
        return 'rounded-full';
      case 'square':
        return 'rounded-none';
      case 'rounded':
      case 'retro_3d':
      case 'glass':
      case 'outline':
      default:
        return 'rounded-2xl';
    }
  })();

  const getButtonSurfaceStyle = (isPrimary: boolean, link?: LinktreeCustomLink) => {
    const isHighlight = isPrimary || Boolean(link?.highlight);

    if (config.buttonShape === 'retro_3d') {
      return {
        backgroundColor: isHighlight
          ? accent
          : theme.isLight
          ? '#ffffff'
          : '#111827',
        color: isHighlight
          ? '#06120e'
          : theme.textColor,
        border: `2px solid ${theme.isLight ? '#0f172a' : accent}`,
        boxShadow: `4px 4px 0px ${theme.isLight ? '#0f172a' : accent}`,
      };
    }

    if (config.buttonShape === 'outline') {
      return {
        backgroundColor: isHighlight ? `${accent}24` : 'transparent',
        color: theme.textColor,
        border: `2px solid ${isHighlight ? accent : `${accent}88`}`,
      };
    }

    if (config.buttonShape === 'glass') {
      return {
        backgroundColor: isHighlight
          ? `${accent}30`
          : theme.isLight
          ? 'rgba(255,255,255,0.68)'
          : 'rgba(255,255,255,0.08)',
        color: theme.textColor,
        border: `1.5px solid ${
          isHighlight
            ? accent
            : theme.isLight
            ? 'rgba(15,23,42,0.12)'
            : 'rgba(255,255,255,0.16)'
        }`,
        backdropFilter: 'blur(12px)',
      };
    }

    if (isHighlight) {
      return {
        backgroundColor: accent,
        color: '#06120e',
        border: `1.5px solid ${accent}`,
        boxShadow: `0 10px 28px -8px ${accent}99`,
      };
    }

    return {
      backgroundColor: theme.isLight
        ? 'rgba(255,255,255,0.92)'
        : 'rgba(15,23,42,0.78)',
      color: theme.textColor,
      border: `1px solid ${
        theme.isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)'
      }`,
      backdropFilter: 'blur(10px)',
    };
  };

  const getAnimationClasses = (isPrimary: boolean) => {
    const classes: string[] = ['transition-all duration-200'];
    if (config.buttonShape === 'retro_3d') {
      classes.push('hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px]');
    } else if (config.animationStyle === 'bounce_hover') {
      classes.push('hover:scale-[1.03] active:scale-[0.97]');
    } else {
      classes.push('hover:scale-[1.015] active:scale-[0.985]');
    }

    if (config.animationStyle === 'cascade') {
      classes.push('lt-animate-cascade');
    } else if (config.animationStyle === 'float') {
      classes.push('lt-animate-float');
    } else if (config.animationStyle === 'pulse_glow' && isPrimary) {
      classes.push('lt-animate-pulse-glow');
    }

    return classes.join(' ');
  };

  const renderSocialDock = () => {
    if (!config.socialLinks || config.socialLinks.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center justify-center gap-2.5 my-2">
        {config.socialLinks.map((soc) => {
          const meta = SOCIAL_NETWORKS_CATALOG.find((n) => n.id === soc.network);
          const safeHref = sanitizePublicHref(soc.url, soc.network);
          const label = soc.label || meta?.label || soc.network;

          if (config.socialDockStyle === 'pill_labels') {
            return (
              <a
                key={soc.id}
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackClick('custom_click', soc.id)}
                style={{
                  backgroundColor: theme.isLight
                    ? 'rgba(255,255,255,0.9)'
                    : 'rgba(15,23,42,0.75)',
                  borderColor: theme.isLight
                    ? 'rgba(15,23,42,0.12)'
                    : 'rgba(255,255,255,0.14)',
                  color: theme.textColor,
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold hover:scale-105 active:scale-95 transition shadow-sm"
                title={label}
              >
                <SocialBrandIcon network={soc.network} className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </a>
            );
          }

          return (
            <a
              key={soc.id}
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackClick('custom_click', soc.id)}
              style={{
                backgroundColor:
                  config.socialDockStyle === 'mono_glass'
                    ? theme.isLight
                      ? 'rgba(15,23,42,0.06)'
                      : 'rgba(255,255,255,0.09)'
                    : theme.isLight
                    ? 'rgba(255,255,255,0.95)'
                    : 'rgba(15,23,42,0.85)',
                borderColor: theme.isLight
                  ? 'rgba(15,23,42,0.1)'
                  : 'rgba(255,255,255,0.16)',
              }}
              className="w-11 h-11 rounded-2xl border flex items-center justify-center hover:scale-110 active:scale-95 transition shadow-md"
              title={label}
              aria-label={label}
            >
              <SocialBrandIcon
                network={soc.network}
                className={`w-6 h-6 ${
                  config.socialDockStyle === 'mono_glass' ? 'grayscale opacity-90' : ''
                }`}
              />
            </a>
          );
        })}
      </div>
    );
  };

  const activeCustomLinks = (config.customLinks || []).filter(
    (l) => l.isActive !== false && l.title.trim().length > 0
  );

  const initials = (config.displayName || 'SP')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');

  if (!isPro && !isPreview) {
    return (
      <div className="min-h-screen bg-[#0b0f17] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#101726] border border-slate-800 rounded-3xl p-7 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <Sparkles className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-extrabold">{config.displayName}</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            A página de Linktree personalizado está temporariamente pausada. Você pode acessar normalmente a vitrine oficial abaixo:
          </p>
          <Link
            href={primaryCatalogUrl}
            className="w-full py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition"
          >
            {config.storeMode === 'catalog' ? (
              <ShoppingBag className="w-4 h-4" />
            ) : (
              <Utensils className="w-4 h-4" />
            )}
            <span>
              {config.storeMode === 'catalog'
                ? 'Acessar Catálogo da Loja'
                : 'Acessar Cardápio Digital'}
            </span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{ backgroundImage: theme.bgGradientCss, color: theme.textColor }}
      className={`${
        isPreview ? 'min-h-full rounded-[2rem]' : 'min-h-screen'
      } relative overflow-hidden flex flex-col items-center justify-between px-4 py-7 sm:py-10 select-none`}
    >
      {/* Background Animated FX Layer */}
      {config.backgroundStyle === 'aurora' && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            style={{ backgroundColor: `${accent}33` }}
            className="lt-aurora-blob absolute -top-24 -left-16 w-72 h-72 rounded-full blur-3xl"
          />
          <div
            style={{ backgroundColor: `${accent}26`, animationDelay: '3s' }}
            className="lt-aurora-blob absolute top-1/2 -right-20 w-80 h-80 rounded-full blur-3xl"
          />
        </div>
      )}

      {config.backgroundStyle === 'particles' && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {PARTICLE_POSITIONS.map((p, i) => (
            <span
              key={i}
              style={{
                top: p.top,
                left: p.left,
                width: p.size,
                height: p.size,
                backgroundColor: accent,
                animationDelay: p.delay,
              }}
              className="lt-particle-dot absolute rounded-full blur-[1px]"
            />
          ))}
        </div>
      )}

      {config.backgroundStyle === 'grid' && (
        <div
          style={{
            backgroundImage: `linear-gradient(${
              theme.isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.06)'
            } 1px, transparent 1px), linear-gradient(90deg, ${
              theme.isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.06)'
            } 1px, transparent 1px)`,
            backgroundSize: '28px 28px',
          }}
          className="absolute inset-0 pointer-events-none"
        />
      )}

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-md mx-auto flex flex-col items-center">
        {/* Top Share Pill */}
        <div className="w-full flex justify-end mb-2">
          <button
            type="button"
            onClick={handleCopyPageLink}
            style={{
              backgroundColor: theme.isLight
                ? 'rgba(255,255,255,0.85)'
                : 'rgba(15,23,42,0.65)',
              borderColor: theme.isLight
                ? 'rgba(15,23,42,0.12)'
                : 'rgba(255,255,255,0.14)',
              color: theme.mutedTextColor,
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold backdrop-blur-md hover:scale-105 transition"
          >
            {copiedBio ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Link copiado!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Compartilhar Bio</span>
              </>
            )}
          </button>
        </div>

        {/* Avatar */}
        <div
          className={`relative mb-4 ${
            config.animationStyle === 'cascade' ? 'lt-animate-cascade' : ''
          }`}
        >
          {config.avatarShape === 'ring_glow' && (
            <div
              style={{
                background: `conic-gradient(from 0deg, ${accent}, transparent, ${accent})`,
              }}
              className="absolute -inset-1.5 rounded-full opacity-80 blur-[2px] animate-spin [animation-duration:8s]"
            />
          )}
          <div
            style={{
              borderColor: accent,
              backgroundColor: theme.isLight ? '#ffffff' : '#0f172a',
            }}
            className={`relative w-24 h-24 overflow-hidden border-[3px] shadow-xl flex items-center justify-center ${
              config.avatarShape === 'rounded_square'
                ? 'rounded-3xl'
                : 'rounded-full'
            }`}
          >
            {config.avatarUrl ? (
              <img
                src={config.avatarUrl}
                alt={config.displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span
                style={{ color: accent }}
                className="text-2xl font-black tracking-tight"
              >
                {initials}
              </span>
            )}
          </div>
        </div>

        {/* Display Name & Bio */}
        <div className="text-center space-y-1.5 mb-4 px-2">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight inline-flex items-center justify-center gap-1.5 flex-wrap">
            <span>{config.displayName}</span>
            {config.showVerifiedBadge !== false && (
              <BadgeCheck
                className="w-5 h-5 shrink-0"
                style={{ color: accent }}
              />
            )}
          </h1>
          {config.bio && (
            <p
              style={{ color: theme.mutedTextColor }}
              className="text-xs sm:text-sm max-w-sm mx-auto leading-relaxed"
            >
              {config.bio}
            </p>
          )}
        </div>

        {/* Social Dock (Top placement) */}
        {config.socialPosition !== 'bottom' && renderSocialDock()}

        {/* LINKS STACK: Link #1 Catalog/Menu (for stores) OR Free Portfolio Links (for Developer) */}
        <div className="w-full space-y-3 mt-4">
          {showPrimaryCatalogLink && (
            <a
              href={isPreview ? undefined : primaryCatalogUrl}
              onClick={(e) => {
                if (isPreview) {
                  e.preventDefault();
                  return;
                }
                trackClick('primary_click');
              }}
              style={{
                ...getButtonSurfaceStyle(true),
                animationDelay: '60ms',
              }}
              className={`group relative overflow-hidden w-full px-4 py-3.5 flex items-center justify-between gap-3 ${shapeClass} ${getAnimationClasses(
                true
              )}`}
            >
              {/* Shimmer Sweep Beam */}
              {config.animationStyle === 'shimmer' && (
                <span className="lt-shimmer-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent" />
              )}

              <div className="flex items-center gap-3 min-w-0 relative z-10">
                <div className="w-10 h-10 rounded-xl bg-black/15 flex items-center justify-center text-lg shrink-0">
                  {config.primaryCatalogIcon ||
                    (config.storeMode === 'catalog' ? '🛍️' : '🍔')}
                </div>
                <div className="min-w-0 text-left">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-extrabold text-sm leading-tight truncate">
                      {config.primaryCatalogTitle}
                    </span>
                    {config.primaryCatalogBadge && (
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-black/20 text-current shrink-0">
                        {config.primaryCatalogBadge}
                      </span>
                    )}
                  </div>
                  {config.primaryCatalogSubtitle && (
                    <p className="text-[11px] opacity-85 truncate mt-0.5">
                      {config.primaryCatalogSubtitle}
                    </p>
                  )}
                </div>
              </div>

              <ArrowUpRight className="w-5 h-5 shrink-0 opacity-85 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform relative z-10" />
            </a>
          )}

          {/* Extra / Portfolio Links */}
          {activeCustomLinks.map((lnk, idx) => {
            const safeUrl = sanitizePublicHref(lnk.url);
            const isHeroItem =
              Boolean(lnk.highlight) || (!showPrimaryCatalogLink && idx === 0);
            return (
              <a
                key={lnk.id}
                href={isPreview ? undefined : safeUrl}
                target={isPreview || safeUrl.startsWith('/') ? undefined : '_blank'}
                rel={isPreview || safeUrl.startsWith('/') ? undefined : 'noopener noreferrer'}
                onClick={(e) => {
                  if (isPreview) {
                    e.preventDefault();
                    return;
                  }
                  trackClick('custom_click', lnk.id);
                }}
                style={{
                  ...getButtonSurfaceStyle(false, lnk),
                  animationDelay: `${(showPrimaryCatalogLink ? 130 : 60) + idx * 65}ms`,
                }}
                className={`group relative overflow-hidden w-full px-4 py-3.5 flex items-center justify-between gap-3 ${shapeClass} ${getAnimationClasses(
                  isHeroItem
                )}`}
              >
                {config.animationStyle === 'shimmer' && isHeroItem && (
                  <span className="lt-shimmer-beam pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent" />
                )}
                <div className="flex items-center gap-3 min-w-0 relative z-10">
                  <div
                    style={{
                      backgroundColor: lnk.highlight
                        ? 'rgba(0,0,0,0.15)'
                        : `${accent}22`,
                    }}
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                  >
                    {lnk.icon || '🔗'}
                  </div>
                  <div className="min-w-0 text-left">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-sm leading-tight truncate">
                        {lnk.title}
                      </span>
                      {lnk.badge && (
                        <span
                          style={
                            lnk.highlight
                              ? undefined
                              : { backgroundColor: `${accent}24`, color: accent }
                          }
                          className="px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase bg-black/15 shrink-0"
                        >
                          {lnk.badge}
                        </span>
                      )}
                    </div>
                    {lnk.subtitle && (
                      <p className="text-[11px] opacity-75 truncate mt-0.5">
                        {lnk.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <ExternalLink className="w-4 h-4 shrink-0 opacity-60 group-hover:opacity-100 transition relative z-10" />
              </a>
            );
          })}
        </div>

        {/* Social Dock (Bottom placement) */}
        {config.socialPosition === 'bottom' && (
          <div className="mt-5">{renderSocialDock()}</div>
        )}
      </div>

      {/* Subtle Footer Signature */}
      <div className="relative z-10 mt-8 pt-4 text-center">
        <Link
          href={isPreview ? '#' : '/'}
          onClick={isPreview ? (e) => e.preventDefault() : undefined}
          style={{ color: theme.mutedTextColor }}
          className="inline-flex items-center gap-1.5 text-[10px] font-bold opacity-75 hover:opacity-100 transition"
        >
          <QrCode className="w-3 h-3" style={{ color: accent }} />
          <span>Criado com SpotQR Pro</span>
        </Link>
      </div>
    </div>
  );
}
