import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  exploreCategories,
  exploreCategoryById,
  matchesExploreCategory,
} from '../domain/explore';
import { compatibility, initials } from '../domain/logic';
import { formatDistance } from '../domain/settings';
import type { DistanceUnit, Profile } from '../domain/types';
import type { AppTheme } from '../theme';

interface Props {
  profiles: Profile[];
  currentInterests: string[];
  selectedCategoryId: string | null;
  distanceUnit: DistanceUnit;
  locationStatus: string;
  premium: boolean;
  likesLeft: number;
  theme: AppTheme;
  onSelectCategory: (categoryId: string | null) => void;
  onOpenDiscovery: (categoryId: string) => void;
  onOpenProfile: (profile: Profile) => void;
  onOpenPremium: () => void;
  onOpenSettings: () => void;
}

export function ExploreScreen({
  profiles,
  currentInterests,
  selectedCategoryId,
  distanceUnit,
  locationStatus,
  premium,
  likesLeft,
  theme,
  onSelectCategory,
  onOpenDiscovery,
  onOpenProfile,
  onOpenPremium,
  onOpenSettings,
}: Props) {
  const [showingList, setShowingList] = useState(Boolean(selectedCategoryId));
  const styles = useMemo(() => createStyles(theme), [theme]);
  const selectedCategory = exploreCategoryById(selectedCategoryId);
  const compatibleProfiles = useMemo(
    () => profiles.filter((profile) => matchesExploreCategory(profile, selectedCategoryId)),
    [profiles, selectedCategoryId],
  );

  useEffect(() => {
    setShowingList(Boolean(selectedCategoryId));
  }, [selectedCategoryId]);

  function chooseCategory(categoryId: string) {
    onSelectCategory(categoryId);
    setShowingList(true);
  }

  function clearCategory() {
    onSelectCategory(null);
    setShowingList(false);
  }

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <Text style={styles.logo}>♥ Vínculo</Text>
        <View style={styles.topActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir Premium"
            style={styles.premiumPill}
            onPress={onOpenPremium}
          >
            <Text style={styles.premiumPillText}>
              {premium ? 'Premium ativo' : `♥ ${likesLeft}/30 · Premium`}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Abrir configurações"
            style={styles.settingsButton}
            onPress={onOpenSettings}
          >
            <Text style={styles.settingsButtonText}>⚙</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {showingList && selectedCategory ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar para categorias do Explorar"
              style={styles.backButton}
              onPress={() => setShowingList(false)}
            >
              <Text style={styles.backButtonText}>‹ Explorar</Text>
            </Pressable>

            <View style={[styles.categoryHero, { backgroundColor: selectedCategory.colors[0] }]}>
              <View style={[styles.heroGlow, { backgroundColor: selectedCategory.colors[1] }]} />
              <Text style={styles.heroSymbol}>{selectedCategory.symbol}</Text>
              <View style={styles.heroFooter}>
                <View style={styles.flex}>
                  <Text style={styles.heroTitle}>{selectedCategory.label}</Text>
                  <Text style={styles.heroDescription}>{selectedCategory.description}</Text>
                </View>
                <Text style={styles.heroCount}>{selectedCategory.fictionalCount}</Text>
              </View>
            </View>

            <View style={styles.listHeader}>
              <View style={styles.flex}>
                <Text style={styles.listTitle}>Perfis fictícios compatíveis</Text>
                <Text style={styles.muted}>
                  {compatibleProfiles.length} no MVP · quantidade do card é demonstrativa
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Limpar categoria selecionada"
                style={styles.clearButton}
                onPress={clearCategory}
              >
                <Text style={styles.clearButtonText}>Limpar</Text>
              </Pressable>
            </View>

            {compatibleProfiles.length > 0 ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir ${selectedCategory.label} na descoberta`}
                  style={styles.discoveryButton}
                  onPress={() => onOpenDiscovery(selectedCategory.id)}
                >
                  <Text style={styles.discoveryButtonText}>Abrir na descoberta</Text>
                </Pressable>
                {compatibleProfiles.map((profile) => (
                  <Pressable
                    key={profile.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Ver apresentação de ${profile.name}`}
                    style={styles.profileRow}
                    onPress={() => onOpenProfile(profile)}
                  >
                    <View style={[styles.avatar, { backgroundColor: profile.gradient[0] }]}>
                      <Text style={styles.avatarText}>{initials(profile.name)}</Text>
                    </View>
                    <View style={styles.flex}>
                      <Text style={styles.profileName}>
                        {profile.name}, {profile.age}{profile.verifiedConcept ? ' ✓' : ''}
                      </Text>
                      <Text style={styles.muted}>
                        {profile.location.city} · {formatDistance(profile.distanceKm, distanceUnit)}
                      </Text>
                      <Text style={styles.profileMeta}>
                        {compatibility(currentInterests, profile)}% compatível · {profile.presentation.lookingForChip}
                      </Text>
                    </View>
                    <Text style={styles.arrow}>›</Text>
                  </Pressable>
                ))}
              </>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Nenhum perfil fictício agora</Text>
                <Text style={styles.muted}>
                  Ajuste idade, distância ou preferências nas Configurações, ou limpe a categoria.
                </Text>
                <Pressable style={styles.discoveryButton} onPress={clearCategory}>
                  <Text style={styles.discoveryButtonText}>Ver todas as categorias</Text>
                </Pressable>
              </View>
            )}
          </>
        ) : (
          <>
            <Text style={styles.pageTitle}>Explorar</Text>
            <Text style={styles.subtitle}>
              Escolha um clima e veja perfis fictícios compatíveis.
            </Text>
            <Text style={styles.location}>{locationStatus}</Text>

            {selectedCategory && (
              <View style={styles.activeFilter}>
                <Text style={styles.activeFilterText}>Filtro ativo: {selectedCategory.label}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Limpar filtro do Explorar"
                  onPress={clearCategory}
                >
                  <Text style={styles.activeFilterClear}>Limpar</Text>
                </Pressable>
              </View>
            )}

            <View style={styles.grid}>
              {exploreCategories.map((category) => {
                const actualCount = profiles.filter((profile) =>
                  matchesExploreCategory(profile, category.id),
                ).length;
                return (
                  <Pressable
                    key={category.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Explorar ${category.label}, ${actualCount} perfis fictícios no MVP`}
                    style={[styles.categoryCard, { backgroundColor: category.colors[0] }]}
                    onPress={() => chooseCategory(category.id)}
                  >
                    <View style={[styles.cardGlow, styles.cardGlowOne, { backgroundColor: category.colors[1] }]} />
                    <View style={[styles.cardGlow, styles.cardGlowTwo, { backgroundColor: category.colors[1] }]} />
                    <View style={styles.actualCountBadge}>
                      <Text style={styles.actualCountText}>{actualCount} no MVP</Text>
                    </View>
                    <View style={styles.symbolWrap}>
                      <Text style={styles.symbol}>{category.symbol}</Text>
                    </View>
                    <View style={styles.cardFooter}>
                      <Text style={styles.categoryLabel} numberOfLines={2}>{category.label}</Text>
                      <Text style={styles.categoryCount}>{category.fictionalCount}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.note}>
              Categorias e quantidades são demonstrativas. Os perfis são fictícios, adultos e usam
              ilustrações próprias do Vínculo.
            </Text>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function createStyles(theme: AppTheme) {
  const colors = theme.colors;
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    topBar: {
      minHeight: 64,
      paddingHorizontal: 18,
      paddingVertical: 10,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      backgroundColor: colors.background,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    logo: { color: colors.primary, fontSize: 25, fontWeight: '900' },
    topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    premiumPill: {
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    premiumPillText: { color: colors.text, fontWeight: '800', fontSize: 13 },
    settingsButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceMuted,
      borderWidth: 1,
      borderColor: colors.border,
    },
    settingsButtonText: { color: colors.text, fontSize: 22, fontWeight: '900' },
    content: { padding: 18, paddingBottom: 118, backgroundColor: colors.background },
    pageTitle: { color: colors.text, fontSize: 44, lineHeight: 50, fontWeight: '900' },
    subtitle: { color: colors.muted, fontSize: 16, lineHeight: 22, marginTop: 6 },
    location: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 8 },
    activeFilter: {
      marginTop: 16,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: 999,
      paddingHorizontal: 15,
      paddingVertical: 11,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    activeFilterText: { color: colors.text, fontWeight: '800', flex: 1 },
    activeFilterClear: { color: colors.primary, fontWeight: '900' },
    grid: {
      marginTop: 20,
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 14,
    },
    categoryCard: {
      width: '48.5%',
      height: 218,
      borderRadius: 24,
      overflow: 'hidden',
      padding: 15,
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: theme.dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.16)',
    },
    cardGlow: { position: 'absolute', borderRadius: 999, opacity: 0.48 },
    cardGlowOne: { width: 190, height: 190, right: -82, top: -72 },
    cardGlowTwo: { width: 150, height: 150, left: -76, bottom: 18, opacity: 0.3 },
    actualCountBadge: {
      alignSelf: 'flex-end',
      backgroundColor: 'rgba(0,0,0,0.48)',
      borderRadius: 999,
      paddingHorizontal: 9,
      paddingVertical: 5,
    },
    actualCountText: { color: '#ffffff', fontSize: 11, fontWeight: '900' },
    symbolWrap: {
      alignSelf: 'center',
      width: 86,
      height: 86,
      borderRadius: 43,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.2)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.55)',
    },
    symbol: { color: '#ffffff', fontSize: 38, fontWeight: '900', textAlign: 'center' },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
      gap: 8,
    },
    categoryLabel: {
      flex: 1,
      color: '#ffffff',
      fontSize: 19,
      lineHeight: 23,
      fontWeight: '900',
      textShadowColor: 'rgba(0,0,0,0.45)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    categoryCount: {
      color: '#ffffff',
      fontSize: 14,
      fontWeight: '900',
      backgroundColor: 'rgba(0,0,0,0.42)',
      borderRadius: 999,
      paddingHorizontal: 8,
      paddingVertical: 4,
      overflow: 'hidden',
    },
    note: { color: colors.muted, lineHeight: 20, marginTop: 18 },
    backButton: { alignSelf: 'flex-start', paddingVertical: 8, paddingRight: 12 },
    backButtonText: { color: colors.text, fontSize: 19, fontWeight: '900' },
    categoryHero: {
      minHeight: 218,
      borderRadius: 28,
      overflow: 'hidden',
      padding: 20,
      justifyContent: 'space-between',
      borderWidth: 1,
      borderColor: theme.dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.16)',
    },
    heroGlow: {
      position: 'absolute',
      width: 300,
      height: 300,
      borderRadius: 150,
      right: -110,
      top: -120,
      opacity: 0.5,
    },
    heroSymbol: {
      alignSelf: 'center',
      color: '#ffffff',
      fontSize: 58,
      fontWeight: '900',
      backgroundColor: 'rgba(255,255,255,0.2)',
      borderRadius: 999,
      paddingHorizontal: 24,
      paddingVertical: 10,
      overflow: 'hidden',
    },
    heroFooter: { flexDirection: 'row', alignItems: 'flex-end', gap: 14 },
    heroTitle: {
      color: '#ffffff',
      fontSize: 31,
      lineHeight: 36,
      fontWeight: '900',
      textShadowColor: 'rgba(0,0,0,0.45)',
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 4,
    },
    heroDescription: { color: '#ffffff', lineHeight: 20, marginTop: 5, fontWeight: '700' },
    heroCount: {
      color: '#ffffff',
      fontWeight: '900',
      backgroundColor: 'rgba(0,0,0,0.42)',
      borderRadius: 999,
      paddingHorizontal: 10,
      paddingVertical: 6,
      overflow: 'hidden',
    },
    listHeader: {
      marginTop: 22,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    listTitle: { color: colors.text, fontSize: 23, lineHeight: 28, fontWeight: '900' },
    muted: { color: colors.muted, lineHeight: 20, marginTop: 3 },
    clearButton: {
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: 999,
      paddingHorizontal: 14,
      paddingVertical: 9,
    },
    clearButtonText: { color: colors.text, fontWeight: '900' },
    discoveryButton: {
      marginTop: 16,
      backgroundColor: colors.primary,
      borderRadius: 999,
      padding: 15,
      alignItems: 'center',
    },
    discoveryButtonText: { color: '#ffffff', fontWeight: '900' },
    profileRow: {
      marginTop: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 22,
      padding: 14,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 13,
    },
    avatar: { width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: '#ffffff', fontSize: 20, fontWeight: '900' },
    profileName: { color: colors.text, fontSize: 18, fontWeight: '900' },
    profileMeta: { color: colors.primary, fontWeight: '800', marginTop: 3 },
    arrow: { color: colors.muted, fontSize: 32, fontWeight: '700' },
    emptyCard: {
      marginTop: 16,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 24,
      padding: 20,
    },
    emptyTitle: { color: colors.text, fontSize: 21, fontWeight: '900' },
  });
}
