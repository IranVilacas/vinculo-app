export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export type BackendMode = 'mock' | 'supabase';

const PLACEHOLDERS = ['SEU-PROJETO', 'COLE_A_ANON_KEY', 'your-project', 'your-anon-key'];

function clean(value: string | undefined): string {
  return value?.trim() ?? '';
}

function isPlaceholder(value: string): boolean {
  return !value || PLACEHOLDERS.some((placeholder) => value.includes(placeholder));
}

export function parseSupabaseConfig(
  rawUrl: string | undefined,
  rawAnonKey: string | undefined,
): SupabaseConfig | null {
  const url = clean(rawUrl);
  const anonKey = clean(rawAnonKey);

  if (isPlaceholder(url) || isPlaceholder(anonKey) || anonKey.length < 20) {
    return null;
  }

  try {
    const parsed = new URL(url);
    const isLocalhost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol !== 'https:' && !isLocalhost) return null;
    return { url: parsed.toString().replace(/\/$/, ''), anonKey };
  } catch {
    return null;
  }
}

export function missingSupabaseVariables(
  rawUrl: string | undefined,
  rawAnonKey: string | undefined,
): string[] {
  const missing: string[] = [];
  if (isPlaceholder(clean(rawUrl))) missing.push('EXPO_PUBLIC_SUPABASE_URL');
  if (isPlaceholder(clean(rawAnonKey)) || clean(rawAnonKey).length < 20) {
    missing.push('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  }
  return missing;
}
