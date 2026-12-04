import { ImageResponse } from 'next/og';
import { NextRequest, NextResponse } from 'next/server';
import { resolveLinktreeForStoreAsync } from '@/lib/db';
import { getLinktreeThemePreset } from '@/lib/linktree';
import type { LinktreeThemePresetId } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface OgPalette {
  bg: string;
  cardBg: string;
  cardBorder: string;
  pillBg: string;
  text: string;
  muted: string;
  isLight: boolean;
}

const OG_PALETTES: Record<LinktreeThemePresetId, OgPalette> = {
  emerald_pro: {
    bg: 'linear-gradient(135deg, #06131b 0%, #0a1f1c 55%, #071018 100%)',
    cardBg: 'rgba(15, 23, 42, 0.85)',
    cardBorder: 'rgba(16, 185, 129, 0.45)',
    pillBg: 'rgba(16, 185, 129, 0.14)',
    text: '#ffffff',
    muted: '#cbd5e1',
    isLight: false,
  },
  midnight_neon: {
    bg: 'linear-gradient(135deg, #090717 0%, #161032 55%, #080b18 100%)',
    cardBg: 'rgba(17, 24, 39, 0.82)',
    cardBorder: 'rgba(34, 211, 238, 0.45)',
    pillBg: 'rgba(34, 211, 238, 0.14)',
    text: '#f8fafc',
    muted: '#cbd5e1',
    isLight: false,
  },
  sunset_coral: {
    bg: 'linear-gradient(135deg, #2a0a18 0%, #431407 55%, #1a0b12 100%)',
    cardBg: 'rgba(28, 12, 18, 0.82)',
    cardBorder: 'rgba(251, 146, 60, 0.45)',
    pillBg: 'rgba(251, 146, 60, 0.15)',
    text: '#fffbeb',
    muted: '#fed7aa',
    isLight: false,
  },
  luxury_gold: {
    bg: 'linear-gradient(135deg, #09090b 0%, #1c1917 55%, #0c0a09 100%)',
    cardBg: 'rgba(24, 24, 27, 0.88)',
    cardBorder: 'rgba(245, 158, 11, 0.5)',
    pillBg: 'rgba(245, 158, 11, 0.15)',
    text: '#fafaf9',
    muted: '#d6d3d1',
    isLight: false,
  },
  clean_light: {
    bg: 'linear-gradient(135deg, #f8fafc 0%, #eef2ff 55%, #ecfdf5 100%)',
    cardBg: 'rgba(255, 255, 255, 0.94)',
    cardBorder: 'rgba(15, 23, 42, 0.14)',
    pillBg: 'rgba(16, 185, 129, 0.1)',
    text: '#0f172a',
    muted: '#475569',
    isLight: true,
  },
  pastel_rose: {
    bg: 'linear-gradient(135deg, #fff1f2 0%, #fdf2f8 55%, #fef3c7 100%)',
    cardBg: 'rgba(255, 255, 255, 0.92)',
    cardBorder: 'rgba(225, 29, 72, 0.25)',
    pillBg: 'rgba(225, 29, 72, 0.08)',
    text: '#3b0764',
    muted: '#831843',
    isLight: true,
  },
};

const SAFE_DATA_IMAGE_REGEX =
  /^data:image\/(png|jpeg|jpg|gif);base64,[A-Za-z0-9+/=]+$/i;

function cleanOgText(text: string): string {
  return String(text || '')
    .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\uFE00-\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeInitials(name: string): string {
  const parts = cleanOgText(name || 'Bio')
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase();
  }
  return (parts[0] || 'SQ').slice(0, 2).toUpperCase();
}

async function resolveSatoriSafeAvatar(
  rawAvatar: string | undefined,
  requestUrl: string
): Promise<string | null> {
  const trimmed = String(rawAvatar || '').trim();
  if (!trimmed) return null;

  if (SAFE_DATA_IMAGE_REGEX.test(trimmed)) {
    return trimmed;
  }

  // Satori cannot decode image/webp or svg data URLs
  if (trimmed.startsWith('data:image/')) {
    return null;
  }

  const absoluteUrl = trimmed.startsWith('/')
    ? new URL(trimmed, requestUrl).toString()
    : /^https?:\/\//i.test(trimmed)
    ? trimmed
    : null;

  if (!absoluteUrl) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(absoluteUrl, {
      signal: controller.signal,
      cache: 'no-store',
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    if (
      !ctype.includes('image/png') &&
      !ctype.includes('image/jpeg') &&
      !ctype.includes('image/jpg') &&
      !ctype.includes('image/gif')
    ) {
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const mime = ctype.split(';')[0].trim();
    return `data:${mime};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const resolved = await resolveLinktreeForStoreAsync(params.slug);
    if (!resolved) {
      return NextResponse.redirect(
        new URL('/og-spotqr.png', request.url),
        307
      );
    }

    const { linktree, bioSlug } = resolved;
    const preset = getLinktreeThemePreset(linktree.themePreset);
    const palette = OG_PALETTES[preset.id] || OG_PALETTES.emerald_pro;
    const accent = linktree.accentColor || preset.defaultAccentColor;
    const displayName =
      cleanOgText(linktree.displayName || 'Links Oficiais').slice(0, 56) ||
      'Links Oficiais';
    const bio =
      cleanOgText(linktree.bio || '').slice(0, 115) ||
      `Acesse todos os links oficiais de ${displayName}`;
    const initials = computeInitials(displayName);
    const safeAvatar = await resolveSatoriSafeAvatar(
      linktree.avatarUrl,
      request.url
    );

    const previewItems: { title: string; badge?: string; highlighted: boolean }[] = [];
    if (
      linktree.linktreeMode !== 'portfolio' &&
      linktree.lockFirstCatalogLink !== false
    ) {
      previewItems.push({
        title:
          cleanOgText(linktree.primaryCatalogTitle || 'Abrir Vitrine Digital').slice(0, 40) ||
          'Abrir Vitrine Digital',
        badge: cleanOgText(linktree.primaryCatalogBadge || 'PRINCIPAL'),
        highlighted: true,
      });
    }

    for (const lnk of linktree.customLinks || []) {
      if (lnk.isActive === false) continue;
      const cleanTitle = cleanOgText(lnk.title || 'Link').slice(0, 42);
      if (!cleanTitle) continue;
      previewItems.push({
        title: cleanTitle,
        badge: lnk.badge ? cleanOgText(lnk.badge) : undefined,
        highlighted: Boolean(lnk.highlight),
      });
      if (previewItems.length >= 3) break;
    }

    if (previewItems.length === 0) {
      previewItems.push({
        title: 'Acessar Todos os Links & Contatos',
        badge: 'OFICIAL',
        highlighted: true,
      });
    }

    const activeBioSlug = bioSlug || linktree.slug || linktree.storeSlug;
    const modeLabel =
      linktree.linktreeMode === 'portfolio'
        ? 'PORTFÓLIO & LINKS OFICIAIS'
        : 'LINKTREE OFICIAL';

    try {
      const imgResponse = new ImageResponse(
        (
          <div
            style={{
              width: '1200px',
              height: '630px',
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: palette.bg,
              padding: '48px 56px',
              fontFamily: 'sans serif',
              position: 'relative',
            }}
          >
          {/* Left Column: Miniature Phone Profile Frame */}
          <div
            style={{
              width: '360px',
              height: '520px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '44px',
              background: palette.cardBg,
              border: `3px solid ${accent}`,
              padding: '32px 24px',
              boxShadow: `0 24px 60px rgba(0, 0, 0, 0.45)`,
            }}
          >
            <div
              style={{
                width: '210px',
                height: '210px',
                borderRadius: '9999px',
                border: `6px solid ${accent}`,
                background: palette.isLight ? '#f1f5f9' : '#09090b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                marginBottom: '22px',
              }}
            >
              {safeAvatar ? (
                <img
                  src={safeAvatar}
                  width={210}
                  height={210}
                  style={{
                    width: '210px',
                    height: '210px',
                    objectFit: 'cover',
                    borderRadius: '9999px',
                  }}
                />
              ) : (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '74px',
                    fontWeight: 900,
                    color: accent,
                    letterSpacing: '0.04em',
                  }}
                >
                  {initials}
                </div>
              )}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px 18px',
                borderRadius: '9999px',
                background: palette.pillBg,
                border: `1.5px solid ${accent}`,
                color: palette.isLight ? palette.text : accent,
                fontSize: '18px',
                fontWeight: 800,
                marginBottom: '18px',
              }}
            >
              @{activeBioSlug}
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'row',
                gap: '10px',
                alignItems: 'center',
              }}
            >
              {previewItems.map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    width: idx === 0 ? '48px' : '28px',
                    height: '8px',
                    borderRadius: '9999px',
                    background: idx === 0 ? accent : palette.cardBorder,
                    display: 'flex',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Right Column: Title, Bio & Miniature Link Bars */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '520px',
              paddingLeft: '46px',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  alignSelf: 'flex-start',
                  padding: '8px 18px',
                  borderRadius: '9999px',
                  background: accent,
                  color: '#09090b',
                  fontSize: '16px',
                  fontWeight: 900,
                  letterSpacing: '0.08em',
                  marginBottom: '18px',
                }}
              >
                {modeLabel}
              </div>

              <div
                style={{
                  fontSize: displayName.length > 32 ? '38px' : '44px',
                  fontWeight: 900,
                  lineHeight: 1.15,
                  color: palette.text,
                  marginBottom: '12px',
                  display: 'flex',
                }}
              >
                {displayName}
              </div>

              <div
                style={{
                  fontSize: '21px',
                  lineHeight: 1.38,
                  color: palette.muted,
                  marginBottom: '24px',
                  display: 'flex',
                }}
              >
                {bio}
              </div>
            </div>

            {/* Miniature Linktree Buttons */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {previewItems.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '14px 22px',
                    borderRadius: '18px',
                    background: item.highlighted ? palette.pillBg : palette.cardBg,
                    border: `2px solid ${
                      item.highlighted ? accent : palette.cardBorder
                    }`,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      fontSize: '20px',
                      fontWeight: 700,
                      color: palette.text,
                    }}
                  >
                    {item.title}
                  </div>
                  {item.badge ? (
                    <div
                      style={{
                        display: 'flex',
                        fontSize: '13px',
                        fontWeight: 900,
                        padding: '4px 12px',
                        borderRadius: '9999px',
                        background: accent,
                        color: '#09090b',
                      }}
                    >
                      {item.badge}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: '16px',
                fontSize: '18px',
                fontWeight: 700,
                color: palette.muted,
              }}
            >
              <span style={{ display: 'flex', color: accent }}>
                spotqr.com.br/bio/{activeBioSlug}
              </span>
              <span style={{ display: 'flex', fontSize: '15px' }}>
                Criado com SpotQR Pro
              </span>
            </div>
          </div>
        </div>
      ),
        {
          width: 1200,
          height: 630,
        }
      );
      const pngBuffer = Buffer.from(await imgResponse.arrayBuffer());
      return new NextResponse(pngBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'image/png',
          'Content-Length': String(pngBuffer.length),
          'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
        },
      });
    } catch (renderErr) {
      console.error('[Linktree OG Render Fallback]:', renderErr);
      const dataMatch = String(linktree.avatarUrl || '').match(
        /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
      );
      if (dataMatch) {
        const buf = Buffer.from(dataMatch[2], 'base64');
        return new NextResponse(buf, {
          status: 200,
          headers: {
            'Content-Type': dataMatch[1].toLowerCase(),
            'Content-Length': String(buf.length),
            'Cache-Control': 'public, max-age=300, s-maxage=300',
          },
        });
      }
      return NextResponse.redirect(
        new URL('/og-spotqr.png', request.url),
        307
      );
    }
  } catch (err) {
    console.error('[Linktree OG Error]:', err);
    return NextResponse.redirect(
      new URL('/og-spotqr.png', request.url),
      307
    );
  }
}
