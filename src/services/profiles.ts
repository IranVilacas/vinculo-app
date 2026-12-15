import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import type { CurrentUser, Intention, LocationPlace, Preferences } from '../domain/types';
import { getCurrentUserId } from './auth';
import { assertNoError, requireData, ServiceError } from './errors';
import { preferencesRowToPreferences, profileRowToCurrentUser } from './mappers';
import { mockState } from './mockState';
import { normalizeProfilePhotos } from '../domain/photos';

export interface UpsertProfileInput {
  displayName: string;
  birthDate: string; // YYYY-MM-DD; deve indicar 18 anos ou mais.
  bio?: string;
  occupation?: string;
  intention: Intention;
  interests?: string[];
  values?: string[];
  prompts?: string[];
  location: LocationPlace;
  latitudeApprox?: number | null;
  longitudeApprox?: number | null;
  photoUrl?: string | null;
  photoUrls?: string[];
}

function cleanList(values: string[] | undefined, maxItems = 30): string[] {
  return [...new Set((values ?? []).map((value) => value.trim()).filter(Boolean))].slice(0, maxItems);
}

function assertAdultBirthDate(birthDate: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
    throw new ServiceError('Data de nascimento deve usar YYYY-MM-DD.', 'invalid_birth_date');
  }
  const birth = new Date(`${birthDate}T00:00:00Z`);
  const adultDate = new Date(birth);
  adultDate.setUTCFullYear(adultDate.getUTCFullYear() + 18);
  if (Number.isNaN(birth.getTime()) || adultDate > new Date()) {
    throw new ServiceError('O Vínculo é apenas para maiores de 18 anos.', 'adult_required');
  }
}

export async function getOwnProfile(): Promise<CurrentUser | null> {
  if (!isSupabaseConfigured) return { ...mockState.currentUser };

  const userId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  assertNoError(error, 'Não foi possível carregar seu perfil.');
  return data ? profileRowToCurrentUser(data) : null;
}

export async function upsertOwnProfile(input: UpsertProfileInput): Promise<CurrentUser> {
  assertAdultBirthDate(input.birthDate);
  const photoUrls = normalizeProfilePhotos(input.photoUrls, input.photoUrl);
  if (input.displayName.trim().length < 2) {
    throw new ServiceError('Informe um nome com pelo menos 2 caracteres.', 'invalid_name');
  }

  if (!isSupabaseConfigured) {
    const birthYear = Number(input.birthDate.slice(0, 4));
    mockState.currentUser = {
      id: mockState.currentUser.id,
      name: input.displayName.trim(),
      age: new Date().getUTCFullYear() - birthYear,
      bio: input.bio ?? '',
      intention: input.intention,
      interests: cleanList(input.interests),
      location: input.location,
      photoUrl: photoUrls[0],
      photoUrls,
    };
    return { ...mockState.currentUser };
  }

  const userId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('profiles')
    .upsert(
      {
        id: userId,
        display_name: input.displayName.trim(),
        birth_date: input.birthDate,
        bio: input.bio ?? '',
        occupation: input.occupation ?? '',
        intention: input.intention,
        interests: cleanList(input.interests),
        values: cleanList(input.values),
        prompts: cleanList(input.prompts, 10),
        city: input.location.city,
        state: input.location.state,
        country: input.location.country,
        latitude_approx: input.latitudeApprox ?? null,
        longitude_approx: input.longitudeApprox ?? null,
        photo_url: photoUrls[0] ?? null,
        photo_urls: photoUrls,
      },
      { onConflict: 'id' },
    )
    .select('*')
    .single();
  return profileRowToCurrentUser(requireData(data, error, 'Não foi possível salvar seu perfil.'));
}

export async function getOwnPreferences(): Promise<Preferences> {
  if (!isSupabaseConfigured) return { ...mockState.preferences };

  const userId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  assertNoError(error, 'Não foi possível carregar suas preferências.');
  return data ? preferencesRowToPreferences(data) : { ...mockState.preferences };
}

export async function saveOwnPreferences(
  preferences: Preferences,
  discoveryLocation?: LocationPlace,
): Promise<Preferences> {
  if (preferences.minAge < 18 || preferences.maxAge < preferences.minAge) {
    throw new ServiceError('Faixa etária inválida.', 'invalid_age_range');
  }

  if (!isSupabaseConfigured) {
    mockState.preferences = { ...preferences };
    if (discoveryLocation) mockState.currentUser.location = discoveryLocation;
    return { ...mockState.preferences };
  }

  const userId = await getCurrentUserId();
  const { data, error } = await requireSupabase()
    .from('preferences')
    .upsert(
      {
        user_id: userId,
        min_age: preferences.minAge,
        max_age: preferences.maxAge,
        max_distance_km: preferences.maxDistanceKm,
        intention: preferences.intention,
        interest: preferences.interest,
        discovery_city: discoveryLocation?.city ?? '',
        discovery_state: discoveryLocation?.state ?? '',
        discovery_country: discoveryLocation?.country ?? '',
      },
      { onConflict: 'user_id' },
    )
    .select('*')
    .single();
  return preferencesRowToPreferences(
    requireData(data, error, 'Não foi possível salvar suas preferências.'),
  );
}
