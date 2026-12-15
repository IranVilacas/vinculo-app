import {
  missingSupabaseVariables,
  parseSupabaseConfig,
  resolveSupabaseConfig,
} from '../src/lib/supabaseConfig';

describe('configuração do Supabase', () => {
  it('usa fallback mock quando variáveis estão ausentes', () => {
    expect(parseSupabaseConfig(undefined, undefined)).toBeNull();
    expect(missingSupabaseVariables(undefined, undefined)).toEqual([
      'EXPO_PUBLIC_SUPABASE_URL',
      'EXPO_PUBLIC_SUPABASE_ANON_KEY',
    ]);
  });

  it('ignora placeholders do .env.example', () => {
    expect(
      parseSupabaseConfig(
        'https://SEU-PROJETO.supabase.co',
        'COLE_A_ANON_KEY_PUBLICA_AQUI',
      ),
    ).toBeNull();
  });

  it('aceita URL HTTPS e anon key com tamanho plausível', () => {
    expect(
      parseSupabaseConfig('https://example.supabase.co/', 'a'.repeat(40)),
    ).toEqual({ url: 'https://example.supabase.co', anonKey: 'a'.repeat(40) });
  });

  it('usa publishable key pública do app config como fallback', () => {
    expect(
      resolveSupabaseConfig(undefined, undefined, {
        supabaseUrl: 'https://public-project.supabase.co',
        supabasePublishableKey: 'sb_publishable_example_public_key',
      }),
    ).toEqual({
      url: 'https://public-project.supabase.co',
      anonKey: 'sb_publishable_example_public_key',
    });
  });

  it('prioriza variáveis EXPO_PUBLIC sobre o app config', () => {
    expect(
      resolveSupabaseConfig('https://env-project.supabase.co', 'e'.repeat(40), {
        supabaseUrl: 'https://public-project.supabase.co',
        supabasePublishableKey: 'sb_publishable_example_public_key',
      }),
    ).toEqual({ url: 'https://env-project.supabase.co', anonKey: 'e'.repeat(40) });
  });

  it('recusa URL HTTP fora de localhost', () => {
    expect(parseSupabaseConfig('http://example.com', 'a'.repeat(40))).toBeNull();
    expect(parseSupabaseConfig('http://localhost:54321', 'a'.repeat(40))).not.toBeNull();
  });
});
