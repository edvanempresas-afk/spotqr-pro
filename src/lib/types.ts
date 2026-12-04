import type { BusinessSegmentId } from './business-segments';

export type QRType =
  | 'url'
  | 'whatsapp'
  | 'pix'
  | 'wifi'
  | 'menu'
  | 'catalog'
  | 'google_reviews'
  | 'vcard'
  | 'instagram';

export type QRStyle = 'squares' | 'dots' | 'rounded' | 'classy';

export type FrameStyle =
  | 'none'
  | 'bottom_tag'
  | 'polaroid'
  | 'badge'
  | 'luxury_border'
  | 'table_tent';

export interface QRConfig {
  type: QRType;
  // Content values
  url: string;
  whatsappPhone: string;
  whatsappMessage: string;
  pixKey: string;
  pixKeyType: 'cpf' | 'cnpj' | 'email' | 'phone' | 'random';
  pixName: string;
  pixCity: string;
  pixAmount?: string;
  wifiSSID: string;
  wifiPassword: string;
  wifiEncryption: 'WPA' | 'WEP' | 'nopass';
  googleReviewUrl: string;
  instagramHandle?: string;
  vcardName?: string;
  vcardPhone?: string;
  vcardEmail?: string;
  vcardOrg?: string;
  vcardRole?: string;

  // Customization
  fgColor: string;
  fgGradientColor?: string;
  useGradient?: boolean;
  bgColor: string;
  cornerColor: string;
  dotStyle: QRStyle;
  logoUrl?: string; // base64 or URL
  logoSize: number; // percentage 10 to 30

  // Frame
  frameStyle: FrameStyle;
  frameTopText?: string;
  frameText: string;
  frameColor: string;
  frameTextColor: string;

  // Dynamic details
  isDynamic: boolean;
  dynamicSlug?: string;
  title?: string;
}

export type ProductStockMode = 'unlimited' | 'limited' | 'unique';

export type ShowcaseThemeMode = 'dark' | 'light';

export type ShowcasePaymentMethod =
  | 'pix'
  | 'credit_card'
  | 'debit_card'
  | 'cash'
  | 'payment_link';

export interface MenuExtra {
  id: string;
  name: string;
  price: number;
  isAvailable?: boolean;
}

export type FlavorPricingRule = 'highest' | 'average' | 'sum';
export type FlavorSourceMode = 'custom' | 'category';

export interface MenuFlavorGroup {
  id: string;
  name: string;
  icon?: string;
}

export interface MenuFlavor {
  id: string;
  groupId?: string; // Separa sabores por tipo (ex: Pizzas, Pastéis, Esfihas...)
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isAvailable?: boolean;
}

export interface MenuSizeOption {
  id: string;
  name: string;
  price: number;
  maxFlavors: number;
}

export type PriceFontStyle = 'modern' | 'impact' | 'classic' | 'digital';
export type PriceScale = 'normal' | 'large' | 'xlarge';
export type PromoVisualEffect = 'none' | 'neon' | 'christmas' | 'flash_gold';
export type CatalogLayoutMode = 'list' | 'grid_2col';
export type InstallmentsInterestMode = 'no_interest' | 'with_interest' | 'hide';

export interface MenuItemVariant {
  id: string;
  label: string;
  groupLabel?: string;
  price?: number;
  colorHex?: string;
  imageUrl?: string;
  isAvailable?: boolean;
}

export interface MenuItem {
  id: string;
  productCode?: string; // Numeração / código próprio do produto (ex: "001", "CAM-01")
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl?: string;
  galleryImages?: string[]; // Fotos extras / ângulos (recurso PRO)
  badge?: string; // 'Mais Vendido' | 'Novo' | 'Promoção' | 'Sob Encomenda' | 'Vegetariano' | 'Chef Especial'
  productionDays?: number;
  isAvailable: boolean;
  stockMode?: ProductStockMode;
  stockQuantity?: number;
  allowExtras?: boolean; // Permite adicionais/extras (Bacon, Queijo, etc.)
  allowedExtraIds?: string[]; // IDs dos adicionais permitidos para este item
  allowFlavors?: boolean; // Permite múltiplos sabores / tamanhos (ex: Pizza meio a meio, Pastel até 4 sabores)
  maxFlavors?: number; // Quantidade máxima de sabores (ex: 2, 3, 4...)
  flavorPricingRule?: FlavorPricingRule; // 'highest' | 'average' | 'sum'
  flavorSourceMode?: FlavorSourceMode; // 'custom' (aba Sabores) | 'category' (puxa de categorias do cardápio)
  flavorCategoryIds?: string[]; // Categorias de onde puxar sabores automaticamente
  flavorGroupIds?: string[]; // Grupos da aba Sabores selecionados (ex: só grupo Pizzas ou só grupo Pastéis)
  excludedFlavorIds?: string[]; // Sabores desmarcados manualmente dentro dos grupos escolhidos
  allowedFlavorIds?: string[]; // Compatibilidade com listas antigas sem grupo
  sizes?: MenuSizeOption[]; // Tamanhos opcionais (ex: Brotinho, Média, Grande, Família)
  // Recursos PRO de Merchandising & Marketplace:
  originalPrice?: number;         // Preço anterior "De: R$ ..." (exibe desconto % e risco)
  promoEffect?: PromoVisualEffect; // Destaque visual no card (Neon, Pisca-Pisca Natalino, Oferta Ouro)
  showPriceSplash?: boolean;      // Etiqueta Splash / Explosão de oferta junto ao preço
  maxInstallments?: number;       // Parcelamento máximo (ex: 12 => "12x sem juros")
  installmentsHasInterest?: boolean; // Compatibilidade: false = sem juros; true = com juros
  installmentsInterestMode?: InstallmentsInterestMode; // 'no_interest' | 'with_interest' | 'hide'
  customInstallmentAmount?: number;  // Opcional: valor da parcela quando "com juros"
  pixDiscountPercent?: number;       // Desconto exclusivo à vista no PIX (ex: 5 => 5% OFF no PIX)
  freeShipping?: boolean;            // Selo de Frete Grátis na Buy Box
  trustHighlights?: string[];        // Até 4 benefícios/destaques curtos (ex: "100% Algodão", "Troca fácil")
  variantGroupTitle?: string;     // Rótulo das variações no anúncio (ex: "Voltagem", "Cor")
  variants?: MenuItemVariant[];   // Variações no mesmo anúncio (110V/220V, cores, modelos)
}

export interface MenuCategory {
  id: string;
  name: string;
  icon?: string;
}

export interface RestaurantMenu {
  id: string;
  slug: string;
  originalSlug?: string;
  mode?: 'menu' | 'catalog';
  title: string;
  description: string;
  whatsappNumber: string;
  currency: string;
  tableNumberPrompt: boolean;
  themeColor: string;
  themeMode?: ShowcaseThemeMode;
  christmasPageSkin?: boolean; // Skin natalina na página inteira (topo, diagonais e laterais) liberada para Free e PRO
  coverImage?: string;
  coverVideo?: string;
  logoImage?: string;
  categories: MenuCategory[];
  items: MenuItem[];
  extras?: MenuExtra[]; // Cadastro geral de adicionais / complementos da loja
  flavorGroups?: MenuFlavorGroup[]; // Grupos separados de sabores (ex: Pizzas, Pastéis, Açaí)
  flavors?: MenuFlavor[]; // Cadastro geral de sabores da loja (pizzas, pastéis, etc.)
  address?: string;
  wifiInfo?: string;
  pixKey?: string;
  openingHours?: string;
  isOpen?: boolean;
  deliveryFee?: number;
  allowDelivery?: boolean;
  allowPickup?: boolean;
  allowOnSite?: boolean;
  allowCallWaiter?: boolean; // Se o cliente pode chamar o garçom pelo WhatsApp (só exibe se leu o QR da mesa)
  acceptedPayments?: ShowcasePaymentMethod[];
  allowMixedCartInstallments?: boolean; // Opcional (Cartão PRO): estende a menor parcela ao total quando o carrinho mistura item parcelável e item sem parcela
  passCardFeeToBuyer?: boolean; // Opcional: avisa no card/checkout que pagamentos no cartão têm repasse da taxa da maquininha
  cardFeeNoticeText?: string;   // Texto opcional do aviso da taxa (ex: "Taxa da maquininha +4% no cartão")
  productImagePosition?: 'left' | 'right';
  priceFontStyle?: PriceFontStyle; // Recurso PRO: estilo de fonte dos preços
  priceScale?: PriceScale;         // Recurso PRO: tamanho dos preços na vitrine
  catalogLayoutMode?: CatalogLayoutMode; // Recurso PRO: 'list' (com Buy Box) ou 'grid_2col' (2 colunas)
  ownerId?: string;
  ownerEmail?: string;
  updatedAt: string;
}

export type StoreOrderStatus = 'pending' | 'confirmed' | 'cancelled';

export interface SelectedExtraItem {
  id: string;
  name: string;
  price: number;
}

export interface SelectedFlavorItem {
  id: string;
  name: string;
  price: number;
}

export interface SelectedSizeItem {
  id: string;
  name: string;
  price: number;
}

export interface SelectedVariantItem {
  id: string;
  label: string;
  groupLabel?: string;
  price?: number;
}

export interface StoreOrderItem {
  id: string;
  productCode?: string;
  name: string;
  price: number;
  quantity: number;
  stockMode?: ProductStockMode;
  stockDeducted: number;
  selectedSize?: SelectedSizeItem;
  selectedVariant?: SelectedVariantItem;
  selectedFlavors?: SelectedFlavorItem[];
  flavorPricingRule?: FlavorPricingRule;
  selectedExtras?: SelectedExtraItem[];
}

export interface StoreOrder {
  id: string;
  slug: string;
  storeTitle: string;
  storeOwnerId?: string;
  storeOwnerEmail?: string;
  customerName: string;
  customerPhone?: string;
  orderMode: 'table' | 'delivery' | 'pickup' | 'direct';
  tableNumber?: string;
  deliveryAddress?: string;
  paymentMethod: string;
  items: StoreOrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: StoreOrderStatus;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  cancelledAt?: string;
  notes?: string;
}

export interface AutoRenewAttempt {
  timestamp: string;
  slotLabel: string;
  status: 'approved' | 'failed';
  paymentId?: string;
  reason?: string;
  amount: number;
}

export interface AutoRenewConfig {
  enabled: boolean;
  provider: 'mercadopago_card';
  mpCustomerId?: string;
  mpCardId?: string;
  mpPaymentMethodId?: string;
  cardBrand?: string;
  cardLast4?: string;
  holderName?: string;
  expiryMonth?: string;
  expiryYear?: string;
  status: 'active' | 'past_due' | 'canceled' | 'suspended_free';
  nextBillingAt: string;
  graceStartedAt?: string | null;
  graceEndsAt?: string | null;
  retryCount: number;
  executedSlots: string[];
  lastAttemptAt?: string | null;
  lastError?: string | null;
  history?: AutoRenewAttempt[];
}

export interface DynamicQRRecord {
  id: string;
  storeCode?: string;
  slug: string;
  originalSlug?: string;
  customSlug?: string;
  title: string;
  targetUrl: string;
  type: QRType;
  createdAt: string;
  updatedAt: string;
  scansCount: number;
  lastScannedAt?: string;
  isPaid: boolean;
  hadProExpired?: boolean;
  proGrantType?: 'paid' | 'indeterminate' | 'days_30' | 'hours' | 'voucher';
  proExpiresAt?: string | null;
  proGrantedAt?: string;
  proGrantedHours?: number;
  proVoucherCode?: string;
  paymentId?: string;
  autoRenew?: AutoRenewConfig | null;
  qrConfig: Partial<QRConfig>;
  linkedMenuId?: string;
  ownerId?: string;
  ownerEmail?: string;
}

export type PixKeyType = 'cpf' | 'cnpj' | 'phone' | 'email' | 'random';

export interface ClientUser {
  id: string;
  name: string;
  businessName: string;
  email: string;
  whatsapp: string;
  passwordHash: string;
  createdAt: string;
  sessionVersion?: number;
  recoveryCodeHash?: string;
  recoveryCodeHint?: string;
  lastPasswordResetAt?: string;
  pixLockedUntil?: string | null;
  isSuspended?: boolean;
  proCreditExpiresAt?: string | null;
  proCreditVoucherCode?: string;
  proCreditDays?: number;
  referralCode?: string;
  referredBy?: string;
  pixKey?: string;
  pixType?: PixKeyType;
  pixUpdatedAt?: string;
  businessSegment?: BusinessSegmentId;
}

export interface ReferralConversion {
  id: string;
  affiliateId: string;
  affiliateCode: string;
  affiliateName: string;
  affiliateWhatsapp?: string;
  referredUserId: string;
  referredUserEmail: string;
  referredUserName: string;
  referredSlug?: string;
  paymentId: string;
  amountPaid: number;
  commissionAmount: number;
  createdAt: string;
  status: 'pending' | 'paid';
  payoutId?: string;
  paidAt?: string;
}

export interface AffiliatePayout {
  id: string;
  affiliateId: string;
  affiliateName: string;
  affiliateWhatsapp: string;
  pixKey: string;
  pixType: PixKeyType;
  conversionIds: string[];
  totalConversions: number;
  totalAmount: number;
  receiptUrl?: string;
  receiptName?: string;
  paidAt: string;
  adminNotes?: string;
}

export interface PasswordResetRequest {
  id: string;
  userId: string;
  email: string;
  businessName: string;
  registeredWhatsapp: string;
  providedWhatsapp: string;
  whatsappMatched: boolean;
  providedStoreHint?: string;
  providedPixHint?: string;
  pixHintMatched: boolean;
  status: 'pending_admin' | 'approved_ready' | 'used' | 'rejected' | 'expired';
  tokenHash?: string;
  expiresAt: string;
  createdAt: string;
  approvedAt?: string;
  usedAt?: string;
  attempts: number;
}

export interface ProVoucher {
  id: string;
  code: string;
  days: number;
  recipientHint?: string;
  createdAt: string;
  createdBy?: string;
  isRedeemed: boolean;
  redeemedAt?: string;
  redeemedByUserId?: string;
  redeemedByEmail?: string;
  redeemedByName?: string;
  redeemedForSlug?: string;
  redeemedStoreName?: string;
  proExpiresAt?: string;
}

export interface AdminStoreSummary {
  id: string;
  storeCode: string;
  slug: string;
  title: string;
  type: QRType;
  isPaid: boolean;
  proGrantType?: DynamicQRRecord['proGrantType'];
  proExpiresAt?: string | null;
  proGrantedAt?: string;
  proGrantedHours?: number;
  proVoucherCode?: string;
  scansCount: number;
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerWhatsapp?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PixPaymentResponse {
  paymentId: string;
  status: 'pending' | 'approved' | 'rejected';
  qrCodeBase64?: string;
  qrCodeCopyPaste: string;
  ticketUrl?: string;
  checkoutProUrl?: string;
  subscriptionUrl?: string;
  isLiveProduction?: boolean;
  expiresAt: string;
  amount: number;
}

export type DeveloperServiceType =
  | 'sites_landing_pages'
  | 'ia_atendimento'
  | 'marcacao_consultas'
  | 'salao_barbearia'
  | 'delivery_restaurante'
  | 'sistema_sob_medida';

export type DeveloperLeadStatus =
  | 'novo'
  | 'em_contato'
  | 'proposta_enviada'
  | 'fechado'
  | 'arquivado';

export interface DeveloperLead {
  id: string;
  name: string;
  businessName?: string;
  contact: string;
  serviceType: DeveloperServiceType;
  serviceLabel: string;
  budgetRange?: string;
  urgency?: string;
  description: string;
  status: DeveloperLeadStatus;
  estimatedValue?: number;
  developerNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeveloperSettings {
  developerName: string;
  developerWhatsapp: string;
  developerEmail: string;
  agencyHeadline: string;
  availableForProjects: boolean;
  adminUsername?: string;
  adminPassword?: string;
  mpAccessToken?: string;
  mpPublicKey?: string;
  mpPixKey?: string;
  mpSubscriptionUrl?: string;
  mpAffiliatePointUrl?: string;
  proPriceReais?: number;
  ntfyTopic?: string;
  portfolioBioSlug?: string;
}

export type DeveloperNotificationType =
  | 'subscription_paid'
  | 'subscription_pending'
  | 'new_lead'
  | 'new_client'
  | 'voucher_redeemed'
  | 'security_alert'
  | 'affiliate_commission'
  | 'affiliate_payout';

export interface DeveloperNotification {
  id: string;
  type: DeveloperNotificationType;
  title: string;
  message: string;
  amount?: number;
  clientName?: string;
  contact?: string;
  slug?: string;
  isRead: boolean;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  slug: string;
  clientName?: string;
  clientEmail?: string;
  status: string;
  amount: number;
  createdAt: string;
  approvedAt?: string;
  affiliateCode?: string;
  affiliateCommission?: number;
}

export type LinktreeThemePresetId =
  | 'emerald_pro'
  | 'midnight_neon'
  | 'sunset_coral'
  | 'luxury_gold'
  | 'clean_light'
  | 'pastel_rose';

export type LinktreeButtonShape =
  | 'pill'
  | 'rounded'
  | 'square'
  | 'retro_3d'
  | 'glass'
  | 'outline';

export type LinktreeAvatarShape = 'circle' | 'rounded_square' | 'ring_glow';

export type LinktreeAnimationStyle =
  | 'cascade'
  | 'shimmer'
  | 'pulse_glow'
  | 'float'
  | 'bounce_hover'
  | 'none';

export type LinktreeBackgroundStyle = 'aurora' | 'particles' | 'gradient' | 'grid';

export type LinktreeSocialDockStyle = 'brand_colors' | 'pill_labels' | 'mono_glass';

export type LinktreeSocialNetwork =
  | 'instagram'
  | 'whatsapp'
  | 'tiktok'
  | 'youtube'
  | 'facebook'
  | 'threads'
  | 'x'
  | 'telegram'
  | 'linkedin'
  | 'pinterest'
  | 'ifood'
  | 'shopee'
  | 'mercadolivre'
  | 'spotify'
  | 'github'
  | 'maps'
  | 'email'
  | 'website';

export interface LinktreeCustomLink {
  id: string;
  title: string;
  subtitle?: string;
  url: string;
  icon?: string;
  badge?: string;
  highlight?: boolean;
  isActive?: boolean;
  clicks?: number;
}

export interface LinktreeSocialLink {
  id: string;
  network: LinktreeSocialNetwork;
  url: string;
  label?: string;
}

export interface LinktreeConfig {
  slug: string;
  storeSlug: string;
  storeMode: 'menu' | 'catalog';
  linktreeMode?: 'store_catalog' | 'portfolio';
  lockFirstCatalogLink?: boolean;
  displayName: string;
  bio: string;
  avatarUrl?: string;
  avatarShape: LinktreeAvatarShape;
  themePreset: LinktreeThemePresetId;
  accentColor: string;
  buttonShape: LinktreeButtonShape;
  animationStyle: LinktreeAnimationStyle;
  backgroundStyle: LinktreeBackgroundStyle;
  socialPosition: 'top' | 'bottom';
  socialDockStyle: LinktreeSocialDockStyle;
  showVerifiedBadge?: boolean;
  primaryCatalogTitle: string;
  primaryCatalogSubtitle?: string;
  primaryCatalogBadge?: string;
  primaryCatalogIcon?: string;
  primaryCatalogClicks?: number;
  customLinks: LinktreeCustomLink[];
  socialLinks: LinktreeSocialLink[];
  viewsCount?: number;
  ownerId?: string;
  ownerEmail?: string;
  updatedAt: string;
}

export interface PricingCalculationHistoryItem {
  id: string;
  segmentId: BusinessSegmentId;
  productName: string;
  suggestedPrice: number;
  unitTotalDirectCost: number;
  netProfitPerUnit: number;
  realProfitMarginPercent: number;
  totalLaborHours: number;
  calculatedAt: string;
}

export interface CalculatorDailyUsageRecord {
  userKey: string;
  dateKey: string;
  count: number;
  updatedAt: string;
  history?: PricingCalculationHistoryItem[];
}


