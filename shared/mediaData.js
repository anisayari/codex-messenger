const extensions = new Map([
  ['image/png', '.png'], ['image/jpeg', '.jpg'], ['image/gif', '.gif'],
  ['image/webp', '.webp'], ['image/avif', '.avif'], ['image/bmp', '.bmp'],
  ['audio/webm', '.webm'], ['audio/ogg', '.ogg'], ['audio/wav', '.wav'],
  ['audio/x-wav', '.wav'], ['audio/mp4', '.m4a'], ['audio/mpeg', '.mp3'],
  ['video/webm', '.webm'],
]);

const maxHeaderLength = 1024;
const defaultMaxBytes = 25 * 1024 * 1024;

export function decodeMediaDataUrl(dataUrl, maxBytes = defaultMaxBytes) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError('Limite de taille invalide.');
  }
  if (typeof dataUrl !== 'string') throw new Error('Données de pièce jointe invalides.');
  if (dataUrl.length > Math.ceil(maxBytes / 3) * 4 + maxHeaderLength) {
    throw new Error(maxBytes === defaultMaxBytes
      ? 'Pièce jointe trop volumineuse (25 Mo maximum).'
      : 'Pièce jointe trop volumineuse.');
  }

  // Recorder codecs may contain commas. Only scan the bounded header for
  // the base64 delimiter, and never treat an inherited property as a MIME.
  const header = dataUrl.slice(0, maxHeaderLength).match(
    /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+)(?:;[a-z0-9-]+=[a-z0-9 .,+_/"-]+)*;base64,/i,
  );
  const mime = header?.[1].toLowerCase();
  const extension = extensions.get(mime);
  if (!extension) throw new Error('Format de pièce jointe non pris en charge.');

  const data = dataUrl.slice(header[0].length);
  const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
  if (!data || data.length % 4 !== 0 || data.length / 4 * 3 - padding > maxBytes) {
    throw new Error('Données de pièce jointe invalides ou trop volumineuses.');
  }
  // Node's decoder accepts whitespace, URL-safe variants and bad padding.
  const bytes = Buffer.from(data, 'base64');
  if (bytes.toString('base64') !== data) throw new Error('Données de pièce jointe invalides.');
  return { mime, extension, bytes };
}
