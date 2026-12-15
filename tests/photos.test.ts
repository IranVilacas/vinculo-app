import {
  addProfilePhotos,
  MAX_PROFILE_PHOTOS,
  moveProfilePhoto,
  normalizeProfilePhotos,
  removeProfilePhoto,
  setPrimaryProfilePhoto,
} from '../src/domain/photos';

describe('galeria de fotos do perfil', () => {
  it('mantém no máximo 10 fotos sem duplicar e com uma principal', () => {
    const photos = Array.from({ length: 12 }, (_, index) => `foto-${index}.jpg`);
    expect(normalizeProfilePhotos([...photos, photos[0]], 'principal.jpg')).toEqual([
      'principal.jpg',
      ...photos.slice(0, 9),
    ]);
    expect(MAX_PROFILE_PHOTOS).toBe(10);
  });

  it('adiciona várias fotos sem trocar a principal existente', () => {
    expect(addProfilePhotos(['a.jpg'], ['b.jpg', 'c.jpg', 'a.jpg'])).toEqual(['a.jpg', 'b.jpg', 'c.jpg']);
  });

  it('seleciona outra foto como principal e remove promovendo a próxima', () => {
    expect(setPrimaryProfilePhoto(['a.jpg', 'b.jpg', 'c.jpg'], 2)).toEqual(['c.jpg', 'a.jpg', 'b.jpg']);
    expect(removeProfilePhoto(['a.jpg', 'b.jpg', 'c.jpg'], 0)).toEqual(['b.jpg', 'c.jpg']);
  });

  it('reordena fotos vizinhas sem ultrapassar os limites', () => {
    expect(moveProfilePhoto(['a.jpg', 'b.jpg', 'c.jpg'], 1, 1)).toEqual(['a.jpg', 'c.jpg', 'b.jpg']);
    expect(moveProfilePhoto(['a.jpg', 'b.jpg'], 0, -1)).toEqual(['a.jpg', 'b.jpg']);
  });
});
