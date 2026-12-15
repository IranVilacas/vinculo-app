# Vínculo — preparação para Google Play e App Store

> **Estado em 15/12/2026:** projeto configurado para builds de loja, mas **não pronto para publicação pública**. O MVP usa perfis fictícios/mock, Premium demonstrativo e Supabase ainda não conectado. Não enviar para revisão pública como se já fosse um serviço real de relacionamento.

## Identidade configurada

| Item | Valor |
|---|---|
| Nome | Vínculo |
| Slug Expo | `vinculo-app` |
| Versão visível | `1.0.0` |
| Android package | `br.com.vinculo.app` |
| Android `versionCode` inicial | `1` |
| iOS bundle ID | `br.com.vinculo.app` |
| iOS `buildNumber` inicial | `1` |
| Orientação | Retrato |
| iPad | Não suportado nesta versão (`supportsTablet: false`) |
| Ícone | `assets/icon.png` — 1024×1024 |
| Adaptive icon Android | `assets/adaptive-icon.png` — 1024×1024, fundo preto |
| Splash | `assets/splash-icon.png`, fundo preto |

> Package/bundle ID devem ser confirmados antes do primeiro envio: depois de publicados, normalmente não podem ser trocados para o mesmo app. Também é necessário confirmar disponibilidade do nome **Vínculo** e direitos de marca nas lojas/países de lançamento.

## Permissões mínimas atuais

- **Android:** somente `ACCESS_COARSE_LOCATION` declarada. Localização fina, em segundo plano, câmera, fotos/mídia, microfone e contatos estão explicitamente bloqueados em `app.json`.
- **iOS:** somente localização aproximada durante o uso (`NSLocationWhenInUseUsageDescription`). Não há permissão de câmera/fotos porque o MVP não seleciona nem envia fotos reais.
- O código solicita localização em primeiro plano e usa `Accuracy.Lowest`; a interface mostra cidade/região aproximada. Não adicionar foto/câmera sem atualizar permissões, privacidade, formulários das lojas e moderação.

## Privacy manifest iOS

`app.json` declara em `expo.ios.privacyManifests`:

- sem tracking e sem domínios de tracking;
- localização aproximada para funcionamento do app, não vinculada à identidade e não usada para tracking;
- `UserDefaults` (`CA92.1`) e timestamp de arquivo (`C617.1`), razões presentes nos manifests das dependências React Native/AsyncStorage/Expo instaladas.

Antes do envio, conferir o `PrivacyInfo.xcprivacy` gerado no build e qualquer e-mail da Apple sobre APIs de razão obrigatória. Se backend, analytics, crash reporting, fotos ou pagamentos forem adicionados, revisar o manifesto e os rótulos de privacidade.

## Builds de produção (não executados nesta preparação)

Pré-requisitos: EAS CLI, login Expo, credenciais de assinatura e variáveis de ambiente de produção configuradas no EAS. Nunca colocar segredos no repositório.

```bash
npm run config:check
npm run typecheck
npm test

# Android: gera AAB para Google Play
npm run build:android:production

# iOS: gera IPA assinado para App Store Connect/TestFlight
npm run build:ios:production

# Ou ambos
npm run build:production
```

O perfil `production` usa distribuição `store`, `autoIncrement: true`, Android `app-bundle` e iOS para aparelho real (`simulator: false`). Como `appVersionSource` é `remote`, o EAS gerencia os próximos `versionCode`/`buildNumber`; os valores `1` em `app.json` são a base inicial/documental.

Envio, somente depois de contas/fichas aprovadas internamente:

```bash
npm run submit:android:production
npm run submit:ios:production
```

O submit Android está configurado para trilha `internal` e `releaseStatus: draft`, para reduzir risco de publicação acidental. iOS exige app criado no App Store Connect e credenciais Apple; Android exige app criado no Play Console e acesso de serviço autorizado, se o envio for automatizado.

## Checklist de publicação

### Produto e segurança — bloqueadores

- [ ] Conectar backend real (Supabase ou equivalente) com Auth, banco, storage, RLS e ambientes separados.
- [ ] Substituir perfis fictícios por usuários reais somente com consentimento, ou deixar claro que é teste fechado.
- [ ] Verificação de idade 18+ adequada ao país; autodeclaração sozinha pode não bastar.
- [ ] Cadastro/login, recuperação de conta, exclusão de conta e exportação/exclusão de dados funcionais.
- [ ] Moderação de perfis/fotos/mensagens, denúncia, bloqueio, anti-spam/anti-golpe e fila humana de revisão.
- [ ] Política de conteúdo, resposta a abuso/exploração e canal de emergência/suporte.
- [ ] Termos e privacidade finais revisados juridicamente e hospedados em URLs públicas HTTPS.
- [ ] Pagamentos reais pelas lojas (Play Billing/StoreKit) se Premium for vendido; remover ativação demonstrativa.
- [ ] Testes em aparelhos Android/iOS reais, acessibilidade, desempenho e recuperação de erros.
- [ ] Conta de demonstração para revisores, sem dados pessoais reais.

### Google Play

- [ ] Conta Play Console do responsável legal e verificação de identidade/organização.
- [ ] App criado com package `br.com.vinculo.app`.
- [ ] AAB de produção assinado e Play App Signing configurado.
- [ ] Ficha pt-BR, ícone 512×512, feature graphic 1024×500 e screenshots de telefone.
- [ ] Data Safety, classificação de conteúdo, público-alvo 18+, anúncios/compras no app.
- [ ] Política de privacidade pública, e-mail de suporte e exclusão de conta (app + web, quando aplicável).
- [ ] Teste interno/fechado antes da produção; cumprir requisitos de testadores da conta, se aplicáveis.

### App Store

- [ ] Apple Developer Program ativo e contratos/impostos/banco configurados se houver venda.
- [ ] App ID `br.com.vinculo.app` e app criado no App Store Connect.
- [ ] IPA de produção enviado ao TestFlight e testado.
- [ ] Ficha pt-BR, screenshots iPhone exigidas, ícone e informações de revisão.
- [ ] App Privacy, classificação etária 18+ e descritor de relacionamento/dating quando apresentado.
- [ ] Política de privacidade, URL de suporte e conta demo para revisão.
- [ ] Compras no app via StoreKit, restauração de compras e termos de assinatura, se Premium for vendido.

## Documentos desta pasta

- [`ficha-lojas-pt-BR.md`](./ficha-lojas-pt-BR.md) — textos de ficha e notas de revisão.
- [`politica-de-privacidade-rascunho.md`](./politica-de-privacidade-rascunho.md) — rascunho, não publicar sem revisão e placeholders preenchidos.
- [`termos-de-uso-rascunho.md`](./termos-de-uso-rascunho.md) — rascunho 18+.
- [`formularios-seguranca-idade.md`](./formularios-seguranca-idade.md) — respostas sugeridas para estado atual e produção futura.
- [`screenshots-e-materiais.md`](./screenshots-e-materiais.md) — lista de capturas e materiais.
- [`contas-e-bloqueios.md`](./contas-e-bloqueios.md) — contas, custos a confirmar e bloqueios reais.

## Fontes oficiais para conferir no envio

- Expo — privacy manifests: https://docs.expo.dev/guides/apple-privacy/
- Android Developers — declarar uso de dados: https://developer.android.com/privacy-and-security/declare-data-use
- Apple Developer — novos descritores de idade: https://developer.apple.com/news/?id=yxkh08us

Regras, tamanhos e formulários mudam; validar nos consoles no dia do envio.
