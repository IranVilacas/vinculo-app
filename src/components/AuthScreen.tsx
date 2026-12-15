import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  AUTH_CODE_LENGTH,
  AuthValidationError,
  formatPhoneInput,
  resendCooldownRemaining,
  sanitizeAuthCodeInput,
  validateAdultAge,
  validateDisplayName,
  type AuthIdentifier,
  type AuthIntent,
  type AuthMethod,
} from '../domain/auth';
import {
  getBackendMode,
  parseIdentifier,
  requestAuthCode,
  resendAuthCode,
  verifyAuthCode,
  type AuthResult,
} from '../services/auth';
import type { AppTheme } from '../theme';

interface AuthScreenProps {
  theme: AppTheme;
  initialName: string;
  initialAge: number;
  onAuthenticated: (result: AuthResult, profile: { name: string; age: number }) => void;
}

type Step = 'credentials' | 'code';

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof AuthValidationError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function AuthScreen({ theme, initialName, initialAge, onAuthenticated }: AuthScreenProps) {
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [intent, setIntent] = useState<AuthIntent>('sign-in');
  const [method, setMethod] = useState<AuthMethod>('email');
  const [step, setStep] = useState<Step>('credentials');
  const [name, setName] = useState(initialName);
  const [age, setAge] = useState(String(initialAge));
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [identifierInput, setIdentifierInput] = useState('');
  const [identifier, setIdentifier] = useState<AuthIdentifier | null>(null);
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [loading, setLoading] = useState<'request' | 'verify' | 'resend' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastSentAtMs, setLastSentAtMs] = useState<number | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const codeInputRef = useRef<React.ElementRef<typeof TextInput>>(null);
  const busy = loading !== null;
  const backendMode = getBackendMode();

  useEffect(() => {
    if (!lastSentAtMs) {
      setCooldown(0);
      return undefined;
    }
    const update = () => setCooldown(resendCooldownRemaining(lastSentAtMs, Date.now()));
    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  }, [lastSentAtMs]);

  useEffect(() => {
    if (step === 'code') {
      const timer = setTimeout(() => codeInputRef.current?.focus(), 250);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [step]);

  function switchIntent(next: AuthIntent) {
    if (busy) return;
    setIntent(next);
    setStep('credentials');
    setCode('');
    setDemoCode(null);
    setError(null);
    setNotice(null);
  }

  function switchMethod(next: AuthMethod) {
    if (busy) return;
    setMethod(next);
    setIdentifierInput('');
    setError(null);
    setNotice(null);
  }

  function validatedProfile(): { name: string; age: number } {
    const validName = validateDisplayName(name);
    const validAge = validateAdultAge(age);
    if (!adultConfirmed) {
      throw new AuthValidationError('Confirme que você tem 18 anos ou mais para continuar.', 'adult_confirmation_required');
    }
    return { name: validName, age: validAge };
  }

  async function handleRequestCode() {
    if (busy) return;
    setError(null);
    setNotice(null);
    try {
      const parsed = parseIdentifier(method, identifierInput);
      const profile = intent === 'sign-up' ? validatedProfile() : undefined;
      if (intent === 'sign-in' && !adultConfirmed) {
        throw new AuthValidationError('Confirme que você tem 18 anos ou mais para continuar.', 'adult_confirmation_required');
      }
      setLoading('request');
      const result = await requestAuthCode(method, parsed.value, intent, {
        displayName: profile?.name,
        age: profile?.age,
      });
      setIdentifier(result.identifier);
      setDemoCode(result.demoCode ?? null);
      setCode('');
      setStep('code');
      setLastSentAtMs(Date.now());
      setNotice(
        result.source === 'mock'
          ? 'Modo demonstração: nenhum e-mail ou SMS real foi enviado.'
          : method === 'email'
            ? `Enviamos a confirmação para ${result.identifier.masked}. Digite o código de ${AUTH_CODE_LENGTH} dígitos se ele aparecer no e-mail, ou toque no link de confirmação.`
            : `Enviamos um código de ${AUTH_CODE_LENGTH} dígitos por SMS para ${result.identifier.masked}.`,
      );
    } catch (requestError) {
      setError(errorMessage(requestError, 'Não foi possível enviar o código. Tente novamente.'));
    } finally {
      setLoading(null);
    }
  }

  async function handleVerifyCode() {
    if (busy || !identifier) return;
    setError(null);
    try {
      setLoading('verify');
      const result = await verifyAuthCode(identifier, code);
      const profile =
        intent === 'sign-up'
          ? validatedProfile()
          : { name: name.trim() || initialName, age: Number(age) || initialAge };
      onAuthenticated(result, profile);
    } catch (verifyError) {
      setError(errorMessage(verifyError, 'Código incorreto ou expirado. Confira e tente novamente.'));
    } finally {
      setLoading(null);
    }
  }

  async function handleResend() {
    if (busy || !identifier || cooldown > 0) return;
    setError(null);
    setNotice(null);
    try {
      setLoading('resend');
      const profile = intent === 'sign-up' ? validatedProfile() : undefined;
      const result = await resendAuthCode(identifier, intent, {
        displayName: profile?.name,
        age: profile?.age,
      });
      setDemoCode(result.demoCode ?? null);
      setCode('');
      setLastSentAtMs(Date.now());
      setNotice(
        result.source === 'mock'
          ? 'Novo código demonstrativo gerado. Nenhum e-mail ou SMS real foi enviado.'
          : method === 'email'
            ? `Reenviamos o código para ${identifier.masked}. Use apenas o código mais recente.`
            : `Reenviamos o código por SMS para ${identifier.masked}. Use apenas o código mais recente.`,
      );
      codeInputRef.current?.focus();
    } catch (resendError) {
      setError(errorMessage(resendError, 'Não foi possível reenviar o código. Tente novamente.'));
    } finally {
      setLoading(null);
    }
  }

  function backToCredentials() {
    if (busy) return;
    setStep('credentials');
    setCode('');
    setDemoCode(null);
    setError(null);
    setNotice(null);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.logo}>♥ Vínculo</Text>
          <Text style={styles.title}>Relacionamento sério, com intenção e respeito.</Text>
          <Text style={styles.subtitle}>
            Entre ou crie sua conta com e-mail ou telefone e confirme com um código.
            {'\n'}Modo de dados: {backendMode === 'supabase' ? 'Supabase configurado' : 'demonstração local (mock)'}.
          </Text>

          <View style={styles.card}>
            <View style={styles.segmented} accessibilityRole="tablist">
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: intent === 'sign-in', disabled: busy }}
                disabled={busy}
                style={[styles.segment, intent === 'sign-in' && styles.segmentActive]}
                onPress={() => switchIntent('sign-in')}
              >
                <Text style={[styles.segmentText, intent === 'sign-in' && styles.segmentTextActive]}>Entrar</Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: intent === 'sign-up', disabled: busy }}
                disabled={busy}
                style={[styles.segment, intent === 'sign-up' && styles.segmentActive]}
                onPress={() => switchIntent('sign-up')}
              >
                <Text style={[styles.segmentText, intent === 'sign-up' && styles.segmentTextActive]}>Criar conta</Text>
              </Pressable>
            </View>

            {step === 'credentials' ? (
              <>
                {intent === 'sign-up' ? (
                  <>
                    <Text style={styles.label}>Nome</Text>
                    <TextInput
                      style={styles.input}
                      value={name}
                      editable={!busy}
                      autoCapitalize="words"
                      autoComplete="name"
                      placeholder="Seu nome"
                      placeholderTextColor={theme.colors.muted}
                      onChangeText={setName}
                    />
                    <Text style={styles.label}>Idade</Text>
                    <TextInput
                      style={styles.input}
                      value={age}
                      editable={!busy}
                      keyboardType="number-pad"
                      maxLength={3}
                      placeholder="18 ou mais"
                      placeholderTextColor={theme.colors.muted}
                      onChangeText={(value) => setAge(value.replace(/\D/g, '').slice(0, 3))}
                    />
                  </>
                ) : null}

                <Text style={styles.label}>Como você quer entrar?</Text>
                <View style={styles.segmented}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: method === 'email', disabled: busy }}
                    disabled={busy}
                    style={[styles.segment, method === 'email' && styles.segmentActive]}
                    onPress={() => switchMethod('email')}
                  >
                    <Text style={[styles.segmentText, method === 'email' && styles.segmentTextActive]}>E-mail</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: method === 'phone', disabled: busy }}
                    disabled={busy}
                    style={[styles.segment, method === 'phone' && styles.segmentActive]}
                    onPress={() => switchMethod('phone')}
                  >
                    <Text style={[styles.segmentText, method === 'phone' && styles.segmentTextActive]}>Telefone</Text>
                  </Pressable>
                </View>

                <Text style={styles.label}>{method === 'email' ? 'E-mail' : 'Número de telefone'}</Text>
                <TextInput
                  style={styles.input}
                  value={identifierInput}
                  editable={!busy}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete={method === 'email' ? 'email' : 'tel'}
                  keyboardType={method === 'email' ? 'email-address' : 'phone-pad'}
                  placeholder={method === 'email' ? 'nome@exemplo.com' : '(22) 99999-0000 ou +55 22 99999-0000'}
                  placeholderTextColor={theme.colors.muted}
                  onChangeText={(value) => {
                    setIdentifierInput(method === 'phone' ? formatPhoneInput(value) : value);
                    setError(null);
                  }}
                  onSubmitEditing={handleRequestCode}
                  returnKeyType="send"
                />
                <Text style={styles.helper}>
                  {method === 'email'
                    ? 'Você receberá uma confirmação por e-mail. Se o modelo estiver configurado, ela traz código e link; sem o código no modelo, use o link.'
                    : 'Você receberá um código por SMS. Para outro país, use + e o código do país.'}
                </Text>

                <View style={styles.adultRow}>
                  <Switch
                    value={adultConfirmed}
                    disabled={busy}
                    onValueChange={setAdultConfirmed}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  />
                  <Text style={styles.adultText}>Confirmo que tenho 18 anos ou mais.</Text>
                </View>

                {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
                {notice ? <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text> : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  style={[styles.primaryButton, busy && styles.buttonDisabled]}
                  onPress={handleRequestCode}
                >
                  {loading === 'request' ? (
                    <ActivityIndicator color={theme.colors.white} />
                  ) : (
                    <Text style={styles.primaryButtonText}>
                      {intent === 'sign-up' ? 'Criar conta e receber código' : 'Receber código para entrar'}
                    </Text>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.codeTitle}>Confirme seu {method === 'email' ? 'e-mail' : 'telefone'}</Text>
                <Text style={styles.helper}>
                  Digite o código de {AUTH_CODE_LENGTH} dígitos enviado para {identifier?.masked}.
                  {method === 'email' && backendMode === 'supabase'
                    ? ' Se preferir, toque no link de confirmação recebido no e-mail.'
                    : ''}
                </Text>

                {demoCode ? (
                  <View style={styles.demoBox}>
                    <Text style={styles.demoLabel}>Código demonstrativo (modo local)</Text>
                    <Text style={styles.demoCode}>{demoCode}</Text>
                    <Text style={styles.helper}>Nenhum e-mail ou SMS real foi enviado.</Text>
                  </View>
                ) : null}

                <Text style={styles.label}>Código de confirmação</Text>
                <TextInput
                  ref={codeInputRef}
                  style={[styles.input, styles.codeInput]}
                  value={code}
                  editable={!busy}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  maxLength={AUTH_CODE_LENGTH}
                  placeholder="000000"
                  placeholderTextColor={theme.colors.muted}
                  onChangeText={(value) => {
                    setCode(sanitizeAuthCodeInput(value));
                    setError(null);
                  }}
                  onSubmitEditing={handleVerifyCode}
                  returnKeyType="done"
                />

                {error ? <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text> : null}
                {notice ? <Text style={styles.notice} accessibilityLiveRegion="polite">{notice}</Text> : null}

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy || code.length !== AUTH_CODE_LENGTH }}
                  disabled={busy || code.length !== AUTH_CODE_LENGTH}
                  style={[styles.primaryButton, (busy || code.length !== AUTH_CODE_LENGTH) && styles.buttonDisabled]}
                  onPress={handleVerifyCode}
                >
                  {loading === 'verify' ? (
                    <ActivityIndicator color={theme.colors.white} />
                  ) : (
                    <Text style={styles.primaryButtonText}>Confirmar e entrar</Text>
                  )}
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy || cooldown > 0 }}
                  disabled={busy || cooldown > 0}
                  style={[styles.secondaryButton, (busy || cooldown > 0) && styles.buttonDisabled]}
                  onPress={handleResend}
                >
                  {loading === 'resend' ? (
                    <ActivityIndicator color={theme.colors.text} />
                  ) : (
                    <Text style={styles.secondaryButtonText}>
                      {cooldown > 0 ? `Reenviar código em ${cooldown}s` : 'Reenviar código'}
                    </Text>
                  )}
                </Pressable>

                <Pressable accessibilityRole="button" disabled={busy} style={styles.linkButton} onPress={backToCredentials}>
                  <Text style={styles.linkText}>
                    Usar outro {method === 'email' ? 'e-mail' : 'telefone'}
                  </Text>
                </Pressable>
              </>
            )}
          </View>

          <Text style={styles.footer}>
            Nunca compartilhe seu código. A equipe do Vínculo nunca pede código, senha ou documento pelo chat.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createStyles(theme: AppTheme) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.colors.background },
    flex: { flex: 1 },
    content: { padding: 24, paddingBottom: 40, justifyContent: 'center', flexGrow: 1 },
    logo: { color: theme.colors.primary, fontSize: 42, fontWeight: '900' },
    title: { color: theme.colors.text, fontSize: 32, fontWeight: '800', lineHeight: 39, marginTop: 18 },
    subtitle: { color: theme.colors.muted, fontSize: 16, lineHeight: 23, marginTop: 12 },
    card: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 28,
      padding: 20,
      marginTop: 28,
      gap: 4,
    },
    segmented: {
      flexDirection: 'row',
      backgroundColor: theme.colors.surfaceMuted,
      borderRadius: 999,
      padding: 4,
      marginBottom: 10,
    },
    segment: { flex: 1, borderRadius: 999, paddingVertical: 11, alignItems: 'center' },
    segmentActive: { backgroundColor: theme.colors.primary },
    segmentText: { color: theme.colors.muted, fontWeight: '800' },
    segmentTextActive: { color: theme.colors.white },
    label: { fontWeight: '700', color: theme.colors.text, marginTop: 10, marginBottom: 6 },
    input: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 14,
      paddingHorizontal: 13,
      paddingVertical: 12,
      backgroundColor: theme.colors.inputBackground,
      color: theme.colors.text,
      fontSize: 16,
    },
    codeInput: { fontSize: 28, fontWeight: '800', letterSpacing: 8, textAlign: 'center' },
    codeTitle: { color: theme.colors.text, fontSize: 24, fontWeight: '900', marginTop: 4 },
    helper: { color: theme.colors.muted, lineHeight: 20, marginTop: 8 },
    adultRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
    adultText: { flex: 1, color: theme.colors.text, fontWeight: '700', lineHeight: 20 },
    error: { color: '#f43f5e', fontWeight: '700', lineHeight: 20, marginTop: 14 },
    notice: { color: theme.colors.teal, fontWeight: '700', lineHeight: 20, marginTop: 14 },
    primaryButton: {
      backgroundColor: theme.colors.primary,
      borderRadius: 999,
      padding: 15,
      alignItems: 'center',
      marginTop: 16,
      minHeight: 52,
      justifyContent: 'center',
    },
    primaryButtonText: { color: theme.colors.white, fontWeight: '900', textAlign: 'center' },
    secondaryButton: {
      backgroundColor: theme.colors.surfaceMuted,
      borderRadius: 999,
      padding: 14,
      alignItems: 'center',
      marginTop: 10,
      minHeight: 50,
      justifyContent: 'center',
    },
    secondaryButtonText: { color: theme.colors.text, fontWeight: '800' },
    buttonDisabled: { opacity: 0.45 },
    linkButton: { alignItems: 'center', padding: 12 },
    linkText: { color: theme.colors.primaryDark, fontWeight: '800' },
    demoBox: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surfaceMuted,
      borderRadius: 18,
      padding: 14,
      marginTop: 14,
      alignItems: 'center',
    },
    demoLabel: { color: theme.colors.muted, fontWeight: '800' },
    demoCode: { color: theme.colors.text, fontSize: 32, fontWeight: '900', letterSpacing: 6, marginTop: 4 },
    footer: { color: theme.colors.muted, lineHeight: 20, marginTop: 18, textAlign: 'center' },
  });
}
