import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  DynamicQRRecord,
  RestaurantMenu,
  DeveloperLead,
  DeveloperSettings,
  ClientUser,
  DeveloperNotification,
  DeveloperNotificationType,
  PaymentRecord,
  ProVoucher,
  AdminStoreSummary,
  PasswordResetRequest,
  MenuItem,
  StoreOrder,
  StoreOrderItem,
  SelectedExtraItem,
  SelectedFlavorItem,
  SelectedSizeItem,
  SelectedVariantItem,
  FlavorPricingRule,
  StoreOrderStatus,
  PixKeyType,
  ReferralConversion,
  AffiliatePayout,
  LinktreeConfig,
  CalculatorDailyUsageRecord,
  PricingCalculationHistoryItem,
} from './types';
import {
  BusinessSegmentId,
  inferBusinessSegmentFromText,
  isValidBusinessSegment,
} from './business-segments';
import {
  PricingCalculationResult,
  getTodayBrtDateKey,
} from './pricing-calculator';
import {
  DEVELOPER_PORTFOLIO_SLUG,
  createDefaultLinktreeConfig,
  createDefaultPortfolioLinktreeConfig,
  detectSocialNetworkFromUrl,
  isDeveloperPortfolioSlug,
  sanitizePublicHref,
} from './linktree';
import { calculateCustomizedUnitPrice } from './flavors';
import { getItemStockInfo } from './stock';
import { DEMO_PAYMENTS } from './payments';
import { computeStableStoreCode, isProStillValid } from './pro-status';
import { isValidFriendlySlugFormat, normalizeFriendlySlug } from './slugs';
import {
  normalizeProductCode,
  resolveItemProductCode,
} from './product-code';
import {
  computeLegacyHmacHash,
  generateFormattedSecurityCode,
  hashPasswordSecure,
  isTimestampActiveFuture,
  normalizePixKeyForCompare,
  phonesMatch,
  verifyPasswordSecure,
  verifySecurityToken,
} from './security';

interface DatabaseSchema {
  dynamicQRs: Record<string, DynamicQRRecord>;
  menus: Record<string, RestaurantMenu>;
  payments: Record<string, PaymentRecord>;
  slugRedirects?: Record<string, string>;
  developerLeads?: Record<string, DeveloperLead>;
  developerSettings?: DeveloperSettings;
  developerNotifications?: Record<string, DeveloperNotification>;
  users?: Record<string, ClientUser>;
  vouchers?: Record<string, ProVoucher>;
  passwordResets?: Record<string, PasswordResetRequest>;
  orders?: Record<string, StoreOrder>;
  referralConversions?: Record<string, ReferralConversion>;
  affiliatePayouts?: Record<string, AffiliatePayout>;
  linktrees?: Record<string, LinktreeConfig>;
  linktreeSlugIndex?: Record<string, string>;
  calculatorUsage?: Record<string, CalculatorDailyUsageRecord>;
}

export function hashClientPassword(password: string): string {
  return computeLegacyHmacHash(password);
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'database.json');
const TMP_DB_FILE = path.join('/tmp', 'spotqr-database.json');

declare global {
  // eslint-disable-next-line no-var
  var __spotqrDbMemory: DatabaseSchema | undefined;
}

export function createStarterMenu(
  slug: string,
  title: string = 'Meu Restaurante & Grill',
  whatsappNumber: string = '5511999998888',
  pixKey: string = 'pix@seurestaurante.com.br'
): RestaurantMenu {
  return {
    id: slug,
    slug,
    mode: 'menu',
    title,
    description:
      'Hambúrgueres artesanais grelhados no fogo, porções crocantes, bebidas geladas e sobremesas exclusivas.',
    whatsappNumber,
    currency: 'R$',
    tableNumberPrompt: true,
    themeColor: '#16a34a',
    themeMode: 'dark',
    address: 'Rua Gastronômica, 142 - Jardins, São Paulo',
    wifiInfo: '',
    pixKey,
    openingHours: 'Ter a Dom • 11h30 às 23h30',
    isOpen: true,
    deliveryFee: 6.0,
    allowDelivery: true,
    allowPickup: true,
    allowOnSite: true,
    acceptedPayments: slug === 'demo-restaurante' ? DEMO_PAYMENTS : [],
    productImagePosition: 'right',
    updatedAt: new Date().toISOString(),
    categories: [
      { id: 'cat-1', name: '🍔 Burgers Especiais' },
      { id: 'cat-2', name: '🍟 Porções & Entradas' },
      { id: 'cat-3', name: '🥤 Bebidas & Drinks' },
      { id: 'cat-4', name: '🍰 Sobremesas' },
    ],
    extras: [
      { id: 'extra-1', name: 'Bacon Crocante Extra', price: 4.5, isAvailable: true },
      { id: 'extra-2', name: 'Queijo Cheddar Fatiado', price: 3.5, isAvailable: true },
      { id: 'extra-3', name: 'Ovo Frito na Manteiga', price: 2.5, isAvailable: true },
      { id: 'extra-4', name: 'Maionese Especial da Casa', price: 2.0, isAvailable: true },
      { id: 'extra-5', name: 'Hambúrguer 100g Extra', price: 8.0, isAvailable: true },
    ],
    items: [
      {
        id: 'item-1',
        name: 'Smash Bacon Supremo',
        description:
          'Duplo blend 100g de costela angus, queijo cheddar inglês derretido, tiras de bacon crocante e maionese defumada no pão brioche selado na manteiga.',
        price: 36.9,
        category: 'cat-1',
        imageUrl:
          'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80',
        badge: 'Mais Vendido',
        isAvailable: true,
        allowExtras: true,
        allowedExtraIds: ['extra-1', 'extra-2', 'extra-3', 'extra-4', 'extra-5'],
      },
      {
        id: 'item-2',
        name: 'Truffle Gorgonzola Melt',
        description:
          'Blend 180g angus, fonduta cremosa de queijo gorgonzola, cebola caramelizada no melado e toque de azeite trufado.',
        price: 42.0,
        category: 'cat-1',
        imageUrl:
          'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&auto=format&fit=crop&q=80',
        badge: 'Chef Especial',
        isAvailable: true,
      },
      {
        id: 'item-3',
        name: 'Crispy Chicken Honey Mustard',
        description:
          'Sobrecoxa de frango empanada ultra crocante, alface americana, picles artesanal e molho honey mustard da casa.',
        price: 34.5,
        category: 'cat-1',
        imageUrl:
          'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=600&auto=format&fit=crop&q=80',
        badge: 'Novo',
        isAvailable: true,
      },
      {
        id: 'item-4',
        name: 'Batata Rústica com Alecrim & Páprica',
        description:
          'Batatas selecionadas crocantes por fora e macias por dentro, finalizadas com flor de sal, alecrim fresco e maionese de alho assado.',
        price: 24.5,
        category: 'cat-2',
        imageUrl:
          'https://images.unsplash.com/photo-1576107232684-1279f3908594?w=600&auto=format&fit=crop&q=80',
        badge: 'Mais Vendido',
        isAvailable: true,
      },
      {
        id: 'item-5',
        name: 'Dadinhos de Tapioca com Geleia de Pimenta',
        description:
          'Porção com 12 unidades de dadinhos de queijo coalho dourados, acompanhados de geleia artesanal de pimenta biquinho.',
        price: 28.9,
        category: 'cat-2',
        imageUrl:
          'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?w=600&auto=format&fit=crop&q=80',
        isAvailable: true,
      },
      {
        id: 'item-6',
        name: 'Milkshake de Pistache Trufado 400ml',
        description:
          'Sorvete artesanal de pistache italiano batido com calda de chocolate branco e farofa crocante de pistache tostado.',
        price: 24.9,
        category: 'cat-3',
        imageUrl:
          'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600&auto=format&fit=crop&q=80',
        badge: 'Imperdível',
        isAvailable: true,
      },
      {
        id: 'item-7',
        name: 'Soda Italiana de Frutas Vermelhas',
        description:
          'Água com gás super gelada, xarope artesanal de amora, framboesa e morango com folhas de hortelã fresca.',
        price: 16.0,
        category: 'cat-3',
        imageUrl:
          'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&auto=format&fit=crop&q=80',
        isAvailable: true,
      },
      {
        id: 'item-8',
        name: 'Petit Gâteau de Doce de Leite com Sorvete',
        description:
          'Bolinho quente de doce de leite argentino com casquinha crocante, servido com bola de sorvete de baunilha de Madagascar.',
        price: 26.9,
        category: 'cat-4',
        imageUrl:
          'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=600&auto=format&fit=crop&q=80',
        badge: 'Mais Vendido',
        isAvailable: true,
      },
      {
        id: 'item-9',
        name: 'Brownie Belga Meio Amargo com Calda Quente',
        description:
          'Brownie artesanal com nozes pecã, coberto com ganache de chocolate 70% e morangos frescos.',
        price: 22.5,
        category: 'cat-4',
        imageUrl:
          'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&auto=format&fit=crop&q=80',
        isAvailable: true,
      },
    ],
  };
}

export function createStarterCatalog(
  slug: string,
  title: string = 'Studio Criativo & Loja',
  whatsappNumber: string = '5511999998888',
  pixKey: string = 'pix@minhaloja.com.br'
): RestaurantMenu {
  return {
    id: slug,
    slug,
    mode: 'catalog',
    title,
    description:
      'Catálogo digital de produtos exclusivos: Impressões 3D personalizadas, Moda & Roupas, Artesanato feito à mão e Presentes especiais.',
    whatsappNumber,
    currency: 'R$',
    tableNumberPrompt: false,
    themeColor: '#10b981',
    themeMode: 'dark',
    coverImage: '/catalogo/cover-loja.jpg',
    address: 'São Paulo - SP',
    wifiInfo: '',
    pixKey,
    openingHours: 'Seg a Sáb • 09h às 19h',
    isOpen: true,
    deliveryFee: 0,
    allowDelivery: false,
    allowPickup: false,
    allowOnSite: false,
    acceptedPayments: slug === 'demo-catalogo' ? DEMO_PAYMENTS : [],
    productImagePosition: 'right',
    updatedAt: new Date().toISOString(),
    categories: [
      { id: 'cat-3d', name: '🖨️ Impressões 3D' },
      { id: 'cat-roupas', name: '👕 Roupas & Moda' },
      { id: 'cat-artesanato', name: '🧶 Artesanato & Decor' },
      { id: 'cat-presentes', name: '🕯️ Velas & Presentes' },
    ],
    items: [
      {
        id: 'cat-item-1',
        name: 'Luminária Lua Cheia 3D + Organizador',
        description:
          'Impressão 3D em PLA biodegradável de alta precisão com base em madeira natural e iluminação LED quente. Pode personalizar nome.',
        price: 89.9,
        category: 'cat-3d',
        imageUrl: '/catalogo/prod-3d.jpg',
        badge: 'Mais Vendido',
        isAvailable: true,
      },
      {
        id: 'cat-item-2',
        name: 'Suporte Geométrico 3D de Mesa',
        description:
          'Porta-canetas, celular ou controles impresso em 3D acabamento fosco grafite ou sob encomenda em várias cores.',
        price: 49.9,
        category: 'cat-3d',
        imageUrl: '/catalogo/prod-3d.jpg',
        badge: 'Sob Encomenda',
        isAvailable: true,
      },
      {
        id: 'cat-item-3',
        name: 'Camiseta Oversized Algodão Premium',
        description:
          'Malha pesada 100% algodão fio 30.1 penteado, modelagem streetwear confortável unissex. Tamanhos disponíveis: P, M, G e GG.',
        price: 119.9,
        category: 'cat-roupas',
        imageUrl: '/catalogo/prod-roupa.jpg',
        badge: 'Pronta Entrega',
        isAvailable: true,
      },
      {
        id: 'cat-item-4',
        name: 'Conjunto Vaso Cerâmica & Painel Macramê',
        description:
          'Peças exclusivas feitas 100% à mão em cerâmica terracota e algodão cru natural. Ideal para decorar sala, quarto ou escritório.',
        price: 135.0,
        category: 'cat-artesanato',
        imageUrl: '/catalogo/prod-artesanato.jpg',
        badge: 'Feito à Mão',
        isAvailable: true,
      },
      {
        id: 'cat-item-5',
        name: 'Vela Aromática Lavanda & Caixa Presente',
        description:
          'Cera vegetal ecológica em vidro âmbar com tampa de cortiça + caixa de madeira artesanal. Queima limpa de até 40 horas.',
        price: 68.0,
        category: 'cat-presentes',
        imageUrl: '/catalogo/prod-vela.jpg',
        badge: 'Exclusivo',
        isAvailable: true,
      },
    ],
  };
}

const DEMO_PLACEHOLDER_PHONES = new Set(['5511999998888', '11999998888']);
const DEMO_PLACEHOLDER_PIX = new Set([
  'pix@minhaloja.com.br',
  'pix@restaurante.com.br',
  'pix@seurestaurante.com.br',
  'financeiro@seurestaurante.com.br',
]);

export function createEmptyShowcase(
  slug: string,
  mode: 'menu' | 'catalog' = 'menu',
  title?: string,
  whatsappNumber?: string,
  pixKey?: string
): RestaurantMenu {
  const isCatalog = mode === 'catalog';
  const cleanPhone =
    whatsappNumber && !DEMO_PLACEHOLDER_PHONES.has(whatsappNumber.trim())
      ? whatsappNumber.trim()
      : '';
  const cleanPix =
    pixKey && !DEMO_PLACEHOLDER_PIX.has(pixKey.trim().toLowerCase())
      ? pixKey.trim()
      : '';

  return {
    id: slug,
    slug,
    mode: isCatalog ? 'catalog' : 'menu',
    title:
      title ||
      (isCatalog ? 'Meu Catálogo Digital' : 'Meu Cardápio Digital'),
    description: '',
    whatsappNumber: cleanPhone,
    currency: 'R$',
    tableNumberPrompt: !isCatalog,
    themeColor: isCatalog ? '#10b981' : '#16a34a',
    themeMode: 'dark',
    coverImage: isCatalog ? '/catalogo/cover-loja.jpg' : undefined,
    address: '',
    wifiInfo: '',
    pixKey: cleanPix,
    openingHours: '',
    isOpen: true,
    deliveryFee: 0,
    allowDelivery: !isCatalog,
    allowPickup: isCatalog,
    allowOnSite: !isCatalog,
    acceptedPayments: [],
    productImagePosition: 'right',
    updatedAt: new Date().toISOString(),
    categories: [
      {
        id: 'cat-1',
        name: isCatalog ? 'Produtos' : 'Cardápio Principal',
      },
    ],
    items: [],
  };
}

// Initial data: ONLY the public visitor demos (/cardapio/demo-restaurante and /catalogo/demo-catalogo). Zero fictional leads, payments, notifications or users.
const initialData: DatabaseSchema = {
  dynamicQRs: {
    'demo-restaurante': {
      id: 'qr-demo-visitante',
      slug: 'demo-restaurante',
      title: 'Smash & Grill Burger (Cardápio Demonstração Visitantes)',
      targetUrl: '/cardapio/demo-restaurante',
      type: 'menu',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      scansCount: 0,
      isPaid: true,
      linkedMenuId: 'demo-restaurante',
      qrConfig: {
        fgColor: '#0f172a',
        bgColor: '#ffffff',
        cornerColor: '#16a34a',
        dotStyle: 'rounded',
        frameStyle: 'table_tent',
        frameTopText: '📱 CARDÁPIO NA MESA',
        frameText: 'VER CARDÁPIO & PEDIR',
        frameColor: '#16a34a',
        frameTextColor: '#ffffff',
      },
    },
    'demo-catalogo': {
      id: 'qr-demo-catalogo',
      slug: 'demo-catalogo',
      title: 'Studio Criativo & Loja (Catálogo Demonstração Visitantes)',
      targetUrl: '/catalogo/demo-catalogo',
      type: 'catalog',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      scansCount: 0,
      isPaid: true,
      linkedMenuId: 'demo-catalogo',
      qrConfig: {
        fgColor: '#0f172a',
        bgColor: '#ffffff',
        cornerColor: '#10b981',
        dotStyle: 'rounded',
        frameStyle: 'table_tent',
        frameTopText: '🛍️ CATÁLOGO DIGITAL',
        frameText: 'VER PRODUTOS & PEDIR',
        frameColor: '#10b981',
        frameTextColor: '#ffffff',
      },
    },
  },
  menus: {
    'demo-restaurante': createStarterMenu(
      'demo-restaurante',
      'Smash & Grill Burger',
      '5511999998888',
      'financeiro@smashgrill.com.br'
    ),
    'demo-catalogo': createStarterCatalog(
      'demo-catalogo',
      'Studio Criativo & Loja',
      '5511999998888',
      'pix@studiocriativo.com.br'
    ),
  },
  payments: {},
  developerSettings: {
    developerName: 'Desenvolvedor Full-Stack & Especialista em IA',
    developerWhatsapp: '5511999998888',
    developerEmail: 'edvandonasicmentosilva@gmail.com',
    adminUsername: 'edvandonasicmentosilva@gmail.com',
    adminPassword: 'Edgatinho1982.',
    agencyHeadline:
      'Desenvolvemos Sites, IA de Atendimento 24h, Sistemas de Agendamento para Clínicas, Salões de Beleza, Barbearias e Restaurantes.',
    availableForProjects: true,
    mpPublicKey: 'APP_USR-8b245dbb-b6c0-4335-b46a-ae016ea5071d',
    mpAccessToken:
      'APP_USR-4000171423020297-110821-0d5a69a11b676b64931811de85b054a0-244576316',
    mpAffiliatePointUrl: 'https://www.mercadopago.com.br/point',
    proPriceReais: 25.9,
    ntfyTopic: 'spotqr-edvan-alertas-1982',
  },
  developerLeads: {},
  developerNotifications: {},
  users: {},
  orders: {},
  referralConversions: {},
  affiliatePayouts: {},
};

export function isLegacyDemoUser(u?: ClientUser | null): boolean {
  if (!u) return false;
  const email = (u.email || '').trim().toLowerCase();
  return (
    u.id === 'user-demo' ||
    u.id.startsWith('user-demo-') ||
    [
      'demo@spotqr.com.br',
      'demo@spotqr.pro',
      'cliente@demo.com',
      'demo@restaurante.com.br',
    ].includes(email)
  );
}

function scrubLegacyDemoUsers(users?: Record<string, ClientUser>): boolean {
  if (!users) return false;
  let removed = false;
  for (const uid of Object.keys(users)) {
    if (isLegacyDemoUser(users[uid]) || uid === 'user-demo' || uid.startsWith('user-demo-')) {
      delete users[uid];
      removed = true;
    }
  }
  return removed;
}

function ensureDb(): DatabaseSchema {
  try {
    let raw = '';
    const isVercel = Boolean(process.env.VERCEL);

    if (isVercel && fs.existsSync(TMP_DB_FILE)) {
      raw = fs.readFileSync(TMP_DB_FILE, 'utf-8');
    } else if (fs.existsSync(DB_FILE)) {
      raw = fs.readFileSync(DB_FILE, 'utf-8');
    } else if (globalThis.__spotqrDbMemory) {
      return globalThis.__spotqrDbMemory;
    } else {
      saveDb(initialData);
      return initialData;
    }

    const parsed: DatabaseSchema = JSON.parse(raw);

    let modified = false;

    // Ensure demo-restaurante and demo-catalogo always exist cleanly for visitors
    if (
      parsed.menus['demo-restaurante'] &&
      parsed.menus['demo-restaurante'].items.length < 6
    ) {
      parsed.menus['demo-restaurante'] = createStarterMenu(
        'demo-restaurante',
        'Smash & Grill Burger',
        '5511999998888',
        'financeiro@smashgrill.com.br'
      );
      modified = true;
    }

    if (
      !parsed.menus['demo-catalogo'] ||
      parsed.menus['demo-catalogo'].address ===
        'Envio para todo o Brasil • Retirada no Ateliê'
    ) {
      parsed.menus['demo-catalogo'] = createStarterCatalog(
        'demo-catalogo',
        'Studio Criativo & Loja',
        '5511999998888',
        'pix@studiocriativo.com.br'
      );
      modified = true;
    }

    if (!parsed.dynamicQRs['demo-catalogo']) {
      parsed.dynamicQRs['demo-catalogo'] = initialData.dynamicQRs['demo-catalogo'];
      modified = true;
    }

    if (!parsed.developerSettings) {
      parsed.developerSettings = initialData.developerSettings;
      modified = true;
    }

    if (!parsed.developerLeads) {
      parsed.developerLeads = {};
      modified = true;
    } else {
      // Permanently purge any legacy demo leads if cached in /tmp
      for (const demoId of ['lead-demo-1', 'lead-demo-2', 'lead-demo-3']) {
        if (parsed.developerLeads[demoId]) {
          delete parsed.developerLeads[demoId];
          modified = true;
        }
      }
    }

    if (!parsed.developerNotifications) {
      parsed.developerNotifications = {};
      modified = true;
    } else {
      for (const demoNotifId of [
        'notif-demo-1',
        'notif-demo-2',
        'notif-demo-3',
      ]) {
        if (parsed.developerNotifications[demoNotifId]) {
          delete parsed.developerNotifications[demoNotifId];
          modified = true;
        }
      }
    }

    if (!parsed.users) {
      parsed.users = {};
      modified = true;
    } else if (scrubLegacyDemoUsers(parsed.users)) {
      modified = true;
    }

    if (!parsed.vouchers) {
      parsed.vouchers = {};
      modified = true;
    }

    if (!parsed.slugRedirects) {
      parsed.slugRedirects = {};
      modified = true;
    }

    if (!parsed.passwordResets) {
      parsed.passwordResets = {};
      modified = true;
    }

    if (!parsed.orders) {
      parsed.orders = {};
      modified = true;
    }

    if (!parsed.referralConversions) {
      parsed.referralConversions = {};
      modified = true;
    }

    if (!parsed.affiliatePayouts) {
      parsed.affiliatePayouts = {};
      modified = true;
    }

    if (!parsed.linktrees) {
      parsed.linktrees = {};
      modified = true;
    }

    if (!parsed.linktreeSlugIndex) {
      parsed.linktreeSlugIndex = {};
      modified = true;
    }

    if (modified) {
      saveDb(parsed);
    }

    globalThis.__spotqrDbMemory = parsed;
    return parsed;
  } catch (err) {
    console.error('Error reading database file:', err);
    return globalThis.__spotqrDbMemory || initialData;
  }
}

function saveDb(data: DatabaseSchema): void {
  globalThis.__spotqrDbMemory = data;
  const serialized = JSON.stringify(data, null, 2);
  try {
    if (process.env.VERCEL) {
      fs.writeFileSync(TMP_DB_FILE, serialized, 'utf-8');
      return;
    }
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, serialized, 'utf-8');
  } catch {
    try {
      fs.writeFileSync(TMP_DB_FILE, serialized, 'utf-8');
    } catch {
      // Kept in globalThis.__spotqrDbMemory
    }
  }
}

// PERSISTENCE LAYER: VERCEl KV / UPSTASH REDIS REST SYNC (NO EXTRA NPM PACKAGES NEEDED)
export type CloudSliceKey =
  | 'users'
  | 'qrs'
  | 'payments'
  | 'redirects'
  | 'leads'
  | 'notifications'
  | 'settings'
  | 'vouchers'
  | 'resets'
  | 'orders'
  | 'conversions'
  | 'payouts';

const CLOUD_KEYS: CloudSliceKey[] = [
  'users',
  'qrs',
  'payments',
  'leads',
  'notifications',
  'settings',
  'vouchers',
  'redirects',
  'resets',
  'orders',
  'conversions',
  'payouts',
];

function getCloudKVConfig(): { url: string; token: string } | null {
  const directUrl = (
    process.env.KV_REST_API_URL ||
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.REDIS_REST_API_URL ||
    ''
  ).trim();
  const directToken = (
    process.env.KV_REST_API_TOKEN ||
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.REDIS_REST_API_TOKEN ||
    ''
  ).trim();
  if (directUrl && directToken) {
    return { url: directUrl.replace(/\/+$/, ''), token: directToken };
  }

  // Auto-detect custom-prefixed Vercel Storage / Upstash REST variables (e.g., SPOTQR_KV_REST_API_URL)
  for (const key of Object.keys(process.env)) {
    const match = key.match(/^([A-Z0-9_]+?)_(REST_API_URL)$/);
    if (!match) continue;
    const urlVal = (process.env[key] || '').trim();
    const tokenKey = `${match[1]}_REST_API_TOKEN`;
    const tokenVal = (process.env[tokenKey] || '').trim();
    if (urlVal && tokenVal) {
      return { url: urlVal.replace(/\/+$/, ''), token: tokenVal };
    }
  }

  return null;
}

export function isCloudPersistenceConfigured(): boolean {
  return Boolean(getCloudKVConfig());
}

async function kvRequestWithStatus(
  command: unknown[]
): Promise<{ ok: boolean; result: any; errorCode?: string }> {
  const cfg = getCloudKVConfig();
  if (!cfg) return { ok: false, result: null, errorCode: 'missing_env' };

  const retryDelaysMs = [180, 400, 800, 1400];
  const maxAttempts = retryDelaysMs.length + 1;
  let lastErrorCode = 'unknown';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const fetchOpts: RequestInit = {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(command),
        cache: 'no-store',
      };
      if (
        typeof AbortSignal !== 'undefined' &&
        typeof AbortSignal.timeout === 'function'
      ) {
        fetchOpts.signal = AbortSignal.timeout(4500);
      }

      const res = await fetch(cfg.url, fetchOpts);
      if (res.ok) {
        const data = await res.json();
        return { ok: true, result: data?.result ?? null };
      }

      lastErrorCode = `http_${res.status}`;
      const retryable = res.status === 429 || res.status >= 500;
      if (!retryable || attempt === maxAttempts) {
        console.error('[SpotQR Cloud KV] HTTP error:', res.status);
        return { ok: false, result: null, errorCode: lastErrorCode };
      }
    } catch (err: any) {
      lastErrorCode =
        err?.name === 'TimeoutError' || err?.name === 'AbortError'
          ? 'timeout'
          : 'network';
      if (attempt === maxAttempts) {
        console.error('[SpotQR Cloud KV] Network error:', err);
        return { ok: false, result: null, errorCode: lastErrorCode };
      }
    }
    await new Promise((r) => setTimeout(r, retryDelaysMs[attempt - 1] || 500));
  }

  return { ok: false, result: null, errorCode: lastErrorCode };
}

async function kvRequest(command: unknown[]): Promise<any> {
  const res = await kvRequestWithStatus(command);
  return res.result;
}

export async function syncDbFromCloud(): Promise<void> {
  if (!getCloudKVConfig()) return;
  const db = ensureDb();
  const results = await kvRequest([
    'MGET',
    ...CLOUD_KEYS.map((k) => `spotqr:${k}`),
  ]);
  if (!Array.isArray(results)) return;

  let changed = false;
  const parseSlice = <T,>(raw: unknown): T | null => {
    if (typeof raw !== 'string' || !raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  };

  const cloudUsers = parseSlice<Record<string, ClientUser>>(results[0]);
  if (cloudUsers) {
    const nextUsers: Record<string, ClientUser> = { ...cloudUsers };
    const deletedUsers = globalThis.__spotqrDeletedUserIds;
    if (deletedUsers && deletedUsers.size > 0) {
      for (const delId of Array.from(deletedUsers)) {
        delete nextUsers[delId];
      }
    }
    const deletedEmails = globalThis.__spotqrDeletedUserEmails;
    if (deletedEmails && deletedEmails.size > 0) {
      for (const [uid, candidate] of Object.entries(nextUsers)) {
        if (deletedEmails.has((candidate.email || '').trim().toLowerCase())) {
          delete nextUsers[uid];
        }
      }
    }
    scrubLegacyDemoUsers(nextUsers);
    db.users = nextUsers;
    changed = true;
  }

  const cloudQRs = parseSlice<Record<string, DynamicQRRecord>>(results[1]);
  if (cloudQRs) {
    db.dynamicQRs = {
      'demo-restaurante': initialData.dynamicQRs['demo-restaurante'],
      'demo-catalogo': initialData.dynamicQRs['demo-catalogo'],
      ...cloudQRs,
    };
    changed = true;
  }

  const cloudPayments = parseSlice<Record<string, PaymentRecord>>(results[2]);
  if (cloudPayments) {
    db.payments = cloudPayments;
    changed = true;
  }

  const cloudLeads = parseSlice<Record<string, DeveloperLead>>(results[3]);
  if (cloudLeads) {
    db.developerLeads = cloudLeads;
    changed = true;
  }

  const cloudNotifs = parseSlice<Record<string, DeveloperNotification>>(
    results[4]
  );
  if (cloudNotifs) {
    db.developerNotifications = cloudNotifs;
    changed = true;
  }

  const cloudSettings = parseSlice<DeveloperSettings>(results[5]);
  if (cloudSettings) {
    db.developerSettings = {
      ...initialData.developerSettings,
      ...cloudSettings,
    };
    changed = true;
  }

  const cloudVouchers = parseSlice<Record<string, ProVoucher>>(results[6]);
  if (cloudVouchers) {
    db.vouchers = cloudVouchers;
    changed = true;
  }

  const cloudRedirects = parseSlice<Record<string, string>>(results[7]);
  if (cloudRedirects) {
    db.slugRedirects = cloudRedirects;
    changed = true;
  }

  const cloudResets = parseSlice<Record<string, PasswordResetRequest>>(
    results[8]
  );
  if (cloudResets) {
    db.passwordResets = cloudResets;
    changed = true;
  }

  const cloudOrders = parseSlice<Record<string, StoreOrder>>(results[9]);
  if (cloudOrders) {
    db.orders = { ...cloudOrders };
    changed = true;
  }

  const cloudConversions = parseSlice<Record<string, ReferralConversion>>(
    results[10]
  );
  if (cloudConversions) {
    db.referralConversions = { ...cloudConversions, ...(db.referralConversions || {}) };
    changed = true;
  }

  const cloudPayouts = parseSlice<Record<string, AffiliatePayout>>(
    results[11]
  );
  if (cloudPayouts) {
    db.affiliatePayouts = { ...cloudPayouts, ...(db.affiliatePayouts || {}) };
    changed = true;
  }

  if (changed) {
    saveDb(db);
  }
}

export async function syncMenuFromCloud(slug: string): Promise<void> {
  if (!slug || !getCloudKVConfig()) return;
  const raw = await kvRequest(['GET', `spotqr:menu:${slug}`]);
  if (typeof raw !== 'string' || !raw) return;
  try {
    const parsedMenu: RestaurantMenu = JSON.parse(raw);
    const db = ensureDb();
    db.menus[slug] = parsedMenu;
    saveDb(db);
  } catch {
    // Ignore malformed cloud menu
  }
}

export async function persistSliceToCloud(slice: CloudSliceKey): Promise<void> {
  if (!getCloudKVConfig()) return;
  const db = ensureDb();

  if (slice === 'users') {
    const rawCloud = await kvRequest(['GET', 'spotqr:users']);
    let cloudUsers: Record<string, ClientUser> = {};
    if (typeof rawCloud === 'string' && rawCloud) {
      try {
        cloudUsers = JSON.parse(rawCloud);
      } catch {
        cloudUsers = {};
      }
    }
    const deletedUsers = globalThis.__spotqrDeletedUserIds;
    if (deletedUsers && deletedUsers.size > 0) {
      for (const delId of Array.from(deletedUsers)) {
        delete cloudUsers[delId];
        if (db.users) delete db.users[delId];
      }
    }
    const deletedEmails = globalThis.__spotqrDeletedUserEmails;
    if (deletedEmails && deletedEmails.size > 0) {
      for (const [uid, candidate] of Object.entries(cloudUsers)) {
        if (deletedEmails.has((candidate.email || '').trim().toLowerCase())) {
          delete cloudUsers[uid];
        }
      }
      if (db.users) {
        for (const [uid, candidate] of Object.entries(db.users)) {
          if (deletedEmails.has((candidate.email || '').trim().toLowerCase())) {
            delete db.users[uid];
          }
        }
      }
    }
    const merged: Record<string, ClientUser> = {
      ...cloudUsers,
      ...(db.users || {}),
    };
    for (const uid of Object.keys(cloudUsers)) {
      if (cloudUsers[uid]?.passwordHash && !merged[uid]?.passwordHash) {
        merged[uid] = cloudUsers[uid];
      }
    }
    scrubLegacyDemoUsers(merged);
    db.users = merged;
    saveDb(db);
    await kvRequest(['SET', 'spotqr:users', JSON.stringify(merged)]);
    if (deletedUsers && deletedUsers.size > 0) {
      deletedUsers.clear();
    }
    if (deletedEmails && deletedEmails.size > 0) {
      deletedEmails.clear();
    }
    return;
  }

  if (slice === 'qrs') {
    const rawCloud = await kvRequest(['GET', 'spotqr:qrs']);
    let cloudQRs: Record<string, DynamicQRRecord> = {};
    if (typeof rawCloud === 'string' && rawCloud) {
      try {
        cloudQRs = JSON.parse(rawCloud);
      } catch {
        cloudQRs = {};
      }
    }
    const deletedSet = globalThis.__spotqrDeletedQRSlugs;
    if (deletedSet && deletedSet.size > 0) {
      for (const delSlug of Array.from(deletedSet)) {
        delete cloudQRs[delSlug];
      }
      deletedSet.clear();
    }
    const merged = {
      ...cloudQRs,
      ...(db.dynamicQRs || {}),
    };
    db.dynamicQRs = merged;
    saveDb(db);
    await kvRequest(['SET', 'spotqr:qrs', JSON.stringify(merged)]);
    return;
  }

  const map: Record<CloudSliceKey, unknown> = {
    users: db.users || {},
    qrs: db.dynamicQRs || {},
    payments: db.payments || {},
    redirects: db.slugRedirects || {},
    leads: db.developerLeads || {},
    notifications: db.developerNotifications || {},
    settings: db.developerSettings || initialData.developerSettings,
    vouchers: db.vouchers || {},
    resets: db.passwordResets || {},
    orders: db.orders || {},
    conversions: db.referralConversions || {},
    payouts: db.affiliatePayouts || {},
  };
  await kvRequest(['SET', `spotqr:${slice}`, JSON.stringify(map[slice])]);
}

export async function persistMenuToCloud(menu: RestaurantMenu): Promise<void> {
  if (!menu?.slug || !getCloudKVConfig()) return;
  await kvRequest(['SET', `spotqr:menu:${menu.slug}`, JSON.stringify(menu)]);
}

export async function deleteCloudMenu(slug: string): Promise<void> {
  if (!slug || !getCloudKVConfig()) return;
  await kvRequest(['DEL', `spotqr:menu:${slug}`]);
}

declare global {
  // eslint-disable-next-line no-var
  var __spotqrPendingMenuMoves: Array<{ from: string; to: string }> | undefined;
  // eslint-disable-next-line no-var
  var __spotqrDeletedQRSlugs: Set<string> | undefined;
  // eslint-disable-next-line no-var
  var __spotqrDeletedUserIds: Set<string> | undefined;
  // eslint-disable-next-line no-var
  var __spotqrDeletedUserEmails: Set<string> | undefined;
}

function markDeletedQRSlug(slug: string) {
  if (!slug) return;
  if (!globalThis.__spotqrDeletedQRSlugs) {
    globalThis.__spotqrDeletedQRSlugs = new Set<string>();
  }
  globalThis.__spotqrDeletedQRSlugs.add(slug);
}

function markDeletedUserId(userId: string) {
  if (!userId) return;
  if (!globalThis.__spotqrDeletedUserIds) {
    globalThis.__spotqrDeletedUserIds = new Set<string>();
  }
  globalThis.__spotqrDeletedUserIds.add(userId);
}

function markDeletedUserEmail(email: string) {
  const clean = (email || '').trim().toLowerCase();
  if (!clean) return;
  if (!globalThis.__spotqrDeletedUserEmails) {
    globalThis.__spotqrDeletedUserEmails = new Set<string>();
  }
  globalThis.__spotqrDeletedUserEmails.add(clean);
}

function queueCloudMenuMove(from: string, to: string) {
  if (!from || !to || from === to) return;
  const list = globalThis.__spotqrPendingMenuMoves || [];
  list.push({ from, to });
  globalThis.__spotqrPendingMenuMoves = list;
}

export async function reconcileCloudSlugMigrations(): Promise<void> {
  const list = globalThis.__spotqrPendingMenuMoves || [];
  if (list.length === 0) return;
  globalThis.__spotqrPendingMenuMoves = [];
  const db = ensureDb();
  for (const { from, to } of list) {
    if (!db.menus[to]) {
      await syncMenuFromCloud(from);
      const loaded = db.menus[from];
      if (loaded) {
        db.menus[to] = {
          ...loaded,
          id: to,
          slug: to,
          updatedAt: new Date().toISOString(),
        };
        delete db.menus[from];
        saveDb(db);
      }
    }
    if (db.menus[to]) {
      await persistMenuToCloud(db.menus[to]);
    }
    await deleteCloudMenu(from);

    db.linktrees = db.linktrees || {};
    db.linktreeSlugIndex = db.linktreeSlugIndex || {};
    let indexChanged = false;
    if (!db.linktrees[to]) {
      await syncLinktreeFromCloud(from);
      const loadedLt = db.linktrees[from];
      if (loadedLt) {
        const keepCustomBioSlug =
          loadedLt.slug && loadedLt.slug !== from ? loadedLt.slug : to;
        db.linktrees[to] = {
          ...loadedLt,
          slug: keepCustomBioSlug,
          storeSlug: to,
          updatedAt: new Date().toISOString(),
        };
        if (keepCustomBioSlug !== to) {
          db.linktreeSlugIndex[keepCustomBioSlug] = to;
          indexChanged = true;
        }
        delete db.linktrees[from];
        saveDb(db);
      }
    }
    if (db.linktrees[to]) {
      await persistLinktreeToCloud(db.linktrees[to]);
    }
    if (indexChanged) {
      await persistLinktreeSlugIndexToCloud();
    }
    if (getCloudKVConfig()) {
      await kvRequest(['DEL', `spotqr:linktree:${from}`]);
    }
  }
  await Promise.all([
    persistSliceToCloud('qrs'),
    persistSliceToCloud('redirects'),
  ]);
}

function assignUniqueStoreCode(
  db: DatabaseSchema,
  record: DynamicQRRecord
): string {
  if (record.storeCode && /^\d+$/.test(record.storeCode)) {
    return record.storeCode;
  }
  const used = new Set(
    Object.values(db.dynamicQRs || {})
      .map((q) => q.storeCode)
      .filter(Boolean)
  );
  let candidate = computeStableStoreCode(record);
  while (used.has(candidate)) {
    candidate = String(100000 + Math.floor(Math.random() * 900000));
  }
  return candidate;
}

function moveShowcaseSlugInDb(
  db: DatabaseSchema,
  fromSlug: string,
  toSlug: string,
  nowIso: string
) {
  const existingQR = db.dynamicQRs[fromSlug];
  if (!existingQR || fromSlug === toSlug) return;

  const isCatalog = existingQR.type === 'catalog';
  const expectedPrefix = isCatalog ? `/catalogo/${fromSlug}` : `/cardapio/${fromSlug}`;
  const altPrefix = isCatalog ? `/cardapio/${fromSlug}` : `/catalogo/${fromSlug}`;
  let nextTargetUrl = existingQR.targetUrl;
  if (
    !nextTargetUrl ||
    nextTargetUrl === expectedPrefix ||
    nextTargetUrl === altPrefix ||
    nextTargetUrl.endsWith(`/${fromSlug}`)
  ) {
    nextTargetUrl = `/${isCatalog ? 'catalogo' : 'cardapio'}/${toSlug}`;
  }

  delete db.dynamicQRs[fromSlug];
  markDeletedQRSlug(fromSlug);
  if (globalThis.__spotqrDeletedQRSlugs) {
    globalThis.__spotqrDeletedQRSlugs.delete(toSlug);
  }

  const movedQR: DynamicQRRecord = {
    ...existingQR,
    slug: toSlug,
    targetUrl: nextTargetUrl,
    linkedMenuId: toSlug,
    updatedAt: nowIso,
  };
  db.dynamicQRs[toSlug] = movedQR;

  // Move menu in memory if present
  const existingMenu = db.menus[fromSlug];
  if (existingMenu) {
    delete db.menus[fromSlug];
    db.menus[toSlug] = {
      ...existingMenu,
      id: toSlug,
      slug: toSlug,
      originalSlug: existingQR.originalSlug || existingMenu.originalSlug,
      updatedAt: nowIso,
    };
  }
  queueCloudMenuMove(fromSlug, toSlug);
}

/**
 * Reverts an expired/unrenewed PRO store back to Free:
 * - Clears isPaid / proExpiresAt / proGrantType
 * - Blocks PRO features automatically (ads back, coverVideo hidden -> static coverImage)
 * - If a custom friendly link was configured while PRO, reverts slug back to originalSlug
 */
export function applyFreeDowngradeInDb(
  db: DatabaseSchema,
  qr: DynamicQRRecord,
  nowMs: number = Date.now(),
  markSuspendedFree: boolean = false
): DynamicQRRecord {
  const nowIso = new Date(nowMs).toISOString();
  const currentSlug = qr.slug;

  qr.isPaid = false;
  qr.proExpiresAt = null;
  qr.proGrantType = undefined;
  qr.proGrantedHours = undefined;
  qr.proVoucherCode = undefined;
  qr.hadProExpired = true;
  qr.updatedAt = nowIso;

  if (qr.autoRenew) {
    qr.autoRenew = {
      ...qr.autoRenew,
      enabled: false,
      status: markSuspendedFree ? 'suspended_free' : qr.autoRenew.status,
      graceStartedAt: null,
      graceEndsAt: null,
    };
  }

  // Revert custom friendly PRO slug back to previous originalSlug
  if (qr.originalSlug && qr.originalSlug !== currentSlug) {
    const original = qr.originalSlug;
    qr.customSlug = undefined;
    if (db.slugRedirects) {
      delete db.slugRedirects[original];
    }
    db.dynamicQRs[currentSlug] = qr;
    moveShowcaseSlugInDb(db, currentSlug, original, nowIso);
    return db.dynamicQRs[original];
  }

  db.dynamicQRs[currentSlug] = qr;
  return qr;
}

export function resolveEffectiveSlug(slug: string): string {
  const db = ensureDb();
  if (db.dynamicQRs[slug]) return slug;
  const redirected = db.slugRedirects?.[slug];
  if (redirected && db.dynamicQRs[redirected]) {
    return redirected;
  }
  return slug;
}

export function isFriendlySlugAvailable(
  rawCandidate: string,
  currentStoreSlug?: string
): { available: boolean; normalized: string; reason?: string } {
  const normalized = normalizeFriendlySlug(rawCandidate);
  const check = isValidFriendlySlugFormat(normalized);
  if (!check.valid) {
    return { available: false, normalized, reason: check.reason };
  }
  if (currentStoreSlug && normalized === currentStoreSlug) {
    return { available: true, normalized };
  }

  const db = ensureDb();
  if (db.dynamicQRs[normalized]) {
    return {
      available: false,
      normalized,
      reason: 'Este link já está em uso por outro usuário. Escolha outra opção.',
    };
  }

  for (const qr of Object.values(db.dynamicQRs || {})) {
    if (qr.slug === currentStoreSlug) continue;
    if (qr.originalSlug === normalized || qr.customSlug === normalized) {
      return {
        available: false,
        normalized,
        reason: 'Este link está reservado por outra loja.',
      };
    }
  }

  const redirectOwner = db.slugRedirects?.[normalized];
  if (redirectOwner && redirectOwner !== currentStoreSlug) {
    return {
      available: false,
      normalized,
      reason: 'Este link já pertence a outra loja ativa.',
    };
  }

  return { available: true, normalized };
}

export function updateFriendlySlugForQR(
  currentSlug: string,
  requestedNewSlug: string
): { ok: boolean; error?: string; qr?: DynamicQRRecord; previousSlug?: string } {
  expireDueQRsIfAny();
  const db = ensureDb();
  const qr = db.dynamicQRs[currentSlug];
  if (!qr) {
    return { ok: false, error: 'Loja / QR Code não encontrado.' };
  }
  if (!isProStillValid(qr)) {
    return {
      ok: false,
      error: 'A personalização de link amigável é exclusiva do Plano PRO.',
    };
  }

  const availability = isFriendlySlugAvailable(requestedNewSlug, currentSlug);
  if (!availability.available) {
    return {
      ok: false,
      error: availability.reason || 'Este link não está disponível.',
    };
  }

  const nextSlug = availability.normalized;
  if (nextSlug === currentSlug) {
    return { ok: true, qr, previousSlug: currentSlug };
  }

  const nowIso = new Date().toISOString();
  const originalSlug = qr.originalSlug || currentSlug;
  qr.originalSlug = originalSlug;
  qr.customSlug = nextSlug;
  if (!db.slugRedirects) db.slugRedirects = {};
  // Keep previous free URL redirecting seamlessly to the new PRO friendly URL while PRO is active
  if (originalSlug !== nextSlug) {
    db.slugRedirects[originalSlug] = nextSlug;
  }
  if (currentSlug !== originalSlug) {
    delete db.slugRedirects[currentSlug];
  }

  db.dynamicQRs[currentSlug] = qr;
  moveShowcaseSlugInDb(db, currentSlug, nextSlug, nowIso);
  saveDb(db);

  return {
    ok: true,
    qr: db.dynamicQRs[nextSlug],
    previousSlug: currentSlug,
  };
}

/**
 * Finds all non-demo dynamic QRs belonging to a client account (by ownerId or ownerEmail).
 */
function findOwnerStoresInDb(
  db: DatabaseSchema,
  ownerId?: string,
  ownerEmail?: string
): DynamicQRRecord[] {
  const normEmail = (ownerEmail || '').trim().toLowerCase();
  const cleanOwnerId = (ownerId || '').trim();
  const useId = cleanOwnerId && cleanOwnerId !== 'admin';
  if (!useId && !normEmail) return [];

  return Object.values(db.dynamicQRs || {}).filter((qr) => {
    if (!qr || qr.slug === 'demo-restaurante' || qr.slug === 'demo-catalogo') {
      return false;
    }
    const matchId = Boolean(useId && qr.ownerId && qr.ownerId === cleanOwnerId);
    const matchEmail = Boolean(
      normEmail && qr.ownerEmail && qr.ownerEmail.toLowerCase() === normEmail
    );
    return matchId || matchEmail;
  });
}

export interface AccountProEntitlement {
  isPaid: boolean;
  proGrantType?: DynamicQRRecord['proGrantType'];
  proExpiresAt?: string | null;
  proGrantedAt?: string;
  proGrantedHours?: number;
  proVoucherCode?: string;
}

function pickStrongestProEntitlementInDb(
  db: DatabaseSchema,
  ownerId?: string,
  ownerEmail?: string,
  nowMs: number = Date.now()
): AccountProEntitlement {
  const stores = findOwnerStoresInDb(db, ownerId, ownerEmail);
  let best: DynamicQRRecord | null = null;
  let bestScore = -1;

  for (const s of stores) {
    if (!isProStillValid(s, nowMs)) continue;
    const expMs = s.proExpiresAt
      ? new Date(s.proExpiresAt).getTime()
      : Number.POSITIVE_INFINITY;
    const score = Number.isFinite(expMs) ? expMs : Number.POSITIVE_INFINITY;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }

  if (best) {
    return {
      isPaid: true,
      proGrantType: best.proGrantType,
      proExpiresAt: best.proExpiresAt ?? null,
      proGrantedAt: best.proGrantedAt,
      proGrantedHours: best.proGrantedHours,
      proVoucherCode: best.proVoucherCode,
    };
  }

  const normEmail = (ownerEmail || '').trim().toLowerCase();
  const user =
    (ownerId && ownerId !== 'admin' && db.users?.[ownerId]) ||
    (normEmail
      ? Object.values(db.users || {}).find(
          (u) => u.email.toLowerCase() === normEmail
        )
      : undefined);
  if (user?.proCreditExpiresAt) {
    const expMs = new Date(user.proCreditExpiresAt).getTime();
    if (Number.isFinite(expMs) && nowMs < expMs) {
      return {
        isPaid: true,
        proGrantType: 'voucher',
        proExpiresAt: user.proCreditExpiresAt,
        proVoucherCode: user.proCreditVoucherCode,
      };
    }
  }

  return { isPaid: false };
}

export function syncAccountProForOwnerInDb(
  db: DatabaseSchema,
  ownerId?: string,
  ownerEmail?: string,
  nowMs: number = Date.now()
): boolean {
  const entitlement = pickStrongestProEntitlementInDb(
    db,
    ownerId,
    ownerEmail,
    nowMs
  );
  if (!entitlement.isPaid) return false;

  let changed = false;
  const siblings = findOwnerStoresInDb(db, ownerId, ownerEmail);
  const nowIso = new Date(nowMs).toISOString();

  for (const qr of siblings) {
    const needsUpgrade =
      !isProStillValid(qr, nowMs) ||
      (entitlement.proExpiresAt === null && qr.proExpiresAt !== null);
    if (needsUpgrade) {
      qr.isPaid = true;
      qr.hadProExpired = false;
      qr.proGrantType = entitlement.proGrantType;
      qr.proExpiresAt = entitlement.proExpiresAt ?? null;
      if (entitlement.proGrantedAt) qr.proGrantedAt = entitlement.proGrantedAt;
      qr.proGrantedHours = entitlement.proGrantedHours;
      if (entitlement.proVoucherCode) {
        qr.proVoucherCode = entitlement.proVoucherCode;
      }
      qr.updatedAt = qr.updatedAt || nowIso;
      db.dynamicQRs[qr.slug] = qr;
      changed = true;
    }
  }
  return changed;
}

export function resolveAccountProEntitlement(
  ownerId?: string,
  ownerEmail?: string
): AccountProEntitlement {
  const db = ensureDb();
  return pickStrongestProEntitlementInDb(db, ownerId, ownerEmail, Date.now());
}

/**
 * Checks all non-demo QRs and automatically reverts expired temporary/voucher PRO plans back to Free.
 * Also ensures any client with an active PRO subscription has that PRO inherited across all of their stores.
 * Returns true if any record changed so callers can persist updated QR state to cloud.
 */
export function expireDueQRsIfAny(nowMs: number = Date.now()): boolean {
  const db = ensureDb();
  let changed = false;

  for (const slug of Object.keys(db.dynamicQRs || {})) {
    const qr = db.dynamicQRs[slug];
    if (!qr) continue;
    if (slug === 'demo-restaurante' || slug === 'demo-catalogo') continue;

    if (!qr.storeCode) {
      qr.storeCode = assignUniqueStoreCode(db, qr);
      changed = true;
    }

    if (qr.isPaid && !isProStillValid(qr, nowMs)) {
      applyFreeDowngradeInDb(db, qr, nowMs, Boolean(qr.autoRenew?.enabled));
      changed = true;
    }
  }

  // Also clear expired pre-store voucher credit on client users
  for (const uid of Object.keys(db.users || {})) {
    const user = db.users?.[uid];
    if (user?.proCreditExpiresAt) {
      const exp = new Date(user.proCreditExpiresAt).getTime();
      if (Number.isFinite(exp) && nowMs >= exp) {
        user.proCreditExpiresAt = null;
        user.proCreditVoucherCode = undefined;
        user.proCreditDays = undefined;
        changed = true;
      }
    }
  }

  // Ensure every owner with an active PRO plan inherits PRO on all of their created catalogs/menus
  for (const qr of Object.values(db.dynamicQRs || {})) {
    if (!qr || qr.slug === 'demo-restaurante' || qr.slug === 'demo-catalogo') continue;
    if (isProStillValid(qr, nowMs) && (qr.ownerId || qr.ownerEmail)) {
      if (syncAccountProForOwnerInDb(db, qr.ownerId, qr.ownerEmail, nowMs)) {
        changed = true;
      }
    }
  }

  if (changed) {
    saveDb(db);
  }
  return changed;
}

// DYNAMIC QR CRUD
export function getDynamicQRBySlug(slug: string): DynamicQRRecord | null {
  const db = ensureDb();
  return db.dynamicQRs[slug] || null;
}

export function getAllDynamicQRs(): DynamicQRRecord[] {
  const db = ensureDb();
  return Object.values(db.dynamicQRs);
}

export function saveDynamicQR(record: DynamicQRRecord): void {
  const db = ensureDb();
  if (!record.storeCode && record.slug !== 'demo-restaurante' && record.slug !== 'demo-catalogo') {
    record.storeCode = assignUniqueStoreCode(db, record);
  }
  if (
    record.slug !== 'demo-restaurante' &&
    record.slug !== 'demo-catalogo' &&
    !isProStillValid(record) &&
    (record.ownerId || record.ownerEmail)
  ) {
    const accountPro = pickStrongestProEntitlementInDb(
      db,
      record.ownerId,
      record.ownerEmail,
      Date.now()
    );
    if (accountPro.isPaid) {
      record.isPaid = true;
      record.hadProExpired = false;
      record.proGrantType = accountPro.proGrantType;
      record.proExpiresAt = accountPro.proExpiresAt ?? null;
      if (accountPro.proGrantedAt) record.proGrantedAt = accountPro.proGrantedAt;
      record.proGrantedHours = accountPro.proGrantedHours;
      if (accountPro.proVoucherCode) {
        record.proVoucherCode = accountPro.proVoucherCode;
      }
    }
  }
  db.dynamicQRs[record.slug] = record;

  // If this QR is of type 'menu' or 'catalog' and no menu/catalog exists for this slug yet, auto-create!
  if ((record.type === 'menu' || record.type === 'catalog') && !db.menus[record.slug]) {
    if (record.slug === 'demo-catalogo') {
      db.menus[record.slug] = createStarterCatalog(
        record.slug,
        record.title || 'Studio Criativo & Loja',
        record.qrConfig?.whatsappPhone || '5511999998888',
        record.qrConfig?.pixKey || 'pix@minhaloja.com.br'
      );
    } else if (record.slug === 'demo-restaurante') {
      db.menus[record.slug] = createStarterMenu(
        record.slug,
        record.title || 'Smash & Grill Burger',
        record.qrConfig?.whatsappPhone || '5511999998888',
        record.qrConfig?.pixKey || 'pix@restaurante.com.br'
      );
    } else {
      db.menus[record.slug] = createEmptyShowcase(
        record.slug,
        record.type === 'catalog' ? 'catalog' : 'menu',
        record.title ||
          (record.type === 'catalog'
            ? `Catálogo ${record.slug}`
            : `Cardápio ${record.slug}`),
        record.qrConfig?.whatsappPhone,
        record.qrConfig?.pixKey
      );
    }
  }

  saveDb(db);
}

export function incrementQRScan(slug: string): void {
  const db = ensureDb();
  const record = db.dynamicQRs[slug];
  if (record) {
    record.scansCount = (record.scansCount || 0) + 1;
    record.lastScannedAt = new Date().toISOString();
    saveDb(db);
  }
}

// RESTAURANT MENU & STORE CATALOG CRUD
export function peekExistingMenuBySlug(slug: string): RestaurantMenu | null {
  const db = ensureDb();
  return db.menus[slug] || null;
}

export function getMenuBySlug(
  slug: string,
  defaultMode: 'menu' | 'catalog' = 'menu',
  fallbackTitle?: string
): RestaurantMenu | null {
  const db = ensureDb();
  if (db.menus[slug]) {
    return db.menus[slug];
  }
  // If user visits /cardapio/[slug] or /catalogo/[slug] for a valid or new slug, auto-provision starter showcase so it never 404s!
  const qr = db.dynamicQRs[slug];
  const resolvedMode = qr?.type === 'catalog' ? 'catalog' : defaultMode;
  const formattedTitle =
    qr?.title ||
    fallbackTitle ||
    slug
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  const autoMenu =
    slug === 'demo-catalogo'
      ? createStarterCatalog(
          slug,
          formattedTitle,
          qr?.qrConfig?.whatsappPhone || '5511999998888',
          qr?.qrConfig?.pixKey || 'pix@minhaloja.com.br'
        )
      : slug === 'demo-restaurante'
      ? createStarterMenu(
          slug,
          formattedTitle,
          qr?.qrConfig?.whatsappPhone || '5511999998888',
          qr?.qrConfig?.pixKey || 'pix@restaurante.com.br'
        )
      : createEmptyShowcase(
          slug,
          resolvedMode,
          formattedTitle,
          qr?.qrConfig?.whatsappPhone,
          qr?.qrConfig?.pixKey
        );
  db.menus[slug] = autoMenu;
  saveDb(db);
  return autoMenu;
}

export function saveMenu(menu: RestaurantMenu): void {
  const db = ensureDb();
  db.menus[menu.slug] = menu;
  saveDb(db);
}

// PAYMENTS & NOTIFICATIONS
function sendExternalMobilePush(
  title: string,
  message: string,
  tags: string = 'moneybag,bell',
  topicOverride?: string
) {
  try {
    const db = ensureDb();
    const topic = (
      topicOverride ||
      db.developerSettings?.ntfyTopic ||
      'spotqr-edvan-alertas-1982'
    ).trim();
    if (!topic) return;

    fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: 'POST',
      headers: {
        Title: title.replace(/[^\x20-\x7EÀ-ÿ]/g, ''),
        Priority: 'high',
        Tags: tags,
      },
      body: `${title}\n${message}`,
    }).catch(() => {});
  } catch {
    // Non-blocking background push
  }
}

export function createDeveloperNotification(input: {
  type: DeveloperNotificationType;
  title: string;
  message: string;
  amount?: number;
  clientName?: string;
  contact?: string;
  slug?: string;
}): DeveloperNotification {
  const db = ensureDb();
  if (!db.developerNotifications) {
    db.developerNotifications = {};
  }
  const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const notif: DeveloperNotification = {
    id,
    type: input.type,
    title: input.title,
    message: input.message,
    amount: input.amount,
    clientName: input.clientName,
    contact: input.contact,
    slug: input.slug,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  db.developerNotifications[id] = notif;
  saveDb(db);

  const pushTags =
    input.type === 'subscription_paid'
      ? 'moneybag,white_check_mark'
      : input.type === 'new_lead'
      ? 'speech_balloon,sparkles'
      : 'bell';
  sendExternalMobilePush(input.title, input.message, pushTags);

  return notif;
}

export function getAllDeveloperNotifications(): DeveloperNotification[] {
  const db = ensureDb();
  return Object.values(db.developerNotifications || {}).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function markAllDeveloperNotificationsRead(): void {
  const db = ensureDb();
  if (!db.developerNotifications) return;
  for (const key of Object.keys(db.developerNotifications)) {
    db.developerNotifications[key].isRead = true;
  }
  saveDb(db);
}

export function recordPayment(
  paymentId: string,
  slug: string,
  status: string,
  amount: number,
  clientName?: string,
  clientEmail?: string
) {
  const db = ensureDb();
  const prevPayment = db.payments[paymentId];
  const wasAlreadyApproved = prevPayment?.status === 'approved';
  const qr = db.dynamicQRs[slug];
  const resolvedClientName =
    clientName ||
    prevPayment?.clientName ||
    qr?.title ||
    qr?.ownerEmail ||
    slug;
  const resolvedClientEmail =
    clientEmail || prevPayment?.clientEmail || qr?.ownerEmail || '';

  const now = new Date().toISOString();
  db.payments[paymentId] = {
    id: paymentId,
    slug,
    clientName: resolvedClientName,
    clientEmail: resolvedClientEmail,
    status,
    amount,
    createdAt: prevPayment?.createdAt || now,
    approvedAt: status === 'approved' ? prevPayment?.approvedAt || now : undefined,
  };

  if (status === 'approved' && db.dynamicQRs[slug]) {
    const qr = db.dynamicQRs[slug];
    const nowMs = Date.now();
    const existingExpMs = qr.proExpiresAt
      ? new Date(qr.proExpiresAt).getTime()
      : 0;
    const baseMs =
      qr.isPaid && Number.isFinite(existingExpMs) && existingExpMs > nowMs
        ? existingExpMs
        : nowMs;
    const newExpiresIso = new Date(
      baseMs + 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    qr.isPaid = true;
    qr.hadProExpired = false;
    qr.proGrantType = 'paid';
    qr.proExpiresAt = newExpiresIso;
    qr.paymentId = paymentId;
    qr.updatedAt = now;
    if (qr.autoRenew) {
      qr.autoRenew = {
        ...qr.autoRenew,
        status: qr.autoRenew.enabled ? 'active' : qr.autoRenew.status,
        nextBillingAt: newExpiresIso,
        graceStartedAt: null,
        graceEndsAt: null,
        retryCount: 0,
        executedSlots: [],
        lastError: null,
      };
    }
    syncAccountProForOwnerInDb(
      db,
      qr.ownerId,
      qr.ownerEmail || resolvedClientEmail,
      nowMs
    );
  }

  // Check for affiliate referral commission (One-time CPA bounty on 1st paid PRO)
  if (status === 'approved' && !wasAlreadyApproved) {
    try {
      const payerEmail = (resolvedClientEmail || '').trim().toLowerCase();
      const allUsers = Object.values(db.users || {});
      const payingUser = allUsers.find(
        (u) =>
          (qr?.ownerId && u.id === qr.ownerId) ||
          (payerEmail && u.email.toLowerCase() === payerEmail)
      );

      const refCode = (
        payingUser?.referredBy ||
        prevPayment?.affiliateCode ||
        ''
      ).trim().toLowerCase();

      if (refCode) {
        const affiliate = allUsers.find(
          (u) => (u.referralCode || '').trim().toLowerCase() === refCode
        );

        if (affiliate && affiliate.pixKey) {
          // Check anti-fraud (not self-referral)
          const isSelfRefer =
            payingUser &&
            (affiliate.id === payingUser.id ||
              affiliate.email.toLowerCase() === payingUser.email.toLowerCase() ||
              (affiliate.whatsapp &&
                payingUser.whatsapp &&
                phonesMatch(affiliate.whatsapp, payingUser.whatsapp)) ||
              (affiliate.pixKey &&
                payingUser.email.toLowerCase() ===
                  affiliate.pixKey.toLowerCase()));

          // Check if it's the customer's first approved PRO payment
          const priorApproved = Object.values(db.payments || {}).filter(
            (p) =>
              p.id !== paymentId &&
              p.status === 'approved' &&
              ((payingUser &&
                p.clientEmail &&
                p.clientEmail.toLowerCase() ===
                  payingUser.email.toLowerCase()) ||
                p.slug === slug)
          );

          const isFirstProPayment = priorApproved.length === 0;

          const alreadyConverted = Object.values(
            db.referralConversions || {}
          ).some((c) => c.paymentId === paymentId);

          if (!isSelfRefer && isFirstProPayment && !alreadyConverted) {
            if (!db.referralConversions) db.referralConversions = {};
            const convId = `conv_${Date.now()}_${Math.random()
              .toString(36)
              .slice(2, 6)}`;
            const conversion: ReferralConversion = {
              id: convId,
              affiliateId: affiliate.id,
              affiliateCode: affiliate.referralCode || refCode,
              affiliateName: affiliate.name,
              affiliateWhatsapp: affiliate.whatsapp,
              referredUserId: payingUser?.id || `user_${slug}`,
              referredUserEmail: resolvedClientEmail,
              referredUserName: resolvedClientName,
              referredSlug: slug,
              paymentId,
              amountPaid: amount,
              commissionAmount: 10.0,
              createdAt: now,
              status: 'pending',
            };
            db.referralConversions[convId] = conversion;
            db.payments[paymentId].affiliateCode = affiliate.referralCode || refCode;
            db.payments[paymentId].affiliateCommission = 10.0;

            createDeveloperNotification({
              type: 'affiliate_commission',
              title: `🎁 Nova Indicação PRO Paga! (+ R$ 10,00 no PIX)`,
              message: `${affiliate.name} indicou ${resolvedClientName} (/${slug}), que assinou o PRO por R$ ${amount
                .toFixed(2)
                .replace('.', ',')}. Comissão de R$ 10,00 pendente no painel de afiliados.`,
              amount: 10.0,
              clientName: affiliate.name,
              contact: affiliate.whatsapp || affiliate.email,
              slug,
            });
          }
        }
      }
    } catch (refErr) {
      console.warn('Error processing referral commission:', refErr);
    }
  }

  saveDb(db);

  // Trigger mobile notifications
  if (status === 'approved' && !wasAlreadyApproved) {
    createDeveloperNotification({
      type: 'subscription_paid',
      title: `💰 Nova Assinatura PRO Paga! (+ R$ ${amount
        .toFixed(2)
        .replace('.', ',')})`,
      message: `${resolvedClientName} concluiu o pagamento da assinatura PRO para /${slug}.`,
      amount,
      clientName: resolvedClientName,
      slug,
    });
  } else if (status === 'pending' && !prevPayment) {
    createDeveloperNotification({
      type: 'subscription_pending',
      title: `⏳ Novo PIX / Checkout Gerado (R$ ${amount
        .toFixed(2)
        .replace('.', ',')})`,
      message: `${resolvedClientName} abriu o checkout do Plano PRO para /${slug} (ID: ${paymentId}).`,
      amount,
      clientName: resolvedClientName,
      slug,
    });
  }
}

export function getPayment(paymentId: string) {
  const db = ensureDb();
  return db.payments[paymentId] || null;
}

export function getSubscriptionAnalytics() {
  const db = ensureDb();
  // Exclude visitor showcases ('demo-restaurante', 'demo-catalogo') from real business metrics
  const realCustomerQRs = Object.values(db.dynamicQRs || {}).filter(
    (q) => q.slug !== 'demo-restaurante' && q.slug !== 'demo-catalogo'
  );
  const allPayments = Object.values(db.payments || {}).filter(
    (p) =>
      p.slug !== 'demo-restaurante' &&
      p.slug !== 'demo-catalogo' &&
      !p.id.startsWith('demo_')
  );

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  const todayDateStr = now.toISOString().slice(0, 10);

  const monthNames = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ];
  const currentMonthLabel = `${monthNames[currentMonth]} / ${currentYear}`;

  const approvedPayments = allPayments.filter((p) => p.status === 'approved');
  const pendingPayments = allPayments.filter((p) => p.status === 'pending');

  const monthlyApproved = approvedPayments.filter((p) => {
    const dt = new Date(p.approvedAt || p.createdAt);
    return dt.getMonth() === currentMonth && dt.getFullYear() === currentYear;
  });

  const todayApproved = approvedPayments.filter((p) => {
    const dtStr = (p.approvedAt || p.createdAt).slice(0, 10);
    return dtStr === todayDateStr;
  });

  const fallbackProPrice = Number(db.developerSettings?.proPriceReais) || 25.9;
  const monthlyApprovedCount = monthlyApproved.length;
  const monthlyRevenue = monthlyApproved.reduce(
    (acc, p) => acc + (Number(p.amount) || fallbackProPrice),
    0
  );

  const todayApprovedCount = todayApproved.length;
  const todayRevenue = todayApproved.reduce(
    (acc, p) => acc + (Number(p.amount) || fallbackProPrice),
    0
  );

  const totalActiveProCount = realCustomerQRs.filter((q) =>
    isProStillValid(q)
  ).length;
  const totalAllTimeRevenue = approvedPayments.reduce(
    (acc, p) => acc + (Number(p.amount) || fallbackProPrice),
    0
  );

  const sortedPayments = [...allPayments].sort(
    (a, b) =>
      new Date(b.approvedAt || b.createdAt).getTime() -
      new Date(a.approvedAt || a.createdAt).getTime()
  );

  return {
    currentMonthLabel,
    monthlyApprovedCount,
    monthlyRevenue,
    todayApprovedCount,
    todayRevenue,
    totalActiveProCount,
    totalAllTimeRevenue,
    pendingPaymentsCount: pendingPayments.length,
    paymentsList: sortedPayments.slice(0, 50),
  };
}

// DEVELOPER LEADS & SETTINGS CRUD
export function getAllDeveloperLeads(): DeveloperLead[] {
  const db = ensureDb();
  const leads = Object.values(db.developerLeads || {});
  return leads.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function createDeveloperLead(
  input: Omit<DeveloperLead, 'id' | 'createdAt' | 'updatedAt' | 'status'>
): DeveloperLead {
  const db = ensureDb();
  if (!db.developerLeads) {
    db.developerLeads = {};
  }
  const id = `lead-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const newLead: DeveloperLead = {
    ...input,
    id,
    status: 'novo',
    createdAt: now,
    updatedAt: now,
  };
  db.developerLeads[id] = newLead;
  saveDb(db);

  createDeveloperNotification({
    type: 'new_lead',
    title: `💬 Nova Proposta: ${input.serviceLabel}`,
    message: `${input.name}${
      input.businessName ? ` (${input.businessName})` : ''
    } enviou pedido de orçamento (${
      input.budgetRange || 'A combinar'
    }) • Contato: ${input.contact}`,
    clientName: input.name,
    contact: input.contact,
  });

  return newLead;
}

export function updateDeveloperLead(
  id: string,
  updates: Partial<DeveloperLead>
): DeveloperLead | null {
  const db = ensureDb();
  if (!db.developerLeads || !db.developerLeads[id]) {
    return null;
  }
  const updated: DeveloperLead = {
    ...db.developerLeads[id],
    ...updates,
    id,
    updatedAt: new Date().toISOString(),
  };
  db.developerLeads[id] = updated;
  saveDb(db);
  return updated;
}

export function deleteDeveloperLead(id: string): boolean {
  const db = ensureDb();
  if (!db.developerLeads || !db.developerLeads[id]) {
    return false;
  }
  delete db.developerLeads[id];
  saveDb(db);
  return true;
}

export function getDeveloperSettings(): DeveloperSettings {
  const db = ensureDb();
  return (
    db.developerSettings || {
      developerName: 'Desenvolvedor Full-Stack & Especialista em IA',
      developerWhatsapp: '5511999998888',
      developerEmail: 'dev@spotqr.pro',
      agencyHeadline:
        'Desenvolvemos Sites, IA de Atendimento 24h, Sistemas de Agendamento para Clínicas, Salões de Beleza, Barbearias e Restaurantes.',
      availableForProjects: true,
    }
  );
}

export function saveDeveloperSettings(
  settings: Partial<DeveloperSettings>
): DeveloperSettings {
  const db = ensureDb();
  const current = getDeveloperSettings();
  const updated: DeveloperSettings = {
    ...current,
    ...settings,
  };
  db.developerSettings = updated;
  saveDb(db);
  return updated;
}

// CLIENT USERS CRUD
export function getClientUserByEmail(email: string): ClientUser | null {
  const db = ensureDb();
  const clean = (email || '').trim().toLowerCase();
  const matches = Object.values(db.users || {}).filter(
    (u) => u.email.toLowerCase() === clean
  );
  return matches.find((u) => Boolean(u.passwordHash)) || matches[0] || null;
}

export function getClientUserById(id: string): ClientUser | null {
  const db = ensureDb();
  return (db.users && db.users[id]) || null;
}

export function getAllClientUsers(): ClientUser[] {
  const db = ensureDb();
  return Object.values(db.users || {});
}

export function createClientUser(input: {
  name: string;
  businessName: string;
  email: string;
  whatsapp: string;
  passwordPlain: string;
  referredBy?: string;
  businessSegment?: BusinessSegmentId;
}): ClientUser {
  const db = ensureDb();
  if (!db.users) db.users = {};

  const cleanEmail = input.email.trim().toLowerCase();
  const existingMatches = Object.values(db.users).filter(
    (u) => u.email.toLowerCase() === cleanEmail
  );
  const existingWithPassword = existingMatches.find((u) =>
    Boolean(u.passwordHash)
  );
  if (existingWithPassword) {
    throw new Error('Já existe uma conta cadastrada com este e-mail/login.');
  }

  // If a passwordless session stub exists from before cloud DB sync, upgrade it in place
  const stub = existingMatches[0];
  const id =
    stub?.id ||
    `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const initialRecovery = generateFormattedSecurityCode('SPOT-REC');
  const resolvedSegment = isValidBusinessSegment(input.businessSegment)
    ? input.businessSegment
    : stub?.businessSegment;
  const user: ClientUser = {
    id,
    name: input.name.trim(),
    businessName: (input.businessName || input.name).trim(),
    email: cleanEmail,
    whatsapp: (input.whatsapp || '').trim(),
    passwordHash: hashPasswordSecure(input.passwordPlain),
    sessionVersion: (stub?.sessionVersion ?? 0) + 1,
    recoveryCodeHash: initialRecovery.hash,
    recoveryCodeHint: initialRecovery.hint,
    referredBy: (input.referredBy || stub?.referredBy || '').trim().toLowerCase() || undefined,
    businessSegment: resolvedSegment,
    createdAt: stub?.createdAt || new Date().toISOString(),
  };

  db.users[id] = user;
  globalThis.__spotqrDeletedUserIds?.delete(id);
  globalThis.__spotqrDeletedUserEmails?.delete(cleanEmail);
  saveDb(db);

  createDeveloperNotification({
    type: 'new_client',
    title: `👤 Novo Cliente Cadastrado: ${user.businessName}`,
    message: `${user.name} criou conta no site (${user.email}) • WhatsApp: ${
      user.whatsapp || 'Não informado'
    }`,
    clientName: `${user.name} (${user.businessName})`,
    contact: user.whatsapp || user.email,
  });

  return { ...user, plainBackupCode: initialRecovery.plain } as ClientUser & {
    plainBackupCode: string;
  };
}

export function restoreClientUserFromSession(
  profile: Omit<ClientUser, 'passwordHash'>
): ClientUser {
  const db = ensureDb();
  if (!db.users) db.users = {};

  const existingById = db.users[profile.id];
  if (existingById) return existingById;

  const cleanEmail = (profile.email || '').trim().toLowerCase();
  const existingByEmail = Object.values(db.users).find(
    (u) => u.email.toLowerCase() === cleanEmail
  );
  if (existingByEmail) return existingByEmail;

  const restored: ClientUser = {
    ...profile,
    email: cleanEmail,
    passwordHash: '',
  };
  db.users[restored.id] = restored;
  saveDb(db);
  return restored;
}

export function getDynamicQRsByOwner(
  ownerId: string,
  ownerEmail?: string
): DynamicQRRecord[] {
  const db = ensureDb();
  syncAccountProForOwnerInDb(db, ownerId, ownerEmail, Date.now());
  const all = Object.values(db.dynamicQRs || {});
  return all.filter(
    (qr) =>
      qr.ownerId === ownerId ||
      (ownerEmail &&
        qr.ownerEmail &&
        qr.ownerEmail.toLowerCase() === ownerEmail.toLowerCase())
  );
}

// ADMIN PRO GRANT / REVOKE & STORE DIRECTORY
export function getAdminStoresList(): AdminStoreSummary[] {
  expireDueQRsIfAny();
  const db = ensureDb();
  const usersById = db.users || {};
  const usersByEmail = new Map<string, ClientUser>();
  for (const u of Object.values(usersById)) {
    if (u.email) usersByEmail.set(u.email.toLowerCase(), u);
  }

  return Object.values(db.dynamicQRs || {})
    .filter((q) => q.slug !== 'demo-restaurante' && q.slug !== 'demo-catalogo')
    .map((qr) => {
      const owner =
        (qr.ownerId && usersById[qr.ownerId]) ||
        (qr.ownerEmail && usersByEmail.get(qr.ownerEmail.toLowerCase())) ||
        null;
      const effectivePaid = isProStillValid(qr);
      return {
        id: qr.id,
        storeCode: qr.storeCode || assignUniqueStoreCode(db, qr),
        slug: qr.slug,
        title: qr.title || owner?.businessName || qr.slug,
        type: qr.type,
        isPaid: effectivePaid,
        proGrantType: effectivePaid ? qr.proGrantType : undefined,
        proExpiresAt: effectivePaid ? qr.proExpiresAt || null : null,
        proGrantedAt: qr.proGrantedAt,
        proGrantedHours: qr.proGrantedHours,
        proVoucherCode: qr.proVoucherCode,
        scansCount: qr.scansCount || 0,
        ownerId: qr.ownerId || owner?.id,
        ownerName: owner?.name || owner?.businessName || '',
        ownerEmail: qr.ownerEmail || owner?.email || '',
        ownerWhatsapp: owner?.whatsapp || '',
        createdAt: qr.createdAt,
        updatedAt: qr.updatedAt,
      };
    })
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );
}

export function grantProToQR(input: {
  slug: string;
  mode: 'indeterminate' | 'days_30' | 'hours';
  hours?: number;
  minutes?: number;
}): DynamicQRRecord | null {
  const db = ensureDb();
  const qr = db.dynamicQRs[input.slug];
  if (!qr) return null;

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  let expiresAt: string | null = null;
  let grantedHours: number | undefined = undefined;

  if (input.mode === 'days_30') {
    expiresAt = new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString();
  } else if (input.mode === 'hours') {
    const h = Math.max(0, Number(input.hours) || 0);
    const m = Math.max(0, Number(input.minutes) || 0);
    const totalMinutes = Math.max(1, Math.round(h * 60 + m));
    expiresAt = new Date(nowMs + totalMinutes * 60 * 1000).toISOString();
    grantedHours = Number((totalMinutes / 60).toFixed(2));
  }

  qr.isPaid = true;
  qr.hadProExpired = false;
  qr.proGrantType = input.mode;
  qr.proExpiresAt = expiresAt;
  qr.proGrantedAt = nowIso;
  qr.proGrantedHours = grantedHours;
  qr.proVoucherCode = undefined;
  qr.updatedAt = nowIso;
  if (qr.autoRenew?.enabled && expiresAt) {
    qr.autoRenew.nextBillingAt = expiresAt;
  }
  if (!qr.storeCode) {
    qr.storeCode = assignUniqueStoreCode(db, qr);
  }

  db.dynamicQRs[input.slug] = qr;
  syncAccountProForOwnerInDb(db, qr.ownerId, qr.ownerEmail, nowMs);
  saveDb(db);
  return db.dynamicQRs[input.slug] || qr;
}

export function revokeProFromQR(slug: string): DynamicQRRecord | null {
  const db = ensureDb();
  const qr = db.dynamicQRs[slug];
  if (!qr) return null;

  const nowMs = Date.now();
  const ownerId = qr.ownerId;
  const ownerEmail = qr.ownerEmail;
  const updated = applyFreeDowngradeInDb(db, qr, nowMs, false);

  const siblings = findOwnerStoresInDb(db, ownerId, ownerEmail);
  for (const s of siblings) {
    if (s.slug !== slug && s.isPaid) {
      applyFreeDowngradeInDb(db, s, nowMs, false);
    }
  }

  const normEmail = (ownerEmail || '').trim().toLowerCase();
  const user =
    (ownerId && ownerId !== 'admin' && db.users?.[ownerId]) ||
    (normEmail
      ? Object.values(db.users || {}).find(
          (u) => u.email.toLowerCase() === normEmail
        )
      : undefined);
  if (user) {
    user.proCreditExpiresAt = null;
    user.proCreditVoucherCode = undefined;
    user.proCreditDays = undefined;
  }

  saveDb(db);
  return updated;
}

export function updateQRAutoRenew(
  slug: string,
  autoRenew: DynamicQRRecord['autoRenew']
): DynamicQRRecord | null {
  const db = ensureDb();
  const qr = db.dynamicQRs[slug];
  if (!qr) return null;
  qr.autoRenew = autoRenew;
  qr.updatedAt = new Date().toISOString();
  db.dynamicQRs[slug] = qr;
  saveDb(db);
  return qr;
}

export function downgradeQRToFreePublic(
  slug: string,
  markSuspendedFree: boolean = false
): DynamicQRRecord | null {
  const db = ensureDb();
  const qr = db.dynamicQRs[slug];
  if (!qr) return null;
  const updated = applyFreeDowngradeInDb(
    db,
    qr,
    Date.now(),
    markSuspendedFree
  );
  saveDb(db);
  return updated;
}

// PRO VOUCHERS CRUD & REDEMPTION
function generateVoucherCode(days: number): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `SPOT-${days}D-${suffix}`;
}

export function createProVoucher(input: {
  days: number;
  recipientHint?: string;
}): ProVoucher {
  const db = ensureDb();
  if (!db.vouchers) db.vouchers = {};

  const safeDays = Math.min(365, Math.max(1, Math.round(Number(input.days) || 7)));
  const existingCodes = new Set(
    Object.values(db.vouchers).map((v) => v.code.toUpperCase())
  );

  let code = generateVoucherCode(safeDays);
  while (existingCodes.has(code)) {
    code = generateVoucherCode(safeDays);
  }

  const id = `voucher-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const voucher: ProVoucher = {
    id,
    code,
    days: safeDays,
    recipientHint: input.recipientHint ? input.recipientHint.trim() : undefined,
    createdAt: new Date().toISOString(),
    createdBy: 'Edvan Dev',
    isRedeemed: false,
  };

  db.vouchers[id] = voucher;
  saveDb(db);
  return voucher;
}

export function getAllProVouchers(): ProVoucher[] {
  const db = ensureDb();
  return Object.values(db.vouchers || {}).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function deleteProVoucher(id: string): boolean {
  const db = ensureDb();
  if (!db.vouchers || !db.vouchers[id]) return false;
  delete db.vouchers[id];
  saveDb(db);
  return true;
}

export function consumeUserProCreditIfActive(
  userId?: string,
  userEmail?: string
): {
  isPaid: boolean;
  proExpiresAt?: string | null;
  proGrantType?: DynamicQRRecord['proGrantType'];
  proVoucherCode?: string;
} {
  if (!userId && !userEmail) return { isPaid: false };
  const db = ensureDb();
  const user =
    (userId && db.users?.[userId]) ||
    (userEmail
      ? Object.values(db.users || {}).find(
          (u) => u.email.toLowerCase() === userEmail.toLowerCase()
        )
      : undefined);

  if (!user || !user.proCreditExpiresAt) {
    return { isPaid: false };
  }

  const expMs = new Date(user.proCreditExpiresAt).getTime();
  if (!Number.isFinite(expMs) || Date.now() >= expMs) {
    user.proCreditExpiresAt = null;
    user.proCreditVoucherCode = undefined;
    user.proCreditDays = undefined;
    saveDb(db);
    return { isPaid: false };
  }

  const result = {
    isPaid: true,
    proExpiresAt: user.proCreditExpiresAt,
    proGrantType: 'voucher' as const,
    proVoucherCode: user.proCreditVoucherCode,
  };

  user.proCreditExpiresAt = null;
  user.proCreditVoucherCode = undefined;
  user.proCreditDays = undefined;
  saveDb(db);

  return result;
}

export function redeemProVoucher(input: {
  code: string;
  userId: string;
  userEmail: string;
  userName: string;
  businessName?: string;
  slug?: string;
}): {
  voucher: ProVoucher;
  slug?: string;
  storeName?: string;
  proExpiresAt: string;
  creditOnly: boolean;
} {
  expireDueQRsIfAny();
  const db = ensureDb();
  if (!db.vouchers) db.vouchers = {};

  const normalizedCode = (input.code || '').trim().toUpperCase();
  if (!normalizedCode) {
    throw new Error('Digite o código do voucher.');
  }

  const voucher = Object.values(db.vouchers).find(
    (v) => v.code.toUpperCase() === normalizedCode
  );
  if (!voucher) {
    throw new Error('Código voucher não encontrado. Verifique e tente novamente.');
  }
  if (voucher.isRedeemed) {
    throw new Error('Este código voucher já foi utilizado anteriormente.');
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresIso = new Date(
    nowMs + voucher.days * 24 * 60 * 60 * 1000
  ).toISOString();

  // Resolve target store/QR for this user
  let targetQR: DynamicQRRecord | null = null;
  if (input.slug && input.slug !== 'demo-restaurante' && input.slug !== 'demo-catalogo') {
    const candidate = db.dynamicQRs[input.slug];
    if (
      candidate &&
      (input.userId === 'admin' ||
        candidate.ownerId === input.userId ||
        (candidate.ownerEmail &&
          candidate.ownerEmail.toLowerCase() === input.userEmail.toLowerCase()))
    ) {
      targetQR = candidate;
    }
  }

  if (!targetQR) {
    const userQRs = getDynamicQRsByOwner(input.userId, input.userEmail).filter(
      (q) => q.slug !== 'demo-restaurante' && q.slug !== 'demo-catalogo'
    );
    targetQR = userQRs.find((q) => !isProStillValid(q, nowMs)) || userQRs[0] || null;
  }

  let creditOnly = false;
  if (targetQR) {
    targetQR.isPaid = true;
    targetQR.hadProExpired = false;
    targetQR.proGrantType = 'voucher';
    targetQR.proExpiresAt = expiresIso;
    targetQR.proGrantedAt = nowIso;
    targetQR.proGrantedHours = undefined;
    targetQR.proVoucherCode = voucher.code;
    targetQR.updatedAt = nowIso;
    if (targetQR.autoRenew?.enabled) {
      targetQR.autoRenew.nextBillingAt = expiresIso;
    }
    if (!targetQR.storeCode) {
      targetQR.storeCode = assignUniqueStoreCode(db, targetQR);
    }
    db.dynamicQRs[targetQR.slug] = targetQR;
  } else {
    // User logged in before creating their first store -> credit saved to account!
    creditOnly = true;
    if (db.users && db.users[input.userId]) {
      db.users[input.userId].proCreditExpiresAt = expiresIso;
      db.users[input.userId].proCreditVoucherCode = voucher.code;
      db.users[input.userId].proCreditDays = voucher.days;
    }
  }

  voucher.isRedeemed = true;
  voucher.redeemedAt = nowIso;
  voucher.redeemedByUserId = input.userId;
  voucher.redeemedByEmail = input.userEmail;
  voucher.redeemedByName = input.businessName || input.userName;
  voucher.redeemedForSlug = targetQR?.slug;
  voucher.redeemedStoreName = targetQR?.title || input.businessName || input.userName;
  voucher.proExpiresAt = expiresIso;
  db.vouchers[voucher.id] = voucher;

  syncAccountProForOwnerInDb(db, input.userId, input.userEmail, nowMs);
  saveDb(db);

  createDeveloperNotification({
    type: 'voucher_redeemed',
    title: `🎟️ Voucher PRO Resgatado (${voucher.days} dias)!`,
    message: `${voucher.redeemedByName} (${input.userEmail}) ativou o código ${voucher.code}${
      targetQR ? ` em /${targetQR.slug}` : ' na conta (próxima loja)'
    }.`,
    clientName: voucher.redeemedByName,
    contact: input.userEmail,
    slug: targetQR?.slug,
  });

  return {
    voucher,
    slug: targetQR?.slug,
    storeName: targetQR?.title,
    proExpiresAt: expiresIso,
    creditOnly,
  };
}

// --- SECURITY, PASSWORD RECOVERY & ANTI-PIX-HIJACK HELPERS ---

export function verifyUserPassword(user: ClientUser, plain: string): boolean {
  if (!user || user.isSuspended || !user.passwordHash) return false;
  return verifyPasswordSecure(plain, user.passwordHash);
}

export function changeUserPassword(input: {
  userId: string;
  currentPassword: string;
  newPassword: string;
}): ClientUser {
  const db = ensureDb();
  const user = db.users?.[input.userId];
  if (!user || user.isSuspended) {
    throw new Error('Conta de cliente não encontrada ou suspensa.');
  }
  if (!verifyUserPassword(user, input.currentPassword)) {
    throw new Error('A senha atual informada está incorreta.');
  }
  if ((input.newPassword || '').length < 6) {
    throw new Error('A nova senha deve ter pelo menos 6 caracteres.');
  }
  user.passwordHash = hashPasswordSecure(input.newPassword);
  user.sessionVersion = (user.sessionVersion ?? 1) + 1;
  user.lastPasswordResetAt = new Date().toISOString();
  db.users![user.id] = user;
  saveDb(db);
  return user;
}

export function regenerateBackupRecoveryCodeForUser(input: {
  userId: string;
  currentPassword: string;
}): { code: string; hint: string; user: ClientUser } {
  const db = ensureDb();
  const user = db.users?.[input.userId];
  if (!user || user.isSuspended) {
    throw new Error('Conta de cliente não encontrada ou suspensa.');
  }
  if (!verifyUserPassword(user, input.currentPassword)) {
    throw new Error('Confirme sua senha atual para gerar um novo código secreto.');
  }
  const generated = generateFormattedSecurityCode('SPOT-REC');
  user.recoveryCodeHash = generated.hash;
  user.recoveryCodeHint = generated.hint;
  db.users![user.id] = user;
  saveDb(db);
  return { code: generated.plain, hint: generated.hint, user };
}

export async function createPasswordResetRequest(input: {
  email: string;
  providedWhatsapp: string;
  providedStoreHint?: string;
  providedPixHint?: string;
}): Promise<{
  created: boolean;
  request?: PasswordResetRequest;
  whatsappMatched?: boolean;
}> {
  const db = ensureDb();
  if (!db.passwordResets) db.passwordResets = {};

  const cleanEmail = (input.email || '').trim().toLowerCase();
  const user = getClientUserByEmail(cleanEmail);
  if (!user || !user.passwordHash) {
    return { created: false };
  }

  const ownedQRs = getDynamicQRsByOwner(user.id, user.email).filter(
    (q) => q.slug !== 'demo-restaurante' && q.slug !== 'demo-catalogo'
  );
  let pixHintMatched = false;
  const cleanPixHint = normalizePixKeyForCompare(input.providedPixHint);
  if (cleanPixHint) {
    for (const q of ownedQRs) {
      await syncMenuFromCloud(q.slug);
      const m = db.menus[q.slug];
      if (
        normalizePixKeyForCompare(m?.pixKey) === cleanPixHint ||
        normalizePixKeyForCompare(q.qrConfig?.pixKey) === cleanPixHint
      ) {
        pixHintMatched = true;
        break;
      }
    }
  }

  const whatsappMatched = phonesMatch(user.whatsapp, input.providedWhatsapp);
  const now = Date.now();
  const id = `rst-${now}-${Math.random().toString(36).slice(2, 7)}`;

  const reqRecord: PasswordResetRequest = {
    id,
    userId: user.id,
    email: user.email,
    businessName: user.businessName || user.name,
    registeredWhatsapp: user.whatsapp || '',
    providedWhatsapp: (input.providedWhatsapp || '').trim(),
    whatsappMatched,
    providedStoreHint: (input.providedStoreHint || '').trim() || undefined,
    providedPixHint: (input.providedPixHint || '').trim() || undefined,
    pixHintMatched,
    status: 'pending_admin',
    expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
    createdAt: new Date(now).toISOString(),
    attempts: 0,
  };

  db.passwordResets[id] = reqRecord;
  saveDb(db);

  createDeveloperNotification({
    type: 'security_alert',
    title: `🔐 Recuperação de Senha: ${reqRecord.businessName}`,
    message: `${user.email} solicitou recuperação. WhatsApp informado: ${
      reqRecord.providedWhatsapp || 'vazio'
    } (${whatsappMatched ? 'CONFERE com cadastro' : '🚨 DIVERGENTE DO CADASTRO!'}). Confirme no WhatsApp oficial antes de liberar.`,
    clientName: reqRecord.businessName,
    contact: user.whatsapp || user.email,
  });

  return { created: true, request: reqRecord, whatsappMatched };
}

export function approvePasswordResetByAdmin(requestId: string): {
  request: PasswordResetRequest;
  plainCode: string;
} {
  const db = ensureDb();
  if (!db.passwordResets) db.passwordResets = {};
  const reqRecord = db.passwordResets[requestId];
  if (!reqRecord) {
    throw new Error('Solicitação de recuperação não encontrada.');
  }
  if (reqRecord.status === 'used' || reqRecord.status === 'rejected') {
    throw new Error('Esta solicitação já foi finalizada anteriormente.');
  }

  const generated = generateFormattedSecurityCode('REC');
  const now = Date.now();
  reqRecord.tokenHash = generated.hash;
  reqRecord.status = 'approved_ready';
  reqRecord.approvedAt = new Date(now).toISOString();
  reqRecord.expiresAt = new Date(now + 30 * 60 * 1000).toISOString();
  reqRecord.attempts = 0;

  db.passwordResets[requestId] = reqRecord;
  saveDb(db);

  return { request: reqRecord, plainCode: generated.plain };
}

export function rejectPasswordResetByAdmin(
  requestId: string
): PasswordResetRequest {
  const db = ensureDb();
  if (!db.passwordResets) db.passwordResets = {};
  const reqRecord = db.passwordResets[requestId];
  if (!reqRecord) {
    throw new Error('Solicitação não encontrada.');
  }
  reqRecord.status = 'rejected';
  reqRecord.tokenHash = undefined;
  db.passwordResets[requestId] = reqRecord;
  saveDb(db);
  return reqRecord;
}

export function completePasswordResetWithCode(input: {
  email: string;
  code: string;
  newPassword: string;
}): { user: ClientUser; mode: 'backup_code' | 'admin_code' } {
  const db = ensureDb();
  if (!db.passwordResets) db.passwordResets = {};

  const cleanEmail = (input.email || '').trim().toLowerCase();
  const user = getClientUserByEmail(cleanEmail);
  if (!user || user.isSuspended || !user.passwordHash) {
    throw new Error('Código inválido, expirado ou dados não conferem.');
  }

  if ((input.newPassword || '').length < 6) {
    throw new Error('A nova senha deve ter pelo menos 6 caracteres.');
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  // Path 1: User's personal offline Backup Recovery Code
  if (user.recoveryCodeHash && verifySecurityToken(input.code, user.recoveryCodeHash)) {
    user.passwordHash = hashPasswordSecure(input.newPassword);
    user.sessionVersion = (user.sessionVersion ?? 1) + 1;
    user.lastPasswordResetAt = nowIso;
    // Rotate backup code so a leaked backup code cannot be reused twice
    const rotated = generateFormattedSecurityCode('SPOT-REC');
    user.recoveryCodeHash = rotated.hash;
    user.recoveryCodeHint = rotated.hint;
    // Apply 24h anti-PIX-hijack protection after any recovery
    user.pixLockedUntil = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();

    db.users![user.id] = user;
    saveDb(db);

    createDeveloperNotification({
      type: 'security_alert',
      title: `🛡️ Senha Redefinida (Código Pessoal): ${user.businessName}`,
      message: `${user.email} redefiniu a senha com código de backup. Todas as sessões antigas foram encerradas e troca de PIX travada por 24h.`,
      clientName: user.businessName,
      contact: user.whatsapp || user.email,
    });

    return { user, mode: 'backup_code' };
  }

  // Path 2: Single-use 30-min code generated after identity check in /admin
  const candidateReqs = Object.values(db.passwordResets)
    .filter(
      (r) =>
        r.userId === user.id &&
        r.status === 'approved_ready' &&
        Boolean(r.tokenHash)
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  for (const reqRecord of candidateReqs) {
    const expMs = new Date(reqRecord.expiresAt).getTime();
    if (!Number.isFinite(expMs) || nowMs > expMs) {
      reqRecord.status = 'expired';
      reqRecord.tokenHash = undefined;
      db.passwordResets[reqRecord.id] = reqRecord;
      saveDb(db);
      continue;
    }

    if ((reqRecord.attempts || 0) >= 5) {
      reqRecord.status = 'rejected';
      reqRecord.tokenHash = undefined;
      db.passwordResets[reqRecord.id] = reqRecord;
      saveDb(db);
      continue;
    }

    if (verifySecurityToken(input.code, reqRecord.tokenHash)) {
      reqRecord.status = 'used';
      reqRecord.usedAt = nowIso;
      reqRecord.tokenHash = undefined;
      db.passwordResets[reqRecord.id] = reqRecord;

      user.passwordHash = hashPasswordSecure(input.newPassword);
      user.sessionVersion = (user.sessionVersion ?? 1) + 1;
      user.lastPasswordResetAt = nowIso;
      // 24h anti-PIX-hijack quarantine after recovery
      user.pixLockedUntil = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString();
      db.users![user.id] = user;

      saveDb(db);

      createDeveloperNotification({
        type: 'security_alert',
        title: `🛡️ Senha Redefinida via Verificação: ${user.businessName}`,
        message: `${user.email} concluiu a troca de senha. Sessões anteriores encerradas e alteração de Chave PIX bloqueada por 24h por segurança.`,
        clientName: user.businessName,
        contact: user.whatsapp || user.email,
      });

      return { user, mode: 'admin_code' };
    }

    reqRecord.attempts = (reqRecord.attempts || 0) + 1;
    if (reqRecord.attempts >= 5) {
      reqRecord.status = 'rejected';
      reqRecord.tokenHash = undefined;
    }
    db.passwordResets[reqRecord.id] = reqRecord;
    saveDb(db);
  }

  throw new Error('Código de recuperação inválido, expirado ou já utilizado.');
}

export function adminSetUserPixLock(
  userId: string,
  locked: boolean
): ClientUser {
  const db = ensureDb();
  const user = db.users?.[userId];
  if (!user) throw new Error('Cliente não encontrado.');
  user.pixLockedUntil = locked
    ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    : null;
  db.users![user.id] = user;
  saveDb(db);
  return user;
}

export function adminSetUserSuspended(
  userId: string,
  suspended: boolean
): ClientUser {
  const db = ensureDb();
  const user = db.users?.[userId];
  if (!user) throw new Error('Cliente não encontrado.');
  user.isSuspended = suspended;
  if (suspended) {
    user.sessionVersion = (user.sessionVersion ?? 1) + 1;
  }
  db.users![user.id] = user;
  saveDb(db);
  return user;
}

export function adminDeleteClientUser(userId: string): {
  deletedUser: ClientUser;
  deletedSlugs: string[];
} {
  const db = ensureDb();
  const user = db.users?.[userId];
  if (!user) throw new Error('Cliente não encontrado.');

  const cleanEmail = (user.email || '').trim().toLowerCase();
  const matchingUserIds = new Set<string>([user.id]);

  if (db.users) {
    for (const [uid, candidate] of Object.entries(db.users)) {
      if (
        uid === user.id ||
        (cleanEmail && (candidate.email || '').trim().toLowerCase() === cleanEmail)
      ) {
        matchingUserIds.add(uid);
      }
    }
  }

  const deletedSlugsSet = new Set<string>();

  for (const [slug, qr] of Object.entries(db.dynamicQRs || {})) {
    if (slug === 'demo-restaurante' || slug === 'demo-catalogo') continue;
    const qrOwnerEmail = (qr.ownerEmail || '').trim().toLowerCase();
    const matchesOwner =
      (qr.ownerId && matchingUserIds.has(qr.ownerId)) ||
      (cleanEmail && qrOwnerEmail === cleanEmail);
    if (matchesOwner) {
      delete db.dynamicQRs[slug];
      markDeletedQRSlug(slug);
      deletedSlugsSet.add(slug);
    }
  }

  for (const [slug, menu] of Object.entries(db.menus || {})) {
    if (slug === 'demo-restaurante' || slug === 'demo-catalogo') continue;
    const menuOwnerEmail = (menu.ownerEmail || '').trim().toLowerCase();
    const matchesOwner =
      deletedSlugsSet.has(slug) ||
      (menu.ownerId && matchingUserIds.has(menu.ownerId)) ||
      (cleanEmail && menuOwnerEmail === cleanEmail);
    if (matchesOwner) {
      delete db.menus[slug];
      deletedSlugsSet.add(slug);
    }
  }

  if (db.slugRedirects && deletedSlugsSet.size > 0) {
    for (const [fromSlug, toSlug] of Object.entries(db.slugRedirects)) {
      if (deletedSlugsSet.has(fromSlug) || deletedSlugsSet.has(toSlug)) {
        delete db.slugRedirects[fromSlug];
      }
    }
  }

  if (db.orders) {
    for (const [orderId, order] of Object.entries(db.orders)) {
      const orderOwnerEmail = (order.storeOwnerEmail || '').trim().toLowerCase();
      if (
        deletedSlugsSet.has(order.slug) ||
        (order.storeOwnerId && matchingUserIds.has(order.storeOwnerId)) ||
        (cleanEmail && orderOwnerEmail === cleanEmail)
      ) {
        delete db.orders[orderId];
      }
    }
  }

  if (db.passwordResets) {
    for (const [reqId, resetReq] of Object.entries(db.passwordResets)) {
      const reqEmail = (resetReq.email || '').trim().toLowerCase();
      if (
        matchingUserIds.has(resetReq.userId) ||
        (cleanEmail && reqEmail === cleanEmail)
      ) {
        delete db.passwordResets[reqId];
      }
    }
  }

  if (db.users) {
    for (const uid of Array.from(matchingUserIds)) {
      delete db.users[uid];
      markDeletedUserId(uid);
    }
  }
  if (cleanEmail) {
    markDeletedUserEmail(cleanEmail);
  }

  saveDb(db);
  return {
    deletedUser: user,
    deletedSlugs: Array.from(deletedSlugsSet),
  };
}

export function adminDeleteStore(slug: string): {
  deletedSlug: string;
  deletedTitle: string;
} {
  const cleanSlug = (slug || '').trim().toLowerCase();
  if (!cleanSlug) throw new Error('Slug não informado.');
  if (cleanSlug === 'demo-restaurante' || cleanSlug === 'demo-catalogo') {
    throw new Error(
      'Não é permitido excluir os catálogos oficiais de demonstração.'
    );
  }

  const db = ensureDb();
  const existingMenu = db.menus?.[cleanSlug];
  const existingQR = db.dynamicQRs?.[cleanSlug];

  if (!existingMenu && !existingQR) {
    throw new Error(`Catálogo com slug "/${cleanSlug}" não foi encontrado.`);
  }

  const title = existingMenu?.title || existingQR?.title || cleanSlug;

  if (db.menus && db.menus[cleanSlug]) {
    delete db.menus[cleanSlug];
  }

  if (db.dynamicQRs && db.dynamicQRs[cleanSlug]) {
    delete db.dynamicQRs[cleanSlug];
    markDeletedQRSlug(cleanSlug);
  }

  if (db.slugRedirects) {
    for (const [fromSlug, toSlug] of Object.entries(db.slugRedirects)) {
      if (fromSlug === cleanSlug || toSlug === cleanSlug) {
        delete db.slugRedirects[fromSlug];
      }
    }
  }

  if (db.orders) {
    for (const [orderId, order] of Object.entries(db.orders)) {
      if (order.slug === cleanSlug) {
        delete db.orders[orderId];
      }
    }
  }

  saveDb(db);

  return {
    deletedSlug: cleanSlug,
    deletedTitle: title,
  };
}

export function getAdminSecurityOverview(): {
  resetRequests: PasswordResetRequest[];
  usersSecurity: Array<{
    id: string;
    name: string;
    businessName: string;
    email: string;
    whatsapp: string;
    lastPasswordResetAt?: string;
    pixLockedUntil?: string | null;
    isPixLocked: boolean;
    isSuspended: boolean;
    hasBackupCode: boolean;
    stores: Array<{ slug: string; storeCode: string; title: string; pixKey: string }>;
  }>;
} {
  const db = ensureDb();
  const nowMs = Date.now();
  let modified = false;

  const resetRequests = Object.values(db.passwordResets || {})
    .map((r) => {
      if (
        (r.status === 'pending_admin' || r.status === 'approved_ready') &&
        nowMs > new Date(r.expiresAt).getTime()
      ) {
        r.status = 'expired';
        r.tokenHash = undefined;
        modified = true;
      }
      return r;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  if (modified) saveDb(db);

  const usersSecurity = Object.values(db.users || {})
    .filter((u) => Boolean(u.passwordHash))
    .map((u) => {
      const qrs = getDynamicQRsByOwner(u.id, u.email).filter(
        (q) => q.slug !== 'demo-restaurante' && q.slug !== 'demo-catalogo'
      );
      return {
        id: u.id,
        name: u.name,
        businessName: u.businessName,
        email: u.email,
        whatsapp: u.whatsapp,
        lastPasswordResetAt: u.lastPasswordResetAt,
        pixLockedUntil: u.pixLockedUntil || null,
        isPixLocked: isTimestampActiveFuture(u.pixLockedUntil),
        isSuspended: Boolean(u.isSuspended),
        hasBackupCode: Boolean(u.recoveryCodeHash),
        stores: qrs.map((q) => ({
          slug: q.slug,
          storeCode: q.storeCode || computeStableStoreCode({ id: q.id, slug: q.slug, storeCode: q.storeCode }),
          title: q.title || q.slug,
          pixKey: db.menus[q.slug]?.pixKey || q.qrConfig?.pixKey || '',
        })),
      };
    })
    .sort((a, b) => {
      if (a.isSuspended !== b.isSuspended) return a.isSuspended ? -1 : 1;
      if (a.isPixLocked !== b.isPixLocked) return a.isPixLocked ? -1 : 1;
      return a.businessName.localeCompare(b.businessName, 'pt-BR');
    });

  return { resetRequests, usersSecurity };
}

// ==========================================
// STORE ORDERS & REAL-TIME STOCK INVENTORY
// ==========================================

export interface CreateOrderParams {
  slug: string;
  fallbackSlug?: string;
  customerName: string;
  customerPhone?: string;
  orderMode?: 'table' | 'delivery' | 'pickup' | 'direct';
  tableNumber?: string;
  deliveryAddress?: string;
  paymentMethod?: string;
  items: {
    id: string;
    productCode?: string;
    quantity: number;
    selectedSize?: SelectedSizeItem;
    selectedVariant?: SelectedVariantItem;
    selectedFlavors?: SelectedFlavorItem[];
    flavorPricingRule?: FlavorPricingRule;
    selectedExtras?: SelectedExtraItem[];
  }[];
  deliveryFee?: number;
  notes?: string;
}

function collectSlugAliases(
  db: DatabaseSchema,
  ...rawSlugs: Array<string | undefined>
): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();

  const push = (val?: string | null) => {
    const clean = typeof val === 'string' ? val.trim() : '';
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    ordered.push(clean);
  };

  for (const raw of rawSlugs) {
    const clean = typeof raw === 'string' ? raw.trim() : '';
    if (!clean) continue;
    const eff = resolveEffectiveSlug(clean);
    push(eff);
    push(clean);
    push(db.slugRedirects?.[clean]);
    push(db.slugRedirects?.[eff]);

    const normalized = normalizeFriendlySlug(clean);
    if (normalized) {
      push(resolveEffectiveSlug(normalized));
      push(normalized);
      push(db.slugRedirects?.[normalized]);
    }
    if (clean.toLowerCase() !== clean) {
      push(clean.toLowerCase());
    }
  }

  // Enrich with QR aliases (slug, customSlug, originalSlug, linkedMenuId)
  const snapshot = [...ordered];
  const lowerSet = new Set(snapshot.map((s) => s.toLowerCase()));
  for (const qr of Object.values(db.dynamicQRs || {})) {
    const qrVals = [qr.slug, qr.customSlug, qr.originalSlug, qr.linkedMenuId];
    const matchesQr = qrVals.some(
      (v) => typeof v === 'string' && v.trim() && lowerSet.has(v.trim().toLowerCase())
    );
    if (matchesQr) {
      push(qr.slug);
      push(qr.customSlug);
      push(qr.originalSlug);
      push(qr.linkedMenuId);
      if (qr.slug) push(db.slugRedirects?.[qr.slug]);
    }
  }

  // Enrich with any existing in-memory menu keys matching case-insensitively
  for (const menuKey of Object.keys(db.menus || {})) {
    if (lowerSet.has(menuKey.toLowerCase())) {
      push(menuKey);
    }
  }

  return ordered;
}

function findAssociatedQRForSlugs(
  db: DatabaseSchema,
  aliases: string[]
): DynamicQRRecord | undefined {
  for (const alias of aliases) {
    if (db.dynamicQRs?.[alias]) return db.dynamicQRs[alias];
  }
  const lowerSet = new Set(aliases.map((a) => a.toLowerCase()));
  for (const qr of Object.values(db.dynamicQRs || {})) {
    const qrVals = [qr.slug, qr.customSlug, qr.originalSlug, qr.linkedMenuId];
    if (
      qrVals.some(
        (v) => typeof v === 'string' && v.trim() && lowerSet.has(v.trim().toLowerCase())
      )
    ) {
      return qr;
    }
  }
  return undefined;
}

async function resolveShowcaseForOrderAsync(
  db: DatabaseSchema,
  rawSlug?: string,
  fallbackSlug?: string
): Promise<{ menu: RestaurantMenu; slug: string; qr?: DynamicQRRecord } | null> {
  expireDueQRsIfAny();
  await reconcileCloudSlugMigrations();

  const aliases = collectSlugAliases(db, rawSlug, fallbackSlug);
  if (aliases.length === 0) return null;

  for (const cand of aliases) {
    await syncMenuFromCloud(cand);
    const existing = db.menus[cand];
    if (existing) {
      const qr = findAssociatedQRForSlugs(db, [existing.slug, cand, ...aliases]);
      return {
        menu: existing,
        slug: existing.slug || cand,
        qr,
      };
    }
  }

  // If the QR exists in dynamicQRs (or is a known demo slug) but its menu wasn't
  // persisted to KV yet, auto-provision and persist to cloud so checkout never 404s.
  const qr = findAssociatedQRForSlugs(db, aliases);
  const isKnownDemo = aliases.some(
    (a) => a === 'demo-catalogo' || a === 'demo-restaurante'
  );
  if (qr || isKnownDemo) {
    const targetSlug = resolveEffectiveSlug(qr?.slug || aliases[0]);
    const defaultMode: 'menu' | 'catalog' =
      qr?.type === 'catalog' || targetSlug === 'demo-catalogo'
        ? 'catalog'
        : 'menu';
    const provisioned = getMenuBySlug(targetSlug, defaultMode, qr?.title);
    if (provisioned) {
      await persistMenuToCloud(provisioned);
      return {
        menu: provisioned,
        slug: provisioned.slug,
        qr,
      };
    }
  }

  return null;
}

export interface CreateOrderResult {
  success: boolean;
  error?: string;
  order?: StoreOrder;
  updatedItems?: MenuItem[];
}

export async function createStoreOrder(
  params: CreateOrderParams
): Promise<CreateOrderResult> {
  await syncDbFromCloud();
  const db = ensureDb();
  if (!String(params.slug || '').trim() && !String(params.fallbackSlug || '').trim()) {
    return { success: false, error: 'Identificador da loja não informado.' };
  }

  const resolvedShowcase = await resolveShowcaseForOrderAsync(
    db,
    params.slug,
    params.fallbackSlug
  );
  if (!resolvedShowcase) {
    return { success: false, error: 'Catálogo ou cardápio não encontrado.' };
  }
  const { menu, slug, qr } = resolvedShowcase;

  if (!Array.isArray(params.items) || params.items.length === 0) {
    return { success: false, error: 'Seu carrinho está vazio.' };
  }

  const trimmedCustomerName = String(params.customerName || '').trim();
  if (!trimmedCustomerName) {
    return { success: false, error: 'Informe o seu nome para finalizar o pedido.' };
  }

  const isMenuTableOrder =
    params.orderMode === 'table' && menu.mode !== 'catalog';
  const menuAllowOnSite = menu.allowOnSite ?? menu.mode !== 'catalog';
  if (params.orderMode === 'table' && !menuAllowOnSite) {
    return {
      success: false,
      error: 'Este estabelecimento não trabalha com pedidos na mesa no momento.',
    };
  }
  if (isMenuTableOrder && !String(params.tableNumber || '').trim()) {
    return {
      success: false,
      error: 'Informe o número da sua mesa ou escaneie o QR Code da mesa.',
    };
  }
  if (
    params.orderMode === 'delivery' &&
    !String(params.deliveryAddress || '').trim()
  ) {
    return {
      success: false,
      error: 'Informe o endereço completo para entrega.',
    };
  }

  // 1. Pre-validate stock for limited and unique items
  for (const reqItem of params.items) {
    const target = menu.items.find((i) => i.id === reqItem.id);
    if (!target) continue;
    const reqQty = Math.max(1, Math.floor(reqItem.quantity || 1));
    const stockInfo = getItemStockInfo(target);

    if (stockInfo.stockMode === 'unique') {
      if (
        !target.isAvailable ||
        (typeof target.stockQuantity === 'number' && target.stockQuantity <= 0)
      ) {
        return {
          success: false,
          error: `A peça única "${target.name}" acabou de ser reservada ou esgotou. Atualize seu pedido.`,
        };
      }
    } else if (stockInfo.stockMode === 'limited') {
      const currentStock =
        typeof target.stockQuantity === 'number' ? target.stockQuantity : 0;
      if (currentStock <= 0 || !target.isAvailable) {
        return {
          success: false,
          error: `O produto "${target.name}" acabou de esgotar.`,
        };
      }
      if (currentStock < reqQty) {
        return {
          success: false,
          error: `Restam apenas ${currentStock} unidade(s) de "${target.name}". Ajuste a quantidade no carrinho.`,
        };
      }
    }

    if (reqItem.selectedVariant?.id && Array.isArray(target.variants)) {
      const matchedVariantPre = target.variants.find(
        (v) => v.id === reqItem.selectedVariant?.id
      );
      if (matchedVariantPre && matchedVariantPre.isAvailable === false) {
        return {
          success: false,
          error: `A opção "${matchedVariantPre.label}" de "${target.name}" está indisponível no momento.`,
        };
      }
    }
  }

  const effectiveQR = qr || db.dynamicQRs[slug];
  const isStorePro = Boolean(
    slug === 'demo-restaurante' ||
      slug === 'demo-catalogo' ||
      isProStillValid(effectiveQR) ||
      resolveAccountProEntitlement(
        effectiveQR?.ownerId || menu.ownerId,
        effectiveQR?.ownerEmail || menu.ownerEmail
      ).isPaid
  );
  const isOrderPaidWithPix = Boolean(
    isStorePro &&
      typeof params.paymentMethod === 'string' &&
      params.paymentMethod.toLowerCase().includes('pix')
  );

  // 2. Deduct stock and compile order items
  const orderItems: StoreOrderItem[] = [];
  let subtotal = 0;
  let stockChanged = false;

  for (const reqItem of params.items) {
    const target = menu.items.find((i) => i.id === reqItem.id);
    if (!target) continue;
    const reqQty = Math.max(1, Math.floor(reqItem.quantity || 1));
    let stockDeducted = 0;

    if (target.stockMode === 'unique') {
      stockDeducted = 1;
      target.stockQuantity = 0;
      target.isAvailable = false; // Announcement immediately leaves storefront / marked out of stock
      stockChanged = true;
    } else if (target.stockMode === 'limited') {
      const currentStock =
        typeof target.stockQuantity === 'number' ? target.stockQuantity : 0;
      stockDeducted = Math.min(currentStock, reqQty);
      const newStock = Math.max(0, currentStock - reqQty);
      target.stockQuantity = newStock;
      if (newStock === 0) {
        target.isAvailable = false; // Announcement immediately leaves storefront / marked out of stock
      }
      stockChanged = true;
    }

    const itemPrice = typeof target.price === 'number' ? target.price : 0;

    let resolvedVariant: SelectedVariantItem | undefined;
    let variantEffectiveBasePrice = itemPrice;
    if (
      reqItem.selectedVariant &&
      reqItem.selectedVariant.label &&
      Array.isArray(target.variants) &&
      target.variants.length > 0
    ) {
      const matchedVariant = target.variants.find(
        (v) => v.id === reqItem.selectedVariant?.id
      );
      if (matchedVariant) {
        resolvedVariant = {
          id: matchedVariant.id,
          label: matchedVariant.label,
          groupLabel: matchedVariant.groupLabel || target.variantGroupTitle,
          price:
            typeof matchedVariant.price === 'number' && matchedVariant.price > 0
              ? matchedVariant.price
              : undefined,
        };
        if (resolvedVariant.price) {
          variantEffectiveBasePrice = resolvedVariant.price;
        }
      }
    }

    let resolvedSize: SelectedSizeItem | undefined;
    if (reqItem.selectedSize && reqItem.selectedSize.name) {
      const matchedSize = (target.sizes || []).find(
        (s) => s.id === reqItem.selectedSize?.id
      );
      resolvedSize = matchedSize
        ? { id: matchedSize.id, name: matchedSize.name, price: matchedSize.price }
        : {
            id: reqItem.selectedSize.id || reqItem.selectedSize.name,
            name: reqItem.selectedSize.name,
            price: Number(reqItem.selectedSize.price) || 0,
          };
    }

    const selectedFlavors: SelectedFlavorItem[] = [];
    if (Array.isArray(reqItem.selectedFlavors)) {
      for (const fl of reqItem.selectedFlavors) {
        if (!fl || !fl.name) continue;
        const fromMenuFlavors = (menu.flavors || []).find((f) => f.id === fl.id);
        const fromMenuItems = (menu.items || []).find((it) => it.id === fl.id);
        const authoritativePrice = fromMenuFlavors
          ? Number(fromMenuFlavors.price) || 0
          : fromMenuItems
          ? Number(fromMenuItems.price) || 0
          : Number(fl.price) || 0;
        selectedFlavors.push({
          id: fl.id || fl.name,
          name: fl.name,
          price: authoritativePrice,
        });
      }
    }

    const selectedExtras: SelectedExtraItem[] = [];
    if (Array.isArray(reqItem.selectedExtras)) {
      for (const ex of reqItem.selectedExtras) {
        if (ex && ex.name && typeof ex.price === 'number') {
          const fromMenuExtra = (menu.extras || []).find((e) => e.id === ex.id);
          selectedExtras.push({
            id: ex.id || ex.name,
            name: ex.name,
            price: fromMenuExtra ? Number(fromMenuExtra.price) || 0 : ex.price,
          });
        }
      }
    }

    const pricingRule: FlavorPricingRule =
      target.flavorPricingRule || reqItem.flavorPricingRule || 'highest';
    const { unitPrice: baseCalculatedPrice } = calculateCustomizedUnitPrice({
      baseItemPrice: variantEffectiveBasePrice,
      selectedSize: resolvedSize,
      selectedFlavors,
      flavorPricingRule: pricingRule,
      selectedExtras,
    });
    const pixPct =
      isOrderPaidWithPix &&
      typeof target.pixDiscountPercent === 'number' &&
      Number.isFinite(target.pixDiscountPercent) &&
      target.pixDiscountPercent >= 1
        ? Math.min(70, Math.round(target.pixDiscountPercent))
        : 0;
    const unitCalculatedPrice =
      pixPct > 0
        ? Number((baseCalculatedPrice * (1 - pixPct / 100)).toFixed(2))
        : baseCalculatedPrice;

    subtotal += unitCalculatedPrice * reqQty;

    const resolvedProductCode =
      normalizeProductCode(reqItem.productCode) ||
      resolveItemProductCode(target, menu.items);

    orderItems.push({
      id: target.id,
      productCode: resolvedProductCode,
      name: target.name,
      price: unitCalculatedPrice,
      quantity: reqQty,
      stockMode: target.stockMode || 'unlimited',
      stockDeducted,
      selectedSize: resolvedSize,
      selectedVariant: resolvedVariant,
      selectedFlavors: selectedFlavors.length > 0 ? selectedFlavors : undefined,
      flavorPricingRule: selectedFlavors.length > 0 ? pricingRule : undefined,
      selectedExtras: selectedExtras.length > 0 ? selectedExtras : undefined,
    });
  }

  if (stockChanged) {
    menu.updatedAt = new Date().toISOString();
    saveMenu(menu);
    await persistMenuToCloud(menu);
  }

  const orderId = `PED-${Date.now().toString().slice(-6)}`;
  const nowIso = new Date().toISOString();
  const rawDeliveryFee =
    typeof params.deliveryFee === 'number' && params.deliveryFee >= 0
      ? params.deliveryFee
      : params.orderMode === 'delivery' && menu.deliveryFee
      ? menu.deliveryFee
      : 0;
  const deliveryFee = Number(rawDeliveryFee.toFixed(2));
  const total = Number((subtotal + deliveryFee).toFixed(2));

  const order: StoreOrder = {
    id: orderId,
    slug: menu.slug,
    storeTitle: menu.title,
    storeOwnerId: menu.ownerId,
    storeOwnerEmail: menu.ownerEmail,
    customerName: String(params.customerName || '').trim() || 'Cliente WhatsApp',
    customerPhone: params.customerPhone ? String(params.customerPhone).trim() : undefined,
    orderMode: params.orderMode || 'direct',
    tableNumber: params.tableNumber ? String(params.tableNumber).trim() : undefined,
    deliveryAddress: params.deliveryAddress
      ? String(params.deliveryAddress).trim()
      : undefined,
    paymentMethod:
      String(params.paymentMethod || '').trim() || 'A combinar pelo WhatsApp',
    items: orderItems,
    subtotal: Number(subtotal.toFixed(2)),
    deliveryFee,
    total,
    status: 'pending',
    createdAt: nowIso,
    updatedAt: nowIso,
    notes: params.notes ? String(params.notes).trim() : undefined,
  };

  db.orders = db.orders || {};
  db.orders[orderId] = order;
  saveDb(db);
  await persistSliceToCloud('orders');

  sendExternalMobilePush(
    `📦 Novo Pedido #${orderId} - ${menu.title}`,
    `${order.customerName} fechou um pedido de R$ ${total.toFixed(2)} (${orderItems.length} itens).`,
    'package,shopping_bags'
  );

  return {
    success: true,
    order,
    updatedItems: menu.items,
  };
}

function isUserStoreOrderManager(
  db: DatabaseSchema,
  user: ClientUser,
  storeSlug: string,
  ownerId?: string,
  ownerEmail?: string
): boolean {
  const userEmailLower = user.email?.toLowerCase();
  const isOwner = Boolean(
    (ownerId && ownerId === user.id) ||
      (ownerEmail && userEmailLower && ownerEmail.toLowerCase() === userEmailLower)
  );
  if (isOwner) return true;

  const aliases = collectSlugAliases(db, storeSlug);
  const isStoreOwnerInMenu = aliases.some((alias) => {
    const candidate = db.menus?.[alias];
    return Boolean(
      candidate &&
        ((candidate.ownerId && candidate.ownerId === user.id) ||
          (candidate.ownerEmail &&
            userEmailLower &&
            candidate.ownerEmail.toLowerCase() === userEmailLower))
    );
  });
  if (isStoreOwnerInMenu) return true;

  const isMasterAdmin =
    userEmailLower ===
    (process.env.ADMIN_USERNAME || 'spotqr-admin').toLowerCase();
  return isMasterAdmin;
}

export async function confirmStoreOrder(params: {
  orderId: string;
  user?: ClientUser | null;
  isAdmin?: boolean;
}): Promise<{ success: boolean; error?: string; order?: StoreOrder }> {
  await syncDbFromCloud();
  const db = ensureDb();
  db.orders = db.orders || {};
  const order = db.orders[params.orderId];
  if (!order) {
    return { success: false, error: 'Pedido não encontrado.' };
  }

  if (
    !params.isAdmin &&
    params.user &&
    !isUserStoreOrderManager(
      db,
      params.user,
      order.slug,
      order.storeOwnerId,
      order.storeOwnerEmail
    )
  ) {
    return {
      success: false,
      error: 'Você não tem permissão para confirmar este pedido.',
    };
  }

  order.status = 'confirmed';
  order.confirmedAt = new Date().toISOString();
  order.updatedAt = new Date().toISOString();
  saveDb(db);
  await persistSliceToCloud('orders');

  return { success: true, order };
}

export async function cancelStoreOrder(params: {
  orderId: string;
  user?: ClientUser | null;
  isAdmin?: boolean;
}): Promise<{
  success: boolean;
  error?: string;
  order?: StoreOrder;
  updatedItems?: MenuItem[];
}> {
  await syncDbFromCloud();
  const db = ensureDb();
  db.orders = db.orders || {};
  const order = db.orders[params.orderId];
  if (!order) {
    return { success: false, error: 'Pedido não encontrado.' };
  }

  if (
    !params.isAdmin &&
    params.user &&
    !isUserStoreOrderManager(
      db,
      params.user,
      order.slug,
      order.storeOwnerId,
      order.storeOwnerEmail
    )
  ) {
    return {
      success: false,
      error: 'Você não tem permissão para cancelar este pedido.',
    };
  }

  if (order.status === 'cancelled') {
    return { success: true, order };
  }

  order.status = 'cancelled';
  order.cancelledAt = new Date().toISOString();
  order.updatedAt = new Date().toISOString();

  // Restore inventory and put product back on air
  let updatedItems: MenuItem[] | undefined;
  const resolvedOrderMenu = await resolveShowcaseForOrderAsync(db, order.slug);
  const menu = resolvedOrderMenu?.menu || db.menus[order.slug];
  if (menu) {
    let stockRestored = false;
    for (const ordItem of order.items) {
      if (
        typeof ordItem.stockDeducted === 'number' &&
        ordItem.stockDeducted > 0
      ) {
        const target = menu.items.find((i) => i.id === ordItem.id);
        if (target) {
          if (target.stockMode === 'unique') {
            target.stockQuantity = 1;
            target.isAvailable = true; // Returns to air!
            stockRestored = true;
          } else if (target.stockMode === 'limited') {
            const currentStock =
              typeof target.stockQuantity === 'number'
                ? target.stockQuantity
                : 0;
            target.stockQuantity = currentStock + ordItem.stockDeducted;
            if (target.stockQuantity > 0) {
              target.isAvailable = true; // Returns to air!
            }
            stockRestored = true;
          }
        }
      }
    }

    if (stockRestored) {
      menu.updatedAt = new Date().toISOString();
      saveMenu(menu);
      await persistMenuToCloud(menu);
      updatedItems = menu.items;
    }
  }

  saveDb(db);
  await persistSliceToCloud('orders');

  return { success: true, order, updatedItems };
}

export async function getStoreOrders(
  slug: string,
  user?: ClientUser | null,
  isAdmin?: boolean
): Promise<{
  success: boolean;
  error?: string;
  orders: StoreOrder[];
  pendingCount: number;
}> {
  await syncDbFromCloud();
  const db = ensureDb();
  db.orders = db.orders || {};

  expireDueQRsIfAny();
  await reconcileCloudSlugMigrations();
  const cleanSlug = String(slug || '').trim();
  const slugAliases = collectSlugAliases(db, cleanSlug);
  const aliasLowerSet = new Set(slugAliases.map((s) => s.toLowerCase()));
  for (const cand of slugAliases) {
    if (!db.menus[cand]) {
      await syncMenuFromCloud(cand);
    }
  }
  const allOrders = Object.values(db.orders).filter(
    (o) => o.slug === cleanSlug || aliasLowerSet.has(String(o.slug || '').toLowerCase())
  );

  if (!isAdmin && user && allOrders.length > 0) {
    const first = allOrders[0];
    if (
      !isUserStoreOrderManager(
        db,
        user,
        cleanSlug,
        first.storeOwnerId,
        first.storeOwnerEmail
      )
    ) {
      return {
        success: false,
        error: 'Acesso negado aos pedidos desta loja.',
        orders: [],
        pendingCount: 0,
      };
    }
  }

  const sorted = allOrders.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const pendingCount = sorted.filter((o) => o.status === 'pending').length;

  return { success: true, orders: sorted, pendingCount };
}

export async function getUserOrdersOverview(
  user: ClientUser
): Promise<Record<string, { total: number; pending: number }>> {
  await syncDbFromCloud();
  const db = ensureDb();
  db.orders = db.orders || {};

  const result: Record<string, { total: number; pending: number }> = {};
  const userStores = getDynamicQRsByOwner(user.id, user.email);
  const userSlugs = new Set(userStores.map((s) => s.slug));

  for (const o of Object.values(db.orders)) {
    if (
      userSlugs.has(o.slug) ||
      o.storeOwnerId === user.id ||
      o.storeOwnerEmail?.toLowerCase() === user.email?.toLowerCase()
    ) {
      if (!result[o.slug]) {
        result[o.slug] = { total: 0, pending: 0 };
      }
      result[o.slug].total += 1;
      if (o.status === 'pending') {
        result[o.slug].pending += 1;
      }
    }
  }

  return result;
}

export function normalizeReferralCode(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
}

export function getOrCreateUserReferralCode(user: ClientUser): string {
  if (user.referralCode && user.referralCode.trim()) {
    return user.referralCode.trim().toLowerCase();
  }
  const db = ensureDb();
  if (!db.users) db.users = {};

  const base =
    normalizeReferralCode(user.businessName) ||
    normalizeReferralCode(user.name) ||
    'parceiro';

  let candidate = base;
  let counter = 1;
  const existingCodes = new Set(
    Object.values(db.users)
      .map((u) => (u.referralCode || '').trim().toLowerCase())
      .filter(Boolean)
  );

  while (existingCodes.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter++;
  }

  user.referralCode = candidate;
  db.users[user.id] = user;
  saveDb(db);
  return candidate;
}

export function updateUserPix(
  userId: string,
  pixKey: string,
  pixType: PixKeyType
): ClientUser {
  const db = ensureDb();
  if (!db.users) db.users = {};
  const user = db.users[userId];
  if (!user) {
    throw new Error('Usuário não encontrado.');
  }

  const cleanPix = (pixKey || '').trim();
  if (!cleanPix) {
    throw new Error('A chave PIX é obrigatória para participar do programa.');
  }

  user.pixKey = cleanPix;
  user.pixType = pixType;
  user.pixUpdatedAt = new Date().toISOString();
  if (!user.referralCode) {
    getOrCreateUserReferralCode(user);
  }

  db.users[userId] = user;
  saveDb(db);
  return user;
}

export function findUserByReferralCode(code: string): ClientUser | null {
  if (!code) return null;
  const db = ensureDb();
  const clean = code.trim().toLowerCase();
  const direct = Object.values(db.users || {}).find(
    (u) => (u.referralCode || '').trim().toLowerCase() === clean
  );
  if (direct) return direct;

  // By store slug owned by user
  const matchingQR = Object.values(db.dynamicQRs || {}).find(
    (q) => q.slug.toLowerCase() === clean
  );
  if (matchingQR?.ownerId && db.users && db.users[matchingQR.ownerId]) {
    return db.users[matchingQR.ownerId];
  }
  return null;
}

export interface PendingAffiliatePayoutGroup {
  affiliateId: string;
  affiliateName: string;
  affiliateEmail: string;
  affiliateWhatsapp: string;
  pixKey: string;
  pixType: PixKeyType;
  conversions: ReferralConversion[];
  totalAmount: number;
  count: number;
}

export function getPendingAffiliatePayouts(): PendingAffiliatePayoutGroup[] {
  const db = ensureDb();
  const allConversions = Object.values(db.referralConversions || {});
  const pendingConversions = allConversions.filter(
    (c) => c.status === 'pending'
  );

  const groups: Record<string, PendingAffiliatePayoutGroup> = {};

  for (const c of pendingConversions) {
    const affiliate = (db.users && db.users[c.affiliateId]) || null;
    const affId = c.affiliateId;
    if (!groups[affId]) {
      groups[affId] = {
        affiliateId: affId,
        affiliateName: affiliate?.name || c.affiliateName || 'Afiliado',
        affiliateEmail: affiliate?.email || '',
        affiliateWhatsapp: affiliate?.whatsapp || c.affiliateWhatsapp || '',
        pixKey: affiliate?.pixKey || '',
        pixType: affiliate?.pixType || 'email',
        conversions: [],
        totalAmount: 0,
        count: 0,
      };
    }
    groups[affId].conversions.push(c);
    groups[affId].totalAmount += c.commissionAmount || 10.0;
    groups[affId].count += 1;
  }

  // ONLY return affiliates with actual pending conversions (> 0)
  return Object.values(groups).filter((g) => g.count > 0 && g.totalAmount > 0);
}

export function recordAffiliatePayout(
  affiliateId: string,
  receiptUrl: string,
  receiptName?: string,
  adminNotes?: string
): AffiliatePayout {
  const db = ensureDb();
  if (!db.referralConversions) db.referralConversions = {};
  if (!db.affiliatePayouts) db.affiliatePayouts = {};

  const affiliate = (db.users && db.users[affiliateId]) || null;
  if (!affiliate) {
    throw new Error('Afiliado não encontrado.');
  }

  const pendingForAffiliate = Object.values(db.referralConversions).filter(
    (c) => c.affiliateId === affiliateId && c.status === 'pending'
  );

  if (pendingForAffiliate.length === 0) {
    throw new Error('Não há comissões pendentes para este afiliado.');
  }

  const now = new Date().toISOString();
  const payoutId = `payout_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const totalAmount = pendingForAffiliate.reduce(
    (sum, c) => sum + (c.commissionAmount || 10.0),
    0
  );

  const payout: AffiliatePayout = {
    id: payoutId,
    affiliateId,
    affiliateName: affiliate.name,
    affiliateWhatsapp: affiliate.whatsapp,
    pixKey: affiliate.pixKey || '',
    pixType: affiliate.pixType || 'email',
    conversionIds: pendingForAffiliate.map((c) => c.id),
    totalConversions: pendingForAffiliate.length,
    totalAmount,
    receiptUrl,
    receiptName: receiptName || 'comprovante_pix.png',
    paidAt: now,
    adminNotes,
  };

  // Mark all pending conversions as paid
  for (const c of pendingForAffiliate) {
    c.status = 'paid';
    c.payoutId = payoutId;
    c.paidAt = now;
  }

  db.affiliatePayouts[payoutId] = payout;
  saveDb(db);

  createDeveloperNotification({
    type: 'affiliate_payout',
    title: `💸 PIX de Comissão Enviado! (R$ ${totalAmount
      .toFixed(2)
      .replace('.', ',')})`,
    message: `Comprovante anexado para ${affiliate.name}. ${payout.totalConversions} indicações quitadas no valor de R$ ${totalAmount.toFixed(2)}.`,
    amount: totalAmount,
    clientName: affiliate.name,
    contact: affiliate.whatsapp,
  });

  return payout;
}

export function getAllAffiliatePayouts(): AffiliatePayout[] {
  const db = ensureDb();
  return Object.values(db.affiliatePayouts || {}).sort(
    (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
  );
}

export function getAffiliateDashboardData(userId: string) {
  const db = ensureDb();
  const user = (db.users && db.users[userId]) || null;
  if (!user) return null;

  const code = getOrCreateUserReferralCode(user);
  const cleanCode = code.trim().toLowerCase();

  // Users referred by this code
  const referredUsers = Object.values(db.users || {}).filter(
    (u) => (u.referredBy || '').trim().toLowerCase() === cleanCode
  );

  // Conversions for this affiliate
  const conversions = Object.values(db.referralConversions || {}).filter(
    (c) =>
      c.affiliateId === userId ||
      (c.affiliateCode && c.affiliateCode.trim().toLowerCase() === cleanCode)
  );

  const pendingBalance = conversions
    .filter((c) => c.status === 'pending')
    .reduce((sum, c) => sum + (c.commissionAmount || 10.0), 0);

  const paidBalance = conversions
    .filter((c) => c.status === 'paid')
    .reduce((sum, c) => sum + (c.commissionAmount || 10.0), 0);

  // Payouts received by this affiliate
  const payouts = Object.values(db.affiliatePayouts || {})
    .filter((p) => p.affiliateId === userId)
    .sort(
      (a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()
    );

  return {
    referralCode: code,
    hasPixConfigured: Boolean(user.pixKey && user.pixKey.trim()),
    pixKey: user.pixKey || '',
    pixType: user.pixType || 'email',
    stats: {
      referredTotal: referredUsers.length,
      referredPaid: conversions.length,
      pendingBalance,
      paidBalance,
    },
    conversions: conversions.map((c) => ({
      id: c.id,
      customerName: c.referredUserName,
      date: c.createdAt,
      status: c.status,
      commission: c.commissionAmount || 10.0,
      paidAt: c.paidAt,
    })),
    payouts,
  };
}

// ============================================================
// BUSINESS SEGMENT PROFILE, LINKTREE PRO & PRICING CALCULATOR
// ============================================================

export function updateClientBusinessSegment(
  userId: string,
  email: string,
  segment: BusinessSegmentId
): ClientUser | null {
  const db = ensureDb();
  if (!db.users) return null;
  const cleanEmail = String(email || '').trim().toLowerCase();
  const target =
    db.users[userId] ||
    Object.values(db.users).find(
      (u) => u.email.trim().toLowerCase() === cleanEmail
    );
  if (!target) return null;
  target.businessSegment = segment;
  db.users[target.id] = target;
  saveDb(db);
  return target;
}

export function isUserProActive(
  userId?: string,
  email?: string,
  isAdmin?: boolean
): boolean {
  if (isAdmin) return true;
  if (!userId && !email) return false;
  const account = resolveAccountProEntitlement(userId, email);
  if (account.isPaid) return true;
  const userQRs = getDynamicQRsByOwner(userId || '', email);
  return userQRs.some((q) => isProStillValid(q));
}

export function getSuggestedSegmentForUser(
  user?: Pick<ClientUser, 'id' | 'email' | 'businessName' | 'businessSegment'> | null
): BusinessSegmentId {
  if (user?.businessSegment && isValidBusinessSegment(user.businessSegment)) {
    return user.businessSegment;
  }
  const db = ensureDb();
  const userQRs = user ? getDynamicQRsByOwner(user.id, user.email) : [];
  const primaryQr = userQRs.find((q) => isProStillValid(q)) || userQRs[0];
  const primaryMenu = primaryQr ? db.menus?.[primaryQr.slug] : undefined;
  const combinedText = [
    user?.businessName || '',
    primaryQr?.title || '',
    primaryMenu?.title || '',
    primaryMenu?.description || '',
    ...(primaryMenu?.categories?.map((c) => c.name) || []),
    ...(primaryMenu?.items?.slice(0, 6).map((i) => i.name) || []),
  ].join(' ');
  const fallbackMode =
    primaryMenu?.mode ||
    (primaryQr?.type === 'catalog'
      ? 'catalog'
      : primaryQr?.type === 'menu'
      ? 'menu'
      : undefined);
  return inferBusinessSegmentFromText(combinedText, fallbackMode);
}

const LINKTREE_SLUG_INDEX_CLOUD_KEY = 'spotqr:linktree_slug_index';
const LINKTREE_BACKUP_KEY_PREFIX = 'spotqr:linktree_backup:';

function parseLinktreeJson(raw: unknown): LinktreeConfig | null {
  if (typeof raw !== 'string' || !raw) return null;
  try {
    const parsed = JSON.parse(raw) as LinktreeConfig;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function isLinktreeCustomizedConfig(cfg?: LinktreeConfig | null): boolean {
  if (!cfg) return false;
  if (cfg.avatarUrl && cfg.avatarUrl.trim().length > 0) return true;
  if (cfg.themePreset && cfg.themePreset !== 'midnight_neon' && cfg.themePreset !== 'emerald_pro') {
    return true;
  }
  if (cfg.slug && cfg.storeSlug && cfg.slug !== cfg.storeSlug) return true;
  if ((cfg.customLinks?.length || 0) > 3) return true;
  if ((cfg.socialLinks?.length || 0) > 2) return true;
  return false;
}

export async function syncLinktreeSlugIndexFromCloud(): Promise<boolean> {
  if (!getCloudKVConfig()) return true;
  const { ok, result: raw } = await kvRequestWithStatus([
    'GET',
    LINKTREE_SLUG_INDEX_CLOUD_KEY,
  ]);
  if (!ok) return false;
  if (typeof raw !== 'string' || !raw) return true;
  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (parsed && typeof parsed === 'object') {
      const db = ensureDb();
      db.linktreeSlugIndex = { ...(db.linktreeSlugIndex || {}), ...parsed };
      saveDb(db);
    }
  } catch {
    // Ignore malformed slug index
  }
  return true;
}

export async function persistLinktreeSlugIndexToCloud(): Promise<void> {
  if (!getCloudKVConfig()) return;
  const db = ensureDb();
  await kvRequest([
    'SET',
    LINKTREE_SLUG_INDEX_CLOUD_KEY,
    JSON.stringify(db.linktreeSlugIndex || {}),
  ]);
}

export async function syncLinktreeFromCloud(backingSlug: string): Promise<{
  ok: boolean;
  found: boolean;
  source: 'cloud' | 'backup' | 'none';
  errorCode?: string;
}> {
  if (!backingSlug || !getCloudKVConfig()) {
    return { ok: true, found: false, source: 'none' };
  }
  const { ok, result: results, errorCode } = await kvRequestWithStatus([
    'MGET',
    `spotqr:linktree:${backingSlug}`,
    `${LINKTREE_BACKUP_KEY_PREFIX}${backingSlug}`,
  ]);
  if (!ok) return { ok: false, found: false, source: 'none', errorCode };

  const primary = Array.isArray(results) ? parseLinktreeJson(results[0]) : null;
  const backup = Array.isArray(results) ? parseLinktreeJson(results[1]) : null;
  const chosen = primary || backup;
  if (!chosen) return { ok: true, found: false, source: 'none' };

  const db = ensureDb();
  db.linktrees = db.linktrees || {};
  db.linktrees[backingSlug] = chosen;
  saveDb(db);

  // Heal primary key seamlessly if restored from backup
  if (!primary && backup) {
    await kvRequest([
      'SET',
      `spotqr:linktree:${backingSlug}`,
      JSON.stringify(backup),
    ]);
  }

  return {
    ok: true,
    found: true,
    source: primary ? 'cloud' : 'backup',
  };
}

export async function persistLinktreeToCloud(
  config: LinktreeConfig,
  options?: { updateBackup?: boolean }
): Promise<boolean> {
  const storageKey = config?.storeSlug || config?.slug;
  if (!storageKey || !getCloudKVConfig()) return false;
  const serialized = JSON.stringify(config);
  const res = await kvRequestWithStatus([
    'SET',
    `spotqr:linktree:${storageKey}`,
    serialized,
  ]);
  if (!res.ok) return false;

  if (options?.updateBackup && isLinktreeCustomizedConfig(config)) {
    await kvRequestWithStatus([
      'SET',
      `${LINKTREE_BACKUP_KEY_PREFIX}${storageKey}`,
      serialized,
    ]);
  }
  return true;
}

function setLinktreeSlugMappingInDb(
  db: DatabaseSchema,
  newBioSlug: string,
  backingSlug: string
): void {
  db.linktreeSlugIndex = db.linktreeSlugIndex || {};
  // Remove previous custom mapping pointing to this same backingSlug so unused names are freed
  for (const [mappedSlug, target] of Object.entries(db.linktreeSlugIndex)) {
    if (target === backingSlug && mappedSlug !== newBioSlug) {
      delete db.linktreeSlugIndex[mappedSlug];
    }
  }
  if (newBioSlug && newBioSlug !== backingSlug) {
    db.linktreeSlugIndex[newBioSlug] = backingSlug;
  } else if (newBioSlug === backingSlug) {
    delete db.linktreeSlugIndex[newBioSlug];
  }
}

export async function isLinktreeBioSlugAvailableAsync(
  rawCandidate: string,
  backingSlug: string
): Promise<{ available: boolean; normalized: string; reason?: string }> {
  await syncDbFromCloud();
  await syncLinktreeSlugIndexFromCloud();

  const db = ensureDb();
  const normalized = normalizeFriendlySlug(rawCandidate);
  const isPortfolio = isDeveloperPortfolioSlug(
    backingSlug,
    db.developerSettings?.portfolioBioSlug
  );

  const fmt = isValidFriendlySlugFormat(normalized, {
    allowPortfolioAliases: isPortfolio,
  });
  if (!fmt.valid) {
    return { available: false, normalized, reason: fmt.reason };
  }

  // If this candidate resolves to the caller's own Linktree, it's valid
  const indexedTarget = db.linktreeSlugIndex?.[normalized];
  if (indexedTarget && indexedTarget !== backingSlug) {
    return {
      available: false,
      normalized,
      reason: 'Este endereço de Linktree já está em uso por outra página.',
    };
  }

  if (
    isDeveloperPortfolioSlug(normalized, db.developerSettings?.portfolioBioSlug) &&
    !isPortfolio
  ) {
    return {
      available: false,
      normalized,
      reason: 'Este link já pertence a outra página oficial.',
    };
  }

  // Avoid colliding with another store's slug (allow if it matches this store's own slug)
  if (normalized !== backingSlug) {
    const ownedBySameStore =
      db.dynamicQRs?.[backingSlug]?.slug === normalized ||
      db.dynamicQRs?.[backingSlug]?.customSlug === normalized ||
      db.slugRedirects?.[normalized] === backingSlug;

    if (
      !ownedBySameStore &&
      (db.dynamicQRs?.[normalized] ||
        db.menus?.[normalized] ||
        db.slugRedirects?.[normalized])
    ) {
      return {
        available: false,
        normalized,
        reason: 'Este link já está em uso por outro catálogo/cardápio.',
      };
    }
  }

  return { available: true, normalized };
}

export async function resolveLinktreeForStoreAsync(rawSlug: string): Promise<{
  linktree: LinktreeConfig;
  storeSlug: string;
  bioSlug: string;
  storeMode: 'menu' | 'catalog';
  storeTitle: string;
  isPro: boolean;
  cloudSyncOk: boolean;
  foundInStorage: boolean;
  source: 'cloud' | 'backup' | 'memory' | 'fallback_default';
  syncError?: string;
  qr?: DynamicQRRecord;
  menu?: RestaurantMenu;
} | null> {
  const db = ensureDb();
  const trimmedRaw = String(rawSlug || '').trim().toLowerCase();
  const cleanRaw = normalizeFriendlySlug(rawSlug) || trimmedRaw;

  let fastOk = true;
  let fastSyncError: string | undefined;
  let fastFound = false;
  let fastSource: 'cloud' | 'backup' | 'memory' | 'fallback_default' = 'fallback_default';

  // Single-round-trip MGET for settings, slug index, and portfolio primary + backup
  if (getCloudKVConfig()) {
    const fastRes = await kvRequestWithStatus([
      'MGET',
      'spotqr:settings',
      LINKTREE_SLUG_INDEX_CLOUD_KEY,
      `spotqr:linktree:${DEVELOPER_PORTFOLIO_SLUG}`,
      `${LINKTREE_BACKUP_KEY_PREFIX}${DEVELOPER_PORTFOLIO_SLUG}`,
    ]);
    fastOk = fastRes.ok;
    fastSyncError = fastRes.errorCode;

    if (fastRes.ok && Array.isArray(fastRes.result)) {
      let modified = false;
      if (typeof fastRes.result[0] === 'string' && fastRes.result[0]) {
        try {
          const parsedSettings = JSON.parse(fastRes.result[0]) as DeveloperSettings;
          db.developerSettings = {
            ...initialData.developerSettings,
            ...parsedSettings,
          };
          modified = true;
        } catch {
          // ignore
        }
      }
      if (typeof fastRes.result[1] === 'string' && fastRes.result[1]) {
        try {
          const parsedIndex = JSON.parse(fastRes.result[1]) as Record<string, string>;
          if (parsedIndex && typeof parsedIndex === 'object') {
            db.linktreeSlugIndex = { ...(db.linktreeSlugIndex || {}), ...parsedIndex };
            modified = true;
          }
        } catch {
          // ignore
        }
      }

      const portPrimary = parseLinktreeJson(fastRes.result[2]);
      const portBackup = parseLinktreeJson(fastRes.result[3]);
      const chosenPort = portPrimary || portBackup;
      if (chosenPort) {
        db.linktrees = db.linktrees || {};
        db.linktrees[DEVELOPER_PORTFOLIO_SLUG] = chosenPort;
        fastFound = true;
        fastSource = portPrimary ? 'cloud' : 'backup';
        modified = true;

        if (!portPrimary && portBackup) {
          await kvRequestWithStatus([
            'SET',
            `spotqr:linktree:${DEVELOPER_PORTFOLIO_SLUG}`,
            JSON.stringify(portBackup),
          ]);
        }
      }
      if (modified) saveDb(db);
    }
  }

  const indexedTarget =
    db.linktreeSlugIndex?.[cleanRaw] || db.linktreeSlugIndex?.[trimmedRaw];

  const isPortfolio =
    isDeveloperPortfolioSlug(cleanRaw, db.developerSettings?.portfolioBioSlug) ||
    indexedTarget === DEVELOPER_PORTFOLIO_SLUG;

  if (isPortfolio) {
    db.linktrees = db.linktrees || {};
    let existing = db.linktrees[DEVELOPER_PORTFOLIO_SLUG];

    // If cold cache wasn't hit by fast MGET yet, inspect once cleanly
    if (!existing && fastOk && getCloudKVConfig()) {
      const retryPort = await syncLinktreeFromCloud(DEVELOPER_PORTFOLIO_SLUG);
      if (retryPort.found) {
        existing = db.linktrees[DEVELOPER_PORTFOLIO_SLUG];
        fastFound = true;
        fastSource = retryPort.source === 'backup' ? 'backup' : 'cloud';
      }
    }

    if (existing && !fastFound) {
      fastSource = 'memory';
      fastFound = true;
    }

    const defaults = createDefaultPortfolioLinktreeConfig({
      developerName: db.developerSettings?.developerName,
      agencyHeadline: db.developerSettings?.agencyHeadline,
      developerWhatsapp: db.developerSettings?.developerWhatsapp,
      developerEmail: db.developerSettings?.developerEmail,
    });
    const activeBioSlug =
      db.developerSettings?.portfolioBioSlug ||
      (existing?.slug && existing.slug !== DEVELOPER_PORTFOLIO_SLUG
        ? existing.slug
        : undefined) ||
      DEVELOPER_PORTFOLIO_SLUG;

    const merged: LinktreeConfig = existing
      ? {
          ...defaults,
          ...existing,
          slug: activeBioSlug,
          storeSlug: DEVELOPER_PORTFOLIO_SLUG,
          linktreeMode: 'portfolio',
          lockFirstCatalogLink: false,
          customLinks: Array.isArray(existing.customLinks)
            ? existing.customLinks
            : defaults.customLinks,
          socialLinks: Array.isArray(existing.socialLinks)
            ? existing.socialLinks
            : defaults.socialLinks,
        }
      : { ...defaults, slug: activeBioSlug, storeSlug: DEVELOPER_PORTFOLIO_SLUG };

    return {
      linktree: merged,
      storeSlug: DEVELOPER_PORTFOLIO_SLUG,
      bioSlug: activeBioSlug,
      storeMode: 'catalog',
      storeTitle: merged.displayName,
      isPro: true,
      cloudSyncOk: fastOk,
      foundInStorage: fastFound,
      source: existing ? fastSource : 'fallback_default',
      syncError: fastSyncError,
    };
  }

  await syncDbFromCloud();
  const lookupSlug = indexedTarget || rawSlug;
  const resolved = await resolveShowcaseForOrderAsync(db, lookupSlug);
  if (!resolved) {
    return null;
  }

  const storeSlug = resolved.slug;
  const qr = resolved.qr || findAssociatedQRForSlugs(db, [lookupSlug, storeSlug]);
  const menu = resolved.menu;
  const storeMode: 'menu' | 'catalog' =
    menu?.mode === 'catalog' || qr?.type === 'catalog' ? 'catalog' : 'menu';
  const storeTitle = menu?.title || qr?.title || storeSlug;

  const isPro = Boolean(
    storeSlug === 'demo-restaurante' ||
      storeSlug === 'demo-catalogo' ||
      isProStillValid(qr) ||
      resolveAccountProEntitlement(
        qr?.ownerId || menu?.ownerId,
        qr?.ownerEmail || menu?.ownerEmail
      ).isPaid
  );

  db.linktrees = db.linktrees || {};
  const aliases = collectSlugAliases(
    db,
    lookupSlug,
    storeSlug,
    qr?.slug,
    qr?.customSlug,
    qr?.originalSlug,
    qr?.linkedMenuId
  );

  let existing: LinktreeConfig | undefined;
  let allCloudSyncsOk = fastOk;
  let storeSource: 'cloud' | 'backup' | 'memory' | 'fallback_default' = 'fallback_default';
  let storeSyncError = fastSyncError;
  for (const cand of aliases) {
    const ltSync = await syncLinktreeFromCloud(cand);
    if (!ltSync.ok) {
      allCloudSyncsOk = false;
      storeSyncError = ltSync.errorCode || storeSyncError;
    }
    if (db.linktrees[cand]) {
      existing = db.linktrees[cand];
      storeSource =
        ltSync.source === 'backup'
          ? 'backup'
          : ltSync.found
          ? 'cloud'
          : 'memory';
      break;
    }
  }

  const defaults = createDefaultLinktreeConfig({
    storeSlug,
    storeTitle,
    storeMode,
    bio: menu?.description,
    avatarUrl: menu?.logoImage || qr?.qrConfig?.logoUrl || '',
    accentColor: menu?.themeColor,
    whatsappPhone: menu?.whatsappNumber || qr?.qrConfig?.whatsappPhone,
    instagramHandle: qr?.qrConfig?.instagramHandle,
    address: menu?.address,
    ownerId: qr?.ownerId || menu?.ownerId,
    ownerEmail: qr?.ownerEmail || menu?.ownerEmail,
  });

  const activeBioSlug =
    existing?.slug && existing.slug !== storeSlug ? existing.slug : storeSlug;

  const merged: LinktreeConfig = existing
    ? {
        ...defaults,
        ...existing,
        slug: activeBioSlug,
        storeSlug,
        storeMode,
        customLinks: Array.isArray(existing.customLinks)
          ? existing.customLinks
          : defaults.customLinks,
        socialLinks: Array.isArray(existing.socialLinks)
          ? existing.socialLinks
          : defaults.socialLinks,
      }
    : defaults;

  return {
    linktree: merged,
    storeSlug,
    bioSlug: activeBioSlug,
    storeMode,
    storeTitle,
    isPro,
    cloudSyncOk: allCloudSyncsOk,
    foundInStorage: Boolean(existing),
    source: existing ? storeSource : 'fallback_default',
    syncError: storeSyncError,
    qr,
    menu,
  };
}

export async function saveLinktreeForStoreAsync(params: {
  rawSlug: string;
  incoming: Partial<LinktreeConfig>;
  user?: ClientUser | null;
  isAdmin?: boolean;
}): Promise<{
  success: boolean;
  status?: number;
  error?: string;
  linktree?: LinktreeConfig;
}> {
  const current = await resolveLinktreeForStoreAsync(params.rawSlug);
  if (!current) {
    return {
      success: false,
      status: 404,
      error: 'Loja / catálogo não encontrado.',
    };
  }

  if (isCloudPersistenceConfigured() && !current.cloudSyncOk) {
    return {
      success: false,
      status: 503,
      error:
        'Não foi possível confirmar seus dados na nuvem neste instante. Recarregue o editor antes de salvar para proteger suas edições.',
    };
  }

  const db = ensureDb();
  const { storeSlug, storeMode, isPro, qr, menu, linktree: prev } = current;
  const isPortfolio = isDeveloperPortfolioSlug(
    storeSlug,
    db.developerSettings?.portfolioBioSlug
  );

  if (isPortfolio && !params.isAdmin) {
    return {
      success: false,
      status: 403,
      error: 'Apenas o desenvolvedor administrador pode editar este Linktree de portfólio.',
    };
  }

  if (!params.isAdmin) {
    if (!params.user) {
      return {
        success: false,
        status: 401,
        error: 'Faça login para editar seu Linktree PRO.',
      };
    }
    const allowed = isUserStoreOrderManager(
      db,
      params.user,
      storeSlug,
      qr?.ownerId || menu?.ownerId,
      qr?.ownerEmail || menu?.ownerEmail
    );
    if (!allowed) {
      return {
        success: false,
        status: 403,
        error: 'Você não tem permissão para editar o Linktree desta loja.',
      };
    }
  }

  if (!isPro) {
    return {
      success: false,
      status: 403,
      error:
        'O Criador de Linktree Dinâmico é exclusivo do Plano PRO. Ative o PRO para publicar sua bio personalizada!',
    };
  }

  const inc = params.incoming || {};

  // Handle optional custom friendly bio URL slug update seamlessly
  let nextBioSlug = prev.slug || storeSlug;
  let bioSlugChanged = false;
  if (typeof inc.slug === 'string' && inc.slug.trim()) {
    const requestedNorm = normalizeFriendlySlug(inc.slug);
    if (requestedNorm && requestedNorm !== nextBioSlug) {
      const avail = await isLinktreeBioSlugAvailableAsync(
        requestedNorm,
        storeSlug
      );
      if (!avail.available) {
        return {
          success: false,
          status: 409,
          error: avail.reason || 'Este link amigável não está disponível.',
        };
      }
      nextBioSlug = avail.normalized;
      bioSlugChanged = true;
    }
  }

  const cleanCustomLinks = Array.isArray(inc.customLinks)
    ? inc.customLinks.slice(0, isPortfolio ? 30 : 20).map((lnk, idx) => ({
        id: String(lnk.id || `lnk-${Date.now()}-${idx}`).slice(0, 48),
        title: String(lnk.title || 'Link').trim().slice(0, 80) || 'Link',
        subtitle: lnk.subtitle
          ? String(lnk.subtitle).trim().slice(0, 90)
          : undefined,
        url: sanitizePublicHref(String(lnk.url || '')),
        icon: lnk.icon ? String(lnk.icon).trim().slice(0, 8) : undefined,
        badge: lnk.badge
          ? String(lnk.badge).trim().toUpperCase().slice(0, 16)
          : undefined,
        highlight: Boolean(lnk.highlight),
        isActive: lnk.isActive !== false,
        clicks:
          prev.customLinks.find((p) => p.id === lnk.id)?.clicks ??
          (typeof lnk.clicks === 'number' ? lnk.clicks : 0),
      }))
    : prev.customLinks;

  const cleanSocialLinks = Array.isArray(inc.socialLinks)
    ? inc.socialLinks
        .slice(0, 16)
        .filter((s) => String(s.url || '').trim().length > 0)
        .map((s, idx) => {
          const detected =
            s.network || detectSocialNetworkFromUrl(String(s.url || ''));
          return {
            id: String(s.id || `soc-${Date.now()}-${idx}`).slice(0, 48),
            network: detected,
            url: sanitizePublicHref(String(s.url || ''), detected),
            label: s.label ? String(s.label).trim().slice(0, 30) : undefined,
          };
        })
    : prev.socialLinks;

  const hasExplicitAvatarField = typeof inc.avatarUrl === 'string';
  const cleanAvatar = hasExplicitAvatarField
    ? inc.avatarUrl!.trim().slice(0, 400_000)
    : prev.avatarUrl;

  const nextConfig: LinktreeConfig = {
    slug: nextBioSlug,
    storeSlug,
    storeMode,
    linktreeMode: isPortfolio ? 'portfolio' : 'store_catalog',
    lockFirstCatalogLink: !isPortfolio,
    displayName:
      String(inc.displayName || prev.displayName).trim().slice(0, 60) ||
      prev.displayName,
    bio: String(inc.bio ?? prev.bio).trim().slice(0, 180),
    avatarUrl:
      hasExplicitAvatarField && cleanAvatar === ''
        ? ''
        : cleanAvatar &&
          (cleanAvatar.startsWith('data:image/') ||
            cleanAvatar.startsWith('/') ||
            /^https?:\/\//i.test(cleanAvatar))
        ? cleanAvatar
        : prev.avatarUrl,
    avatarShape: inc.avatarShape || prev.avatarShape,
    themePreset: inc.themePreset || prev.themePreset,
    accentColor:
      typeof inc.accentColor === 'string' &&
      /^#[0-9a-f]{3,8}$/i.test(inc.accentColor.trim())
        ? inc.accentColor.trim()
        : prev.accentColor,
    buttonShape: inc.buttonShape || prev.buttonShape,
    animationStyle: inc.animationStyle || prev.animationStyle,
    backgroundStyle: inc.backgroundStyle || prev.backgroundStyle,
    socialPosition: inc.socialPosition === 'bottom' ? 'bottom' : 'top',
    socialDockStyle: inc.socialDockStyle || prev.socialDockStyle,
    showVerifiedBadge:
      typeof inc.showVerifiedBadge === 'boolean'
        ? inc.showVerifiedBadge
        : prev.showVerifiedBadge ?? true,
    primaryCatalogTitle:
      String(inc.primaryCatalogTitle || prev.primaryCatalogTitle)
        .trim()
        .slice(0, 80) || prev.primaryCatalogTitle,
    primaryCatalogSubtitle:
      typeof inc.primaryCatalogSubtitle === 'string'
        ? inc.primaryCatalogSubtitle.trim().slice(0, 100) || undefined
        : prev.primaryCatalogSubtitle,
    primaryCatalogBadge:
      typeof inc.primaryCatalogBadge === 'string'
        ? inc.primaryCatalogBadge.trim().toUpperCase().slice(0, 18) || undefined
        : prev.primaryCatalogBadge,
    primaryCatalogIcon:
      typeof inc.primaryCatalogIcon === 'string'
        ? inc.primaryCatalogIcon.trim().slice(0, 8) || undefined
        : prev.primaryCatalogIcon,
    primaryCatalogClicks: prev.primaryCatalogClicks || 0,
    customLinks: cleanCustomLinks,
    socialLinks: cleanSocialLinks,
    viewsCount: prev.viewsCount || 0,
    ownerId: qr?.ownerId || menu?.ownerId || params.user?.id || prev.ownerId,
    ownerEmail:
      qr?.ownerEmail || menu?.ownerEmail || params.user?.email || prev.ownerEmail,
    updatedAt: new Date().toISOString(),
  };

  db.linktrees = db.linktrees || {};
  db.linktrees[storeSlug] = nextConfig;
  if (bioSlugChanged) {
    setLinktreeSlugMappingInDb(db, nextBioSlug, storeSlug);
    if (isPortfolio) {
      const baseSettings = db.developerSettings || initialData.developerSettings;
      db.developerSettings = {
        developerName: baseSettings?.developerName || 'Edvan Dev',
        developerWhatsapp: baseSettings?.developerWhatsapp || '',
        developerEmail: baseSettings?.developerEmail || '',
        agencyHeadline: baseSettings?.agencyHeadline || '',
        availableForProjects: baseSettings?.availableForProjects ?? true,
        ...baseSettings,
        portfolioBioSlug: nextBioSlug,
      };
    }
  }
  saveDb(db);

  await persistLinktreeToCloud(nextConfig, { updateBackup: true });
  if (bioSlugChanged) {
    await persistLinktreeSlugIndexToCloud();
    if (isPortfolio) {
      await persistSliceToCloud('settings');
    }
  }

  return { success: true, linktree: nextConfig };
}

export async function updateLinktreeFriendlySlugAsync(params: {
  rawSlug: string;
  newBioSlug: string;
  user?: ClientUser | null;
  isAdmin?: boolean;
}): Promise<{
  success: boolean;
  status?: number;
  error?: string;
  bioSlug?: string;
  linktree?: LinktreeConfig;
}> {
  const result = await saveLinktreeForStoreAsync({
    rawSlug: params.rawSlug,
    incoming: { slug: params.newBioSlug },
    user: params.user,
    isAdmin: params.isAdmin,
  });
  if (!result.success || !result.linktree) {
    return {
      success: false,
      status: result.status,
      error: result.error,
    };
  }
  return {
    success: true,
    bioSlug: result.linktree.slug,
    linktree: result.linktree,
  };
}

export async function recordLinktreeEventAsync(
  rawSlug: string,
  event: 'view' | 'primary_click' | 'custom_click',
  linkId?: string
): Promise<boolean> {
  const resolved = await resolveLinktreeForStoreAsync(rawSlug);
  if (!resolved || !resolved.isPro) return false;
  // Never overwrite cloud KV with fallback defaults if cloud sync failed OR if not saved yet
  if (
    isCloudPersistenceConfigured() &&
    (!resolved.cloudSyncOk || !resolved.foundInStorage)
  ) {
    return false;
  }

  const db = ensureDb();
  const cfg = { ...resolved.linktree };
  if (event === 'view') {
    cfg.viewsCount = (cfg.viewsCount || 0) + 1;
  } else if (event === 'primary_click') {
    cfg.primaryCatalogClicks = (cfg.primaryCatalogClicks || 0) + 1;
  } else if (event === 'custom_click' && linkId) {
    cfg.customLinks = cfg.customLinks.map((l) =>
      l.id === linkId ? { ...l, clicks: (l.clicks || 0) + 1 } : l
    );
  }

  db.linktrees = db.linktrees || {};
  db.linktrees[cfg.storeSlug] = cfg;
  saveDb(db);
  await persistLinktreeToCloud(cfg);
  return true;
}

export const FREE_CALCULATOR_DAILY_LIMIT = 2;

export async function getCalculatorDailyUsageAsync(userKey: string): Promise<{
  dateKey: string;
  count: number;
  history: PricingCalculationHistoryItem[];
}> {
  const db = ensureDb();
  db.calculatorUsage = db.calculatorUsage || {};
  const todayKey = getTodayBrtDateKey();
  const memRec = db.calculatorUsage[userKey];
  let cloudRec: CalculatorDailyUsageRecord | null = null;

  if (getCloudKVConfig()) {
    const raw = await kvRequest(['GET', `spotqr:calc_usage:${userKey}`]);
    if (typeof raw === 'string' && raw) {
      try {
        cloudRec = JSON.parse(raw) as CalculatorDailyUsageRecord;
      } catch {
        cloudRec = null;
      }
    }
  }

  const memTodayCount = memRec?.dateKey === todayKey ? memRec.count || 0 : 0;
  const cloudTodayCount =
    cloudRec?.dateKey === todayKey ? cloudRec.count || 0 : 0;
  const count = Math.max(memTodayCount, cloudTodayCount);
  const history =
    (cloudRec?.history && cloudRec.history.length > 0
      ? cloudRec.history
      : memRec?.history) || [];

  const normalized: CalculatorDailyUsageRecord = {
    userKey,
    dateKey: todayKey,
    count,
    updatedAt: new Date().toISOString(),
    history,
  };
  db.calculatorUsage[userKey] = normalized;
  return { dateKey: todayKey, count, history };
}

export async function consumeCalculatorDailyUseAsync(params: {
  userKey: string;
  isPro: boolean;
  result: PricingCalculationResult;
}): Promise<{
  allowed: boolean;
  dateKey: string;
  usedToday: number;
  limit: number | null;
  remainingToday: number | null;
  history: PricingCalculationHistoryItem[];
}> {
  const current = await getCalculatorDailyUsageAsync(params.userKey);
  if (!params.isPro && current.count >= FREE_CALCULATOR_DAILY_LIMIT) {
    return {
      allowed: false,
      dateKey: current.dateKey,
      usedToday: current.count,
      limit: FREE_CALCULATOR_DAILY_LIMIT,
      remainingToday: 0,
      history: current.history,
    };
  }

  const nextCount = current.count + 1;
  const historyEntry: PricingCalculationHistoryItem = {
    id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    segmentId: params.result.segmentId,
    productName: params.result.productName,
    suggestedPrice: params.result.suggestedPrice,
    unitTotalDirectCost: params.result.unitTotalDirectCost,
    netProfitPerUnit: params.result.netProfitPerUnit,
    realProfitMarginPercent: params.result.realProfitMarginPercent,
    totalLaborHours: params.result.totalLaborHours,
    calculatedAt: params.result.calculatedAt,
  };
  const nextHistory = [historyEntry, ...current.history].slice(0, 15);

  const nextRecord: CalculatorDailyUsageRecord = {
    userKey: params.userKey,
    dateKey: current.dateKey,
    count: nextCount,
    updatedAt: new Date().toISOString(),
    history: nextHistory,
  };

  const db = ensureDb();
  db.calculatorUsage = db.calculatorUsage || {};
  db.calculatorUsage[params.userKey] = nextRecord;
  saveDb(db);

  if (getCloudKVConfig()) {
    await kvRequest([
      'SET',
      `spotqr:calc_usage:${params.userKey}`,
      JSON.stringify(nextRecord),
    ]);
  }

  return {
    allowed: true,
    dateKey: current.dateKey,
    usedToday: nextCount,
    limit: params.isPro ? null : FREE_CALCULATOR_DAILY_LIMIT,
    remainingToday: params.isPro
      ? null
      : Math.max(0, FREE_CALCULATOR_DAILY_LIMIT - nextCount),
    history: nextHistory,
  };
}




