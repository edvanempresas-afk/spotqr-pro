import type {
  LinktreeAnimationStyle,
  LinktreeAvatarShape,
  LinktreeBackgroundStyle,
  LinktreeButtonShape,
  LinktreeConfig,
  LinktreeSocialDockStyle,
  LinktreeSocialNetwork,
  LinktreeThemePresetId,
} from './types';

export interface LinktreeThemePreset {
  id: LinktreeThemePresetId;
  name: string;
  badge: string;
  bgGradientCss: string;
  surfaceClass: string;
  textColor: string;
  mutedTextColor: string;
  defaultAccentColor: string;
  previewSwatch: string;
  isLight: boolean;
}

export const LINKTREE_THEMES: LinktreeThemePreset[] = [
  {
    id: 'emerald_pro',
    name: 'Esmeralda SpotQR',
    badge: 'Conversão Alta',
    bgGradientCss: 'linear-gradient(160deg, #06131b 0%, #0a1f1c 50%, #071018 100%)',
    surfaceClass: 'bg-slate-900/75 border-emerald-500/30',
    textColor: '#ffffff',
    mutedTextColor: '#cbd5e1',
    defaultAccentColor: '#10b981',
    previewSwatch: 'linear-gradient(135deg, #10b981, #0f172a)',
    isLight: false,
  },
  {
    id: 'midnight_neon',
    name: 'Noite Neon Tech',
    badge: '3D & Criativos',
    bgGradientCss: 'linear-gradient(165deg, #090717 0%, #161032 52%, #080b18 100%)',
    surfaceClass: 'bg-indigo-950/65 border-cyan-400/35',
    textColor: '#f8fafc',
    mutedTextColor: '#cbd5e1',
    defaultAccentColor: '#22d3ee',
    previewSwatch: 'linear-gradient(135deg, #22d3ee, #6366f1)',
    isLight: false,
  },
  {
    id: 'sunset_coral',
    name: 'Pôr do Sol Vibrante',
    badge: 'Moda & Food',
    bgGradientCss: 'linear-gradient(165deg, #2a0a18 0%, #431407 52%, #1a0b12 100%)',
    surfaceClass: 'bg-rose-950/55 border-amber-400/35',
    textColor: '#fffbeb',
    mutedTextColor: '#fed7aa',
    defaultAccentColor: '#fb923c',
    previewSwatch: 'linear-gradient(135deg, #f43f5e, #fb923c)',
    isLight: false,
  },
  {
    id: 'luxury_gold',
    name: 'Black Gold VIP',
    badge: 'Premium',
    bgGradientCss: 'linear-gradient(160deg, #09090b 0%, #1c1917 55%, #0c0a09 100%)',
    surfaceClass: 'bg-zinc-900/80 border-amber-400/40',
    textColor: '#fafaf9',
    mutedTextColor: '#d6d3d1',
    defaultAccentColor: '#f59e0b',
    previewSwatch: 'linear-gradient(135deg, #f59e0b, #18181b)',
    isLight: false,
  },
  {
    id: 'clean_light',
    name: 'Minimalista Claro',
    badge: 'Limpo & Elegante',
    bgGradientCss: 'linear-gradient(160deg, #f8fafc 0%, #eef2ff 55%, #ecfdf5 100%)',
    surfaceClass: 'bg-white/90 border-slate-200',
    textColor: '#0f172a',
    mutedTextColor: '#475569',
    defaultAccentColor: '#059669',
    previewSwatch: 'linear-gradient(135deg, #ffffff, #a7f3d0)',
    isLight: true,
  },
  {
    id: 'pastel_rose',
    name: 'Atelier Rosé Claro',
    badge: 'Artesanato & Doces',
    bgGradientCss: 'linear-gradient(160deg, #fff1f2 0%, #fdf2f8 52%, #fef3c7 100%)',
    surfaceClass: 'bg-white/85 border-rose-200',
    textColor: '#3b0764',
    mutedTextColor: '#831843',
    defaultAccentColor: '#e11d48',
    previewSwatch: 'linear-gradient(135deg, #fda4af, #fdf2f8)',
    isLight: true,
  },
];

export const LINKTREE_SHAPES: {
  id: LinktreeButtonShape;
  label: string;
  desc: string;
}[] = [
  { id: 'pill', label: 'Cápsula (Redondo)', desc: 'Visual moderno clássico' },
  { id: 'rounded', label: 'Cartão Suave', desc: 'Cantos arredondados clean' },
  { id: 'retro_3d', label: 'Bloco 3D Tátil', desc: 'Sombra sólida que afunda ao clicar' },
  { id: 'glass', label: 'Vidro Translúcido', desc: 'Efeito Glassmorphism fosco' },
  { id: 'outline', label: 'Contorno Neon', desc: 'Borda luminosa com fundo leve' },
  { id: 'square', label: 'Reto Editorial', desc: 'Cantos geométricos marcados' },
];

export const LINKTREE_AVATAR_SHAPES: {
  id: LinktreeAvatarShape;
  label: string;
}[] = [
  { id: 'circle', label: 'Circular' },
  { id: 'rounded_square', label: 'Quadrado Suave' },
  { id: 'ring_glow', label: 'Anel Neon Pulsante' },
];

export const LINKTREE_ANIMATIONS: {
  id: LinktreeAnimationStyle;
  label: string;
  desc: string;
}[] = [
  { id: 'cascade', label: 'Entrada em Cascata', desc: 'Botões sobem suavemente em sequência' },
  { id: 'shimmer', label: 'Reflexo Brilhante', desc: 'Feixe de luz passa no botão do catálogo' },
  { id: 'pulse_glow', label: 'Pulso de Destaque', desc: 'Link #1 pulsa suavemente para atrair cliques' },
  { id: 'float', label: 'Flutuação Leve', desc: 'Cartões flutuam com movimento contínuo' },
  { id: 'bounce_hover', label: 'Salto Elástico', desc: 'Efeito mola responsivo ao toque' },
  { id: 'none', label: 'Estático Limpo', desc: 'Sem animações contínuas' },
];

export const LINKTREE_BG_STYLES: {
  id: LinktreeBackgroundStyle;
  label: string;
}[] = [
  { id: 'aurora', label: 'Aurora Animada' },
  { id: 'particles', label: 'Brilhos Flutuantes' },
  { id: 'gradient', label: 'Degradê Limpo' },
  { id: 'grid', label: 'Grade Geométrica' },
];

export const LINKTREE_SOCIAL_DOCK_STYLES: {
  id: LinktreeSocialDockStyle;
  label: string;
}[] = [
  { id: 'brand_colors', label: 'Logos Oficiais Coloridas' },
  { id: 'pill_labels', label: 'Pílulas com Nome' },
  { id: 'mono_glass', label: 'Minimalista Translúcido' },
];

export interface SocialNetworkMeta {
  id: LinktreeSocialNetwork;
  label: string;
  placeholder: string;
  brandColor: string;
  prefixUrl?: string;
}

export const SOCIAL_NETWORKS_CATALOG: SocialNetworkMeta[] = [
  { id: 'instagram', label: 'Instagram', placeholder: 'https://instagram.com/sua_loja', brandColor: '#E4405F' },
  { id: 'whatsapp', label: 'WhatsApp', placeholder: 'https://wa.me/5511999998888', brandColor: '#25D366' },
  { id: 'tiktok', label: 'TikTok', placeholder: 'https://tiktok.com/@sua_loja', brandColor: '#ff0050' },
  { id: 'youtube', label: 'YouTube', placeholder: 'https://youtube.com/@seucanal', brandColor: '#FF0000' },
  { id: 'facebook', label: 'Facebook', placeholder: 'https://facebook.com/suapagina', brandColor: '#1877F2' },
  { id: 'threads', label: 'Threads', placeholder: 'https://threads.net/@sua_loja', brandColor: '#111827' },
  { id: 'x', label: 'X / Twitter', placeholder: 'https://x.com/sua_loja', brandColor: '#0f172a' },
  { id: 'telegram', label: 'Telegram', placeholder: 'https://t.me/sua_loja', brandColor: '#26A5E4' },
  { id: 'linkedin', label: 'LinkedIn', placeholder: 'https://linkedin.com/in/voce', brandColor: '#0A66C2' },
  { id: 'pinterest', label: 'Pinterest', placeholder: 'https://pinterest.com/sua_loja', brandColor: '#E60023' },
  { id: 'ifood', label: 'iFood', placeholder: 'https://ifood.com.br/...', brandColor: '#EA1D2C' },
  { id: 'shopee', label: 'Shopee', placeholder: 'https://shopee.com.br/sualoja', brandColor: '#EE4D2D' },
  { id: 'mercadolivre', label: 'Mercado Livre', placeholder: 'https://mercadolivre.com.br/...', brandColor: '#FFE600' },
  { id: 'spotify', label: 'Spotify', placeholder: 'https://open.spotify.com/...', brandColor: '#1DB954' },
  { id: 'github', label: 'GitHub', placeholder: 'https://github.com/seu-usuario', brandColor: '#18181B' },
  { id: 'maps', label: 'Google Maps', placeholder: 'https://maps.google.com/?q=...', brandColor: '#34A853' },
  { id: 'email', label: 'E-mail', placeholder: 'mailto:contato@sualoja.com.br', brandColor: '#38bdf8' },
  { id: 'website', label: 'Outro Site', placeholder: 'https://seusite.com.br', brandColor: '#10b981' },
];

export function getLinktreeThemePreset(id?: string): LinktreeThemePreset {
  return LINKTREE_THEMES.find((t) => t.id === id) || LINKTREE_THEMES[0];
}

export function detectSocialNetworkFromUrl(rawUrl: string): LinktreeSocialNetwork {
  const lower = String(rawUrl || '').toLowerCase();
  if (lower.includes('github.com')) return 'github';
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'instagram';
  if (lower.includes('wa.me') || lower.includes('whatsapp.com')) return 'whatsapp';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('facebook.com') || lower.includes('fb.com')) return 'facebook';
  if (lower.includes('threads.net')) return 'threads';
  if (lower.includes('twitter.com') || lower.includes('x.com/')) return 'x';
  if (lower.includes('t.me') || lower.includes('telegram')) return 'telegram';
  if (lower.includes('linkedin.com')) return 'linkedin';
  if (lower.includes('pinterest.')) return 'pinterest';
  if (lower.includes('ifood.')) return 'ifood';
  if (lower.includes('shopee.')) return 'shopee';
  if (lower.includes('mercadolivre.') || lower.includes('mercadolibre.')) return 'mercadolivre';
  if (lower.includes('spotify.com')) return 'spotify';
  if (lower.includes('maps.google') || lower.includes('goo.gl/maps') || lower.includes('maps.app.goo.gl')) return 'maps';
  if (lower.startsWith('mailto:') || (!lower.includes('http') && lower.includes('@') && lower.includes('.'))) return 'email';
  return 'website';
}

/**
 * Sanitizes external or internal URLs for safe rendering (blocks javascript:/data: XSS).
 */
export function sanitizePublicHref(rawUrl: string, network?: LinktreeSocialNetwork): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '#';
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return '#';

  if (network === 'whatsapp' && !/^https?:\/\//i.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length >= 8) {
      return `https://wa.me/${digits.startsWith('55') ? digits : `55${digits}`}`;
    }
  }
  if (network === 'email' && !/^mailto:/i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return `mailto:${trimmed}`;
  }
  if (network === 'instagram' && trimmed.startsWith('@')) {
    return `https://instagram.com/${trimmed.slice(1)}`;
  }
  if (network === 'tiktok' && trimmed.startsWith('@')) {
    return `https://tiktok.com/${trimmed}`;
  }

  if (
    trimmed.startsWith('/') ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed)
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export const DEVELOPER_PORTFOLIO_SLUG = 'portfolio';
export const DEVELOPER_PORTFOLIO_ALIASES = ['portfolio', 'edvan-dev'];

export function isDeveloperPortfolioSlug(
  slug?: string | null,
  customPortfolioSlug?: string | null
): boolean {
  const clean = String(slug || '').trim().toLowerCase();
  if (!clean) return false;
  if (DEVELOPER_PORTFOLIO_ALIASES.includes(clean)) return true;
  if (customPortfolioSlug && clean === customPortfolioSlug.trim().toLowerCase()) {
    return true;
  }
  return false;
}

export function buildCatalogPrimaryHref(
  storeSlug: string,
  storeMode: 'menu' | 'catalog'
): string {
  return `/${storeMode === 'catalog' ? 'catalogo' : 'cardapio'}/${storeSlug}`;
}

export function createDefaultPortfolioLinktreeConfig(params?: {
  developerName?: string;
  agencyHeadline?: string;
  developerWhatsapp?: string;
  developerEmail?: string;
}): LinktreeConfig {
  const cleanWa = String(params?.developerWhatsapp || '').replace(/\D/g, '');
  const waHref =
    cleanWa.length >= 8
      ? `https://wa.me/${cleanWa.startsWith('55') ? cleanWa : `55${cleanWa}`}`
      : 'https://wa.me/5511999998888';

  const socials: LinktreeConfig['socialLinks'] = [
    { id: 'soc-wa', network: 'whatsapp', url: waHref, label: 'WhatsApp' },
  ];
  if (params?.developerEmail) {
    socials.push({
      id: 'soc-email',
      network: 'email',
      url: `mailto:${params.developerEmail}`,
      label: 'E-mail',
    });
  }

  return {
    slug: DEVELOPER_PORTFOLIO_SLUG,
    storeSlug: DEVELOPER_PORTFOLIO_SLUG,
    storeMode: 'catalog',
    linktreeMode: 'portfolio',
    lockFirstCatalogLink: false,
    displayName: params?.developerName || 'Desenvolvedor Full-Stack & IA',
    bio:
      (params?.agencyHeadline || '').trim() ||
      'Sites de Alta Conversão, Sistemas Web SaaS, IAs de Atendimento 24h & Soluções Sob Medida.',
    avatarUrl: '',
    avatarShape: 'ring_glow',
    themePreset: 'midnight_neon',
    accentColor: '#22d3ee',
    buttonShape: 'glass',
    animationStyle: 'shimmer',
    backgroundStyle: 'aurora',
    socialPosition: 'top',
    socialDockStyle: 'brand_colors',
    showVerifiedBadge: true,
    primaryCatalogTitle: 'Portfólio',
    customLinks: [
      {
        id: 'port-1',
        title: 'SpotQR Pro — Plataforma SaaS & Catálogos Digitais',
        subtitle: 'Projeto próprio em produção • Next.js + Mercado Pago PIX',
        url: 'https://www.spotqr.com.br',
        icon: '🚀',
        badge: 'DESTAQUE',
        highlight: true,
        isActive: true,
        clicks: 0,
      },
      {
        id: 'port-2',
        title: 'Portfólio de Sites & Landing Pages',
        subtitle: 'Conheça outros sites e projetos desenvolvidos sob medida',
        url: 'https://www.spotqr.com.br/#desenvolvedor',
        icon: '🌐',
        badge: 'PORTFÓLIO',
        highlight: false,
        isActive: true,
        clicks: 0,
      },
      {
        id: 'port-3',
        title: 'Solicitar Orçamento de Site ou Sistema no WhatsApp',
        subtitle: 'Atendimento direto para empresas, clínicas, salões e comércios',
        url: waHref,
        icon: '💬',
        badge: 'ORÇAMENTO',
        highlight: false,
        isActive: true,
        clicks: 0,
      },
    ],
    socialLinks: socials,
    viewsCount: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function createDefaultLinktreeConfig(params: {
  storeSlug: string;
  storeTitle: string;
  storeMode: 'menu' | 'catalog';
  bio?: string;
  avatarUrl?: string;
  accentColor?: string;
  whatsappPhone?: string;
  instagramHandle?: string;
  address?: string;
  ownerId?: string;
  ownerEmail?: string;
}): LinktreeConfig {
  const isCatalog = params.storeMode === 'catalog';
  const socials: LinktreeConfig['socialLinks'] = [];
  const cleanWa = String(params.whatsappPhone || '').replace(/\D/g, '');
  if (cleanWa.length >= 8) {
    socials.push({
      id: 'soc-wa',
      network: 'whatsapp',
      url: `https://wa.me/${cleanWa.startsWith('55') ? cleanWa : `55${cleanWa}`}`,
      label: 'WhatsApp',
    });
  }
  if (params.instagramHandle && params.instagramHandle.trim()) {
    const cleanIg = params.instagramHandle.trim().replace(/^@/, '');
    socials.push({
      id: 'soc-ig',
      network: 'instagram',
      url: `https://instagram.com/${cleanIg}`,
      label: 'Instagram',
    });
  }

  return {
    slug: params.storeSlug,
    storeSlug: params.storeSlug,
    storeMode: params.storeMode,
    displayName: params.storeTitle || 'Minha Loja Oficial',
    bio:
      (params.bio || '').trim() ||
      (isCatalog
        ? 'Confira nosso catálogo digital atualizado, promoções e atendimento direto!'
        : 'Confira nosso cardápio digital atualizado e faça seu pedido sem taxas!'),
    avatarUrl: params.avatarUrl || '',
    avatarShape: 'ring_glow',
    themePreset: isCatalog ? 'emerald_pro' : 'sunset_coral',
    accentColor: params.accentColor || (isCatalog ? '#10b981' : '#fb923c'),
    buttonShape: 'pill',
    animationStyle: 'shimmer',
    backgroundStyle: 'aurora',
    socialPosition: 'top',
    socialDockStyle: 'brand_colors',
    showVerifiedBadge: true,
    primaryCatalogTitle: isCatalog
      ? '🛍️ Abrir Catálogo Digital & Pedidos'
      : '🍽️ Abrir Cardápio Digital & Pedidos',
    primaryCatalogSubtitle: isCatalog
      ? 'Veja fotos, preços, variações e peça direto no WhatsApp'
      : 'Peça na mesa, retirada ou delivery direto pelo WhatsApp',
    primaryCatalogBadge: 'PRINCIPAL',
    primaryCatalogIcon: isCatalog ? '🛍️' : '🍔',
    primaryCatalogClicks: 0,
    customLinks: [
      ...(cleanWa.length >= 8
        ? [
            {
              id: 'lnk-wa',
              title: 'Atendimento Rápido no WhatsApp',
              subtitle: 'Tire dúvidas ou peça encomendas personalizadas',
              url: `https://wa.me/${cleanWa.startsWith('55') ? cleanWa : `55${cleanWa}`}`,
              icon: '💬',
              badge: 'RÁPIDO',
              highlight: false,
              isActive: true,
              clicks: 0,
            },
          ]
        : []),
      ...(params.address && params.address.trim()
        ? [
            {
              id: 'lnk-maps',
              title: 'Como Chegar (Localização)',
              subtitle: params.address.trim().slice(0, 60),
              url: `https://maps.google.com/?q=${encodeURIComponent(params.address.trim())}`,
              icon: '📍',
              isActive: true,
              clicks: 0,
            },
          ]
        : []),
    ],
    socialLinks: socials,
    viewsCount: 0,
    ownerId: params.ownerId,
    ownerEmail: params.ownerEmail,
    updatedAt: new Date().toISOString(),
  };
}
