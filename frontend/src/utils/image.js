/**
 * Trích xuất file ảnh đầu tiên từ sự kiện paste (clipboard) hoặc drop.
 * Đảm bảo file luôn có tên hợp lệ (vd. anh-dan-....png) để backend FastAPI nhận diện.
 */
export function extractImageFromClipboard(clipboardData) {
  if (!clipboardData) return null;

  const items = clipboardData.items ? Array.from(clipboardData.items) : [];
  for (const item of items) {
    if (item.kind === 'file' && item.type && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) return ensureNamedImageFile(file);
    }
  }

  const files = clipboardData.files ? Array.from(clipboardData.files) : [];
  const imgFile = files.find((f) => f.type && f.type.startsWith('image/'));
  return imgFile ? ensureNamedImageFile(imgFile) : null;
}

export function ensureNamedImageFile(file) {
  if (file.name && file.name.trim()) return file;
  const ext = (file.type && file.type.split('/')[1]) || 'png';
  return new File([file], `anh-dan-${Date.now()}.${ext}`, {
    type: file.type || 'image/png',
  });
}

export function dataUrlToFile(dataUrl, baseName = 'bai-bo-me-giao') {
  if (!dataUrl || !dataUrl.startsWith('data:')) return null;
  const [header, b64] = dataUrl.split(',');
  if (!b64) return null;
  const match = header.match(/data:([^;]+);base64/);
  const mime = match ? match[1] : 'image/png';
  const ext = mime.split('/')[1] || 'png';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], `${baseName}.${ext}`, { type: mime });
}
