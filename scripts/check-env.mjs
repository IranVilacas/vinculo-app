import { existsSync, readFileSync } from 'node:fs';

const required = ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_ANON_KEY'];
const values = { ...process.env };

if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && !values[match[1]]) values[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}

let publicExtra = {};
if (existsSync('app.json')) {
  try {
    publicExtra = JSON.parse(readFileSync('app.json', 'utf8'))?.expo?.extra ?? {};
  } catch {
    console.log('app.json: JSON inválido.');
  }
}

const effective = {
  EXPO_PUBLIC_SUPABASE_URL:
    values.EXPO_PUBLIC_SUPABASE_URL || publicExtra.supabaseUrl || '',
  EXPO_PUBLIC_SUPABASE_ANON_KEY:
    values.EXPO_PUBLIC_SUPABASE_ANON_KEY || publicExtra.supabasePublishableKey || '',
};

let ok = true;
for (const name of required) {
  const value = String(effective[name] ?? '').trim();
  const placeholder = !value || value.includes('SEU-PROJETO') || value.includes('COLE_A_');
  const source = values[name]?.trim() ? '.env/ambiente' : 'app.json público';
  console.log(
    `${name}: ${placeholder ? 'ausente/placeholder (modo mock)' : `configurada (${source})`}`,
  );
  if (placeholder) ok = false;
}

if (effective.EXPO_PUBLIC_SUPABASE_URL) {
  try {
    const url = new URL(effective.EXPO_PUBLIC_SUPABASE_URL);
    if (url.protocol !== 'https:' && url.hostname !== 'localhost') {
      console.log('EXPO_PUBLIC_SUPABASE_URL: use HTTPS fora de localhost.');
      ok = false;
    }
  } catch {
    console.log('EXPO_PUBLIC_SUPABASE_URL: URL inválida.');
    ok = false;
  }
}

console.log(
  ok
    ? 'Supabase configurado para o app.'
    : 'App continuará em modo mock até configurar o .env ou o app config público.',
);
