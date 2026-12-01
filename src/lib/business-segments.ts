export type BusinessSegmentId =
  | 'artesanato'
  | 'impressao_3d'
  | 'alimentacao'
  | 'confeitaria'
  | 'vestuario'
  | 'beleza_cosmeticos'
  | 'comercio_varejo'
  | 'servicos';

export interface BusinessSegmentPreset {
  id: BusinessSegmentId;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
  /** Produtos artesanais, sob medida ou manipulados habilitam horas trabalhadas (opcional). */
  isManualLabor: boolean;
  /** Sugestão especial para impressão 3D / fabricação em máquina */
  hasMachineCost?: boolean;
  /** Etiqueta sugerida no input de tempo manual */
  laborHint: string;
  /** Exemplo de materiais / insumos diretos */
  materialsPlaceholder: string;
  /** Exemplos rápidos para ficha técnica */
  sampleIngredients: { name: string; defaultCost: number }[];
  defaultHourlyRate: number;
  defaultHoursExample: number;
  defaultPackagingCost: number;
  defaultRecommendedMarginMin: number;
  defaultRecommendedMarginMax: number;
  defaultProfitMarginPercent: number;
  defaultMarketplacesFeePercent: number;
}

export const BUSINESS_SEGMENTS: BusinessSegmentPreset[] = [
  {
    id: 'artesanato',
    label: 'Artesanato, Crochê & Feito à Mão',
    shortLabel: 'Artesanato & Manual',
    emoji: '🧶',
    description:
      'Ideal para crochê, macramê, biscuit, laços, bordados, lembranças e peças exclusivas.',
    isManualLabor: true,
    laborHint:
      'Opcional: informe quantas horas levou produzindo esta peça artesanal para cobrar justamente pelo seu tempo.',
    materialsPlaceholder: 'Ex: Fios, tecidos, cola, enchimento, tags...',
    sampleIngredients: [
      { name: 'Matéria-prima (fios/tecido)', defaultCost: 18 },
      { name: 'Aviamentos e detalhes', defaultCost: 5 },
      { name: 'Embalagem + etiqueta', defaultCost: 3.5 },
    ],
    defaultHourlyRate: 22,
    defaultHoursExample: 2.5,
    defaultPackagingCost: 3.5,
    defaultRecommendedMarginMin: 35,
    defaultRecommendedMarginMax: 55,
    defaultProfitMarginPercent: 40,
    defaultMarketplacesFeePercent: 18,
  },
  {
    id: 'impressao_3d',
    label: 'Impressão 3D, Personalizados & Papelaria',
    shortLabel: 'Impressão 3D & Criativos',
    emoji: '🖨️',
    description:
      'Calcula filamento/resina, acabamento manual, horas de modelagem e energia/desgaste.',
    isManualLabor: true,
    hasMachineCost: true,
    laborHint:
      'Opcional: horas gastas modelando, fatiando, removendo suportes, lixando e pintando a peça.',
    materialsPlaceholder: 'Ex: Filamento PLA/Resina, ímãs, pintura, primer...',
    sampleIngredients: [
      { name: 'Filamento PLA / Resina', defaultCost: 14 },
      { name: 'Tintas / Verniz / LED / Acessórios', defaultCost: 6 },
      { name: 'Caixa e plástico bolha', defaultCost: 4 },
    ],
    defaultHourlyRate: 28,
    defaultHoursExample: 1.5,
    defaultPackagingCost: 4,
    defaultRecommendedMarginMin: 35,
    defaultRecommendedMarginMax: 60,
    defaultProfitMarginPercent: 45,
    defaultMarketplacesFeePercent: 18,
  },
  {
    id: 'alimentacao',
    label: 'Restaurante, Lanches & Marmitaria',
    shortLabel: 'Alimentação & Marmitas',
    emoji: '🍔',
    description:
      'Calcula CMV dos ingredientes, embalagem térmica, tempo de preparo (opcional) e apps vs PIX.',
    isManualLabor: true,
    laborHint:
      'Opcional: caso seja marmita/prato artesanal complexo, adicione o tempo de preparo da porção ou deixe 0.',
    materialsPlaceholder: 'Ex: Proteína, arroz, legumes, molhos, temperos...',
    sampleIngredients: [
      { name: 'Insumos principais (CMV)', defaultCost: 11.5 },
      { name: 'Acompanhamentos e molhos', defaultCost: 3 },
      { name: 'Embalagem + talher + lacre', defaultCost: 2.2 },
    ],
    defaultHourlyRate: 20,
    defaultHoursExample: 0,
    defaultPackagingCost: 2.2,
    defaultRecommendedMarginMin: 22,
    defaultRecommendedMarginMax: 35,
    defaultProfitMarginPercent: 28,
    defaultMarketplacesFeePercent: 23,
  },
  {
    id: 'confeitaria',
    label: 'Confeitaria, Bolos & Doces Artesanais',
    shortLabel: 'Confeitaria & Doces',
    emoji: '🧁',
    description:
      'Perfeito para bolos decorados, brigadeiros, ovos de Páscoa, panetones e doces finos.',
    isManualLabor: true,
    laborHint:
      'Opcional: horas na batedeira, forno, recheio, cobertura e decoração personalizada.',
    materialsPlaceholder: 'Ex: Chocolate nobre, leite condensado, manteiga, gás...',
    sampleIngredients: [
      { name: 'Massa e ingredientes base', defaultCost: 16 },
      { name: 'Recheio e cobertura', defaultCost: 14 },
      { name: 'Caixa com visor e laço', defaultCost: 5.5 },
    ],
    defaultHourlyRate: 25,
    defaultHoursExample: 2,
    defaultPackagingCost: 5.5,
    defaultRecommendedMarginMin: 30,
    defaultRecommendedMarginMax: 50,
    defaultProfitMarginPercent: 38,
    defaultMarketplacesFeePercent: 20,
  },
  {
    id: 'vestuario',
    label: 'Roupas, Moda & Customização',
    shortLabel: 'Moda & Vestuário',
    emoji: '👕',
    description:
      'Serve tanto para confecção própria/estampa quanto para loja de roupas e acessórios.',
    isManualLabor: true,
    laborHint:
      'Opcional: se você costura, borda ou estampa à mão, informe as horas de produção. Para revenda, deixe 0.',
    materialsPlaceholder: 'Ex: Camisa lisa / tecido, estampa DTF, etiqueta...',
    sampleIngredients: [
      { name: 'Peça base ou tecido', defaultCost: 34 },
      { name: 'Estampa / Bordado / Aviamentos', defaultCost: 12 },
      { name: 'Sacola personalizada + tag', defaultCost: 3 },
    ],
    defaultHourlyRate: 24,
    defaultHoursExample: 0.5,
    defaultPackagingCost: 3,
    defaultRecommendedMarginMin: 35,
    defaultRecommendedMarginMax: 55,
    defaultProfitMarginPercent: 42,
    defaultMarketplacesFeePercent: 18,
  },
  {
    id: 'beleza_cosmeticos',
    label: 'Velas Aromáticas, Saboaria & Cosméticos',
    shortLabel: 'Velas & Cosméticos',
    emoji: '🕯️',
    description:
      'Cera/base, essência concentrada, vidro, pavio e tempo de produção manual do lote.',
    isManualLabor: true,
    laborHint:
      'Opcional: tempo de preparo, envase, cura e rotulagem por unidade ou lote.',
    materialsPlaceholder: 'Ex: Cera de coco, essência, frasco de vidro, rótulo...',
    sampleIngredients: [
      { name: 'Base / Cera / Essência', defaultCost: 12 },
      { name: 'Frasco + tampa + pavio', defaultCost: 8 },
      { name: 'Rótulo + caixa presente', defaultCost: 3.5 },
    ],
    defaultHourlyRate: 24,
    defaultHoursExample: 0.75,
    defaultPackagingCost: 3.5,
    defaultRecommendedMarginMin: 35,
    defaultRecommendedMarginMax: 55,
    defaultProfitMarginPercent: 42,
    defaultMarketplacesFeePercent: 18,
  },
  {
    id: 'comercio_varejo',
    label: 'Comércio, Presentes & Revenda Geral',
    shortLabel: 'Loja & Revenda',
    emoji: '🛍️',
    description:
      'Calcula custo do fornecedor, frete de compra, taxa de cartão, impostos e margem líquida real.',
    isManualLabor: false,
    laborHint:
      'Opcional: para produtos prontos de revenda, deixe em 0h ou adicione só se houver montagem/kit presente.',
    materialsPlaceholder: 'Ex: Valor pago ao fornecedor + frete de entrada...',
    sampleIngredients: [
      { name: 'Custo unitário do fornecedor', defaultCost: 45 },
      { name: 'Frete de compra rateado', defaultCost: 4 },
      { name: 'Sacola / embalagem de envio', defaultCost: 2.5 },
    ],
    defaultHourlyRate: 20,
    defaultHoursExample: 0,
    defaultPackagingCost: 2.5,
    defaultRecommendedMarginMin: 25,
    defaultRecommendedMarginMax: 45,
    defaultProfitMarginPercent: 32,
    defaultMarketplacesFeePercent: 18,
  },
  {
    id: 'servicos',
    label: 'Serviços, Sob Medida & Manutenção',
    shortLabel: 'Serviços & Sob Medida',
    emoji: '🛠️',
    description:
      'Foco em horas técnicas trabalhadas, deslocamento, insumos usados e impostos/MEI.',
    isManualLabor: true,
    laborHint:
      'Recomendado (opcional): quantidade de horas técnicas dedicadas ao atendimento ou projeto.',
    materialsPlaceholder: 'Ex: Peças de reposição, materiais de consumo, deslocamento...',
    sampleIngredients: [
      { name: 'Insumos / Peças aplicadas', defaultCost: 25 },
      { name: 'Deslocamento / Logística', defaultCost: 15 },
    ],
    defaultHourlyRate: 45,
    defaultHoursExample: 2,
    defaultPackagingCost: 0,
    defaultRecommendedMarginMin: 30,
    defaultRecommendedMarginMax: 50,
    defaultProfitMarginPercent: 35,
    defaultMarketplacesFeePercent: 10,
  },
];

export function getBusinessSegmentPreset(
  id?: string | null
): BusinessSegmentPreset {
  return (
    BUSINESS_SEGMENTS.find((s) => s.id === id) || BUSINESS_SEGMENTS[0]
  );
}

export function isValidBusinessSegment(
  id?: string | null
): id is BusinessSegmentId {
  return Boolean(id && BUSINESS_SEGMENTS.some((s) => s.id === id));
}

export function inferBusinessSegmentFromText(
  text: string,
  fallbackStoreType?: 'menu' | 'catalog' | string | null
): BusinessSegmentId {
  const clean = String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/(3d|pla|resina|filamento|impressao 3d|chaveiro|papelaria|personalizad)/.test(clean)) {
    return 'impressao_3d';
  }
  if (/(vela|sabonete|aroma|essencia|cosmetic|perfume|skincare|hidratante)/.test(clean)) {
    return 'beleza_cosmeticos';
  }
  if (/(bolo|confeit|doce|brigadeir|cupcake|torta|chocotone|panetone|brownie|padaria)/.test(clean)) {
    return 'confeitaria';
  }
  if (/(croche|macrame|artesan|biscuit|bordad|laco|feltro|amigurumi|ceramica|arte|atelier|atelie)/.test(clean)) {
    return 'artesanato';
  }
  if (/(camisa|camiseta|roupa|moda|vestido|boutique|calca|calcado|tenis|bone|costura|confeccao)/.test(clean)) {
    return 'vestuario';
  }
  if (/(burger|hamburgu|pizza|marmita|restaurante|lanch|sushi|acai|espetinho|pastel|grill|bistro|cafe|bar )/.test(clean)) {
    return 'alimentacao';
  }
  if (/(assistencia|conserto|manutencao|servico|consultoria|salao|barbearia|estetica|oficina)/.test(clean)) {
    return 'servicos';
  }

  if (fallbackStoreType === 'menu') return 'alimentacao';
  if (fallbackStoreType === 'catalog') return 'artesanato';
  return 'comercio_varejo';
}
