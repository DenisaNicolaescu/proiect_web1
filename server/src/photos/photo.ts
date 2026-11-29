export class PhotoError extends Error {
  constructor(readonly code: 'too_large' | 'unsupported_type' | 'unreadable') { super(code); }
}
export async function processPhoto(_input: Buffer): Promise<{ gps: { lat: number; lon: number } | null; large: Buffer; thumb: Buffer }> {
  throw new Error('not built yet');
}
