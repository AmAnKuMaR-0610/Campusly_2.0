export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validatePosterFile(file: File): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'File is too large. Maximum size is 2 MB.';
  }
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const extOk = /\.(jpe?g|png|webp)$/i.test(file.name);
  if (!allowedMimes.includes(file.type.toLowerCase()) && !extOk) {
    return 'Invalid image type. Only JPG, PNG, or WebP files are allowed.';
  }
  return null;
}

export function validateCertificateFile(file: File): string | null {
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'File is too large. Maximum size is 2 MB.';
  }
  const allowedMimes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
  const extOk = /\.(pdf|jpe?g|png)$/i.test(file.name);
  if (!allowedMimes.includes(file.type.toLowerCase()) && !extOk) {
    return 'Invalid file type. Only PDF, JPG, or PNG certificates are allowed.';
  }
  return null;
}
