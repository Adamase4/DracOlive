export interface CompressedReceipt {
  dataUrl: string;
  blob: Blob;
  sizeBytes: number;
}

const MAX_INPUT_FILE_BYTES = 15 * 1024 * 1024; // 15 MB límit d'entrada

export const compressReceiptImage = (file: File): Promise<CompressedReceipt> =>
  new Promise((resolve, reject) => {
    if (file.size > MAX_INPUT_FILE_BYTES) {
      reject(new Error('La imatge supera els 15 MB màxims permesos'));
      return;
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('El fitxer seleccionat no és una imatge vàlida'));
      return;
    }

    const reader = new FileReader();
    reader.onload = (event: ProgressEvent<FileReader>) => {
      const img = new window.Image();
      img.onload = () => {
        const MAX_SIZE = 1024;
        let width = img.width;
        let height = img.height;
        if (width > height && width > MAX_SIZE) {
          height = Math.round((height * MAX_SIZE) / width);
          width = MAX_SIZE;
        } else if (height >= width && height > MAX_SIZE) {
          width = Math.round((width * MAX_SIZE) / height);
          height = MAX_SIZE;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No s’ha pogut inicialitzar el canvas d’imatge'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('No s’ha pogut comprimir la imatge'));
              return;
            }
            resolve({ dataUrl, blob, sizeBytes: blob.size });
          },
          'image/jpeg',
          0.68
        );
      };
      img.onerror = () => reject(new Error('Error carregant la imatge'));
      img.src = (event.target?.result as string) || '';
    };
    reader.onerror = () => reject(new Error('Error llegint el fitxer'));
    reader.readAsDataURL(file);
  });
