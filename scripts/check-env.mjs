import { existsSync, readFileSync } from 'node:fs';

const required = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_ANON_KEY'];
const values = { ...process.env };

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !values[match[1]]) values[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

let ok = true;
for (const name of required) {
  const value = values[name]?.trim();
  const placeholder = !value || value.includes('SEU-PROJETO') || value.includes('COLE_A_');
  console.log(`${name}: ${placeholder ? 'ausente/placeholder (modo mock)' : 'configurada'}`);
  if (placeholder) ok = false;
}

if (values.EXPO_PUBLIC_SUPABASE_URL && !values.EXPO_PUBLIC_SUPABASE_URL.includes('SEU-PROJETO')) {
  try {
    const url = new URL(values.EXPO_PUBLIC_SUPABASE_URL);
    if (url.protocol !== 'https:' && url.hostname !== 'localhost') {
      console.log('EXPO_PUBLIC_SUPABASE_URL: use HTTPS fora de localhost.');
      ok = false;
    }
  } catch {
    console.log('EXPO_PUBLIC_SUPABASE_URL: URL inválida.');
    ok = false;
  }
}

console.log(ok ? 'Supabase configurado para o app.' : 'App continuará em modo mock até configurar o .env.');
