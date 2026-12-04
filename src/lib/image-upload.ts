export type ImageUploadPreset = 'product' | 'logo' | 'cover' | 'avatar';

const PRESET_LIMITS: Record<
  ImageUploadPreset,
  { maxWidth: number; maxHeight: number; quality: number }
> = {
  product: { maxWidth: 640, maxHeight: 640, quality: 0.8 },
  logo: { maxWidth: 360, maxHeight: 360, quality: 0.85 },
  avatar: { maxWidth: 420, maxHeight: 420, quality: 0.88 },
  cover: { maxWidth: 1200, maxHeight: 600, quality: 0.78 },
};

function canvasHasTransparency(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): boolean {
  try {
    const sample = ctx.getImageData(0, 0, width, height).data;
    for (let i = 3; i < sample.length; i += 16) {
      if (sample[i] < 250) return true;
    }
  } catch {
    // Ignore tainted/unsupported readback
  }
  return false;
}

export function encodeAvatarForSocialCompatibility(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  quality: number
): string {
  if (canvasHasTransparency(ctx, canvas.width, canvas.height)) {
    return canvas.toDataURL('image/png');
  }
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Converte data URLs WebP antigos do avatar do Linktree para JPEG/PNG universal
 * (necessário para miniaturas OpenGraph no WhatsApp e Satori).
 */
export function normalizeAvatarDataUrlForShare(
  dataUrl: string,
  quality: number = 0.88
): Promise<string> {
  return new Promise((resolve) => {
    if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        const w = Math.max(1, img.width || 360);
        const h = Math.max(1, img.height || 360);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(encodeAvatarForSocialCompatibility(canvas, ctx, quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Redimensiona e comprime uma foto enviada pelo celular ou PC no navegador
 * antes de salvar, garantindo carregamento instantâneo e baixo consumo de dados.
 */
export function compressImageFileToDataUrl(
  file: File,
  preset: ImageUploadPreset
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type || !file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).'));
      return;
    }

    const { maxWidth, maxHeight, quality } = PRESET_LIMITS[preset];
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Não foi possível processar a imagem neste navegador.'));
          return;
        }

        // Preserve transparent backgrounds for logos/avatars, fill dark backdrop for covers/products
        const keepAlpha = preset === 'logo' || preset === 'avatar';
        if (!keepAlpha) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, targetW, targetH);
        }

        ctx.drawImage(img, 0, 0, targetW, targetH);

        const dataUrl =
          preset === 'avatar'
            ? encodeAvatarForSocialCompatibility(canvas, ctx, quality)
            : canvas.toDataURL(keepAlpha ? 'image/webp' : 'image/jpeg', quality);
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Falha ao ler a imagem selecionada. Tente outra foto.'));
    };

    img.src = objectUrl;
  });
}

