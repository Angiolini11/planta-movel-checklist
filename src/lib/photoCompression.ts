/**
 * Otimização local de fotografias anexadas aos registros operacionais.
 * Não é utilizada para fotos oficiais dos equipamentos.
 */
export const OPERATIONAL_IMAGE_MAX_EDGE = 1600;
export const OPERATIONAL_IMAGE_WEBP_QUALITY = 0.82;

export function shouldCompressOperationalPhoto(folder: string): boolean {
  return folder === 'anomalies' || folder === 'occurrences';
}

/**
 * Tenta reduzir a imagem no navegador. Mantém o arquivo original quando:
 * - WebP não é suportado;
 * - a conversão não reduz o tamanho;
 * - a decodificação/conversão falha.
 *
 * Preserva as proporções; não recorta a foto nem a adiciona ao relatório PDF.
 */
export async function compressOperationalPhoto(file: File): Promise<File> {
  let bitmap: ImageBitmap | null = null;
  let objectUrl: string | null = null;
  let canvas: HTMLCanvasElement | null = null;

  try {
    let source: CanvasImageSource;
    let width: number;
    let height: number;

    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file);
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
    } else {
      // Fallback para navegadores sem createImageBitmap.
      objectUrl = URL.createObjectURL(file);
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('Não foi possível ler a fotografia.'));
        image.src = objectUrl!;
      });
      source = image;
      width = image.naturalWidth;
      height = image.naturalHeight;
    }

    if (!width || !height) return file;
    const scale = Math.min(1, OPERATIONAL_IMAGE_MAX_EDGE / Math.max(width, height));
    const destWidth = Math.max(1, Math.round(width * scale));
    const destHeight = Math.max(1, Math.round(height * scale));

    canvas = document.createElement('canvas');
    canvas.width = destWidth;
    canvas.height = destHeight;
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(source, 0, 0, destWidth, destHeight);

    const blob = await new Promise<Blob | null>(resolve => {
      canvas!.toBlob(resolve, 'image/webp', OPERATIONAL_IMAGE_WEBP_QUALITY);
    });
    if (!blob || blob.type !== 'image/webp' || blob.size === 0 || blob.size >= file.size) {
      return file;
    }

    const basename = file.name.replace(/\.[^.]+$/, '') || 'fotografia';
    return new File([blob], `${basename}.webp`, {
      type: 'image/webp',
      lastModified: file.lastModified,
    });
  } catch (error) {
    // Melhor manter o registro anexado no formato original do que perder a foto.
    console.warn('Fotografia enviada sem otimização: conversão indisponível.', error);
    return file;
  } finally {
    bitmap?.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    if (canvas) { canvas.width = 0; canvas.height = 0; }
  }
}

/** Respeita a escolha do operador; fotos dos equipamentos nunca são processadas. */
export async function preparePhotoForUpload(file: File, folder: string, compress = true): Promise<File> {
  if (!compress || !shouldCompressOperationalPhoto(folder)) return file;
  return compressOperationalPhoto(file);
}
