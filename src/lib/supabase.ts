import 'react-native-get-random-values';
import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import type { Database } from './database.types';
import {
  missingSupabaseVariables,
  resolveSupabaseConfig,
  type BackendMode,
  type PublicSupabaseExtra,
} from './supabaseConfig';

// O Expo substitui variáveis EXPO_PUBLIC_* em tempo de bundle.
// Nunca use service_role/secret key aqui: tudo que entra no app pode ser extraído.
const rawSupabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const rawSupabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const publicExtra = Constants.expoConfig?.extra as PublicSupabaseExtra | undefined;

export const supabaseConfig = resolveSupabaseConfig(
  rawSupabaseUrl,
  rawSupabaseAnonKey,
  publicExtra,
);
export const missingSupabaseEnv = supabaseConfig
  ? []
  : missingSupabaseVariables(rawSupabaseUrl, rawSupabaseAnonKey);
export const isSupabaseConfigured = supabaseConfig !== null;

export const supabase: SupabaseClient<Database> | null = supabaseConfig
  ? createClient<Database>(supabaseConfig.url, supabaseConfig.anonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

let appStateListenerRegistered = false;

function registerAuthAutoRefresh(client: SupabaseClient<Database>): void {
  if (appStateListenerRegistered) return;
  appStateListenerRegistered = true;

  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      void client.auth.startAutoRefresh();
    } else {
      void client.auth.stopAutoRefresh();
    }
  });
}

if (supabase) registerAuthAutoRefresh(supabase);

export function getBackendMode(): BackendMode {
  return isSupabaseConfigured ? 'supabase' : 'mock';
}

export function requireSupabase(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      `Supabase não configurado. Variáveis ausentes ou inválidas: ${missingSupabaseEnv.join(', ') || 'configuração inválida'}.`,
    );
  }
  return supabase;
}
