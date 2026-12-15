export const MAX_PROFILE_PHOTOS = 10;

/** Galeria ordenada: índice 0 é sempre a única foto principal do perfil. */
export function normalizeProfilePhotos(
  photoUrls?: readonly (string | null | undefined)[] | null,
  primaryPhotoUrl?: string | null,
): string[] {
  const ordered = [primaryPhotoUrl, ...(photoUrls ?? [])]
    .map((uri) => uri?.trim())
    .filter((uri): uri is string => Boolean(uri));
  return [...new Set(ordered)].slice(0, MAX_PROFILE_PHOTOS);
}

export function addProfilePhotos(current: readonly string[], additions: readonly string[]): string[] {
  return normalizeProfilePhotos([...current, ...additions], current[0]);
}

export function removeProfilePhoto(current: readonly string[], index: number): string[] {
  return normalizeProfilePhotos(current.filter((_, itemIndex) => itemIndex !== index));
}

export function setPrimaryProfilePhoto(current: readonly string[], index: number): string[] {
  if (!current[index]) return normalizeProfilePhotos(current);
  return normalizeProfilePhotos(current, current[index]);
}

export function moveProfilePhoto(current: readonly string[], index: number, direction: -1 | 1): string[] {
  const target = index + direction;
  if (!current[index] || target < 0 || target >= current.length) return normalizeProfilePhotos(current);
  const next = [...current];
  [next[index], next[target]] = [next[target], next[index]];
  return normalizeProfilePhotos(next, next[0]);
}
