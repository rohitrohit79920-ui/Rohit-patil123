export function slugifyDrug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

export function sanitizeExternalUrl(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export function makeComparisonPairKey(slugA: string, slugB: string): string {
  return [slugifyDrug(slugA), slugifyDrug(slugB)].sort().join('::');
}

export const MEDICAL_DISCLAIMER =
  'For medical and pharmacy education only. PharmaMotion AI does not provide clinical diagnosis, prescribing guidance, or personalized treatment recommendations. Always verify dosing, contraindications, and interactions against official FDA/EMA/WHO drug monographs and qualified clinicians.';
