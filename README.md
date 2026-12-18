# Vínculo — MVP de relacionamento sério

MVP funcional em **React Native + Expo + TypeScript** para validar um aplicativo de relacionamento sério para adultos, com descoberta por cartões, compatibilidade, match, chat, Premium demonstrativo, segurança e integração com **Supabase**.

> O app está conectado ao projeto Supabase `wufpksaljmlornrnigqo` por URL + publishable key pública em `expo.extra` no `app.json`; o `.env` local ignorado tem prioridade quando presente. Publishable key não é segredo administrativo: a proteção vem de Auth, RLS e RPCs. Nunca coloque `service_role`, secret key, senha do banco ou JWT secret no app/repositório.

## Funcionalidades

- Login/cadastro por **e-mail ou telefone** com código de confirmação de 6 dígitos, reenvio com cooldown de 60s, link de confirmação por e-mail, validação BR/internacional e erros em pt-BR. No mock o código é demonstrativo na tela; no Supabase vai por e-mail/SMS.
- Edição de perfil, bio, idade, interesses e preferências.
- Deck de perfis adultos com avatares por iniciais e gradientes.
- Swipe por gesto e botões: passar, super curtir e curtir.
- Filtros por idade, distância, intenção e interesse.
- Limite gratuito de **30 curtidas por dia**, validado por RPC quando o Supabase está ativo.
- Match mútuo com modal, lista de matches e chat privado.
- Premium simulado no mock e leitura de assinatura real no Supabase:
  - diária: **R$ 10,00**
  - mensal: **R$ 29,00**
  - anual: **R$ 359,00** com selo de **10% de desconto**
  - curtidas ilimitadas
  - mudança de cidade, estado, país e busca mundial de descoberta
- Localização atual com permissão do Expo Location e exibição aproximada.
- Denúncia, bloqueio e central de segurança.
- Fallback mock apenas se nem o `.env` nem o app config público tiverem URL/chave pública válidas.

## Como rodar

Pré-requisitos: Node.js LTS e aplicativo Expo Go no celular, ou emulador Android/iOS.

```bash
npm install
npm run check:env
npm start
```

Sem `.env`, o app usa a configuração pública do `app.json`. Para apontar para outro projeto, copie `.env.example` para `.env` e preencha as variáveis locais.

Depois, escaneie o QR Code com o Expo Go ou use:

```bash
npm run android
npm run ios
npm run web
```

Validações após instalar dependências:

```bash
npm run typecheck
npm test
npm run export:android-ios
npm run export:web
```

Para Expo Go, tunnel, APK/AAB/IPA com EAS Build e limitações das lojas, veja [`docs/como-rodar-android-ios.md`](docs/como-rodar-android-ios.md).

Em 15/12/2026, o projeto Supabase foi verificado pela API pública: Auth por e-mail habilitado, telefone/SMS desabilitado e tabelas presentes com acesso anônimo negado. Ainda falta testar o fluxo completo com usuários adultos de teste após reexecutar o `schema.sql` corrigido.

## Conectar o Supabase

Siga o passo a passo completo em [`docs/supabase-setup.md`](docs/supabase-setup.md). Resumo:

1. Crie um projeto Supabase de desenvolvimento.
2. Execute [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor.
3. Habilite Auth por e-mail e telefone, template com `{{ .Token }}`, redirect `vinculo://auth/callback` e provedor SMS.
4. Copie `.env.example` para `.env`.
5. Preencha somente no seu computador:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=COLE_A_ANON_KEY_PUBLICA_AQUI
```

6. Reinicie o Expo:

```bash
npm run check:env
npx expo start -c
```

Nunca coloque `service_role`, secret key, senha do banco ou JWT secret no aplicativo. A anon/publishable key é pública por desenho; a proteção vem de Auth, RLS e RPCs validadas no servidor.

## Estrutura

```text
App.tsx                         fluxo principal e navegação por abas
src/components/                 cartão, modal de match e modal Premium
src/data/mock.ts                perfis e respostas fictícias
src/domain/types.ts             tipos do domínio
src/domain/logic.ts             limite, filtros, compatibilidade e match
src/lib/supabase.ts             cliente Supabase ou null em modo mock
src/lib/supabaseConfig.ts       validação pura das variáveis públicas
src/lib/database.types.ts       tipos das tabelas e RPCs
src/services/auth.ts            e-mail/telefone com código, link, logout e sessão
src/domain/auth.ts              validação/normalização de e-mail, telefone e código
src/components/AuthScreen.tsx   tela Entrar/Criar conta com confirmação
src/services/profiles.ts        perfil próprio e preferências
src/services/discovery.ts       descoberta por RPC ou mock
src/services/swipes.ts          swipe, limite diário e match
src/services/matches.ts         lista de matches
src/services/messages.ts        mensagens e Realtime
src/services/subscriptions.ts   Premium somente leitura no backend real
src/services/safety.ts          denúncia e bloqueio
docs/arquitetura.md             decisões e evolução
docs/modelo-de-dados.md         entidades e regras
docs/supabase-setup.md          criação, schema, Auth, RLS e testes
supabase/schema.sql             tabelas, grants, RLS, RPCs e Realtime
scripts/check-env.mjs           verifica presença das variáveis sem imprimir valores
tests/logic.test.ts             testes da lógica principal
tests/supabase-config.test.ts   testes de configuração/fallback
```

## Decisões de produto e engenharia

- **Relacionamento sério:** intenção, valores, interesses e compatibilidade aparecem antes de qualquer conversa.
- **Sem copiar outro app:** nome, textos, identidade e componentes são próprios; apenas padrões gerais de descoberta são usados.
- **Mock primeiro:** permite validar experiência sem expor pessoas reais.
- **Supabase com RLS:** descoberta, swipe/match e leitura de mensagens passam por RPCs; cliente não altera verificação adulta nem assinatura.
- **Localização aproximada:** permissão explícita, sem endereço exato e sem retornar coordenadas de outros usuários.
- **Premium honesto:** no mock é simulado; cobrança real exige loja oficial e validação de recibo/webhook no servidor.

## Próximos passos

1. Reexecutar o `supabase/schema.sql` corrigido no SQL Editor para alinhar as RPCs esperadas pelo app.
2. Configurar template de e-mail com `{{ .Token }}`, redirect `vinculo://auth/callback` e, se telefone for usado, provedor SMS.
3. Testar Auth, descoberta, match, chat, bloqueio e denúncia com dois usuários adultos de teste e um terceiro usuário sem acesso.
4. Implementar verificação adulta real, moderação, fotos em bucket privado e exclusão de conta.
5. Implementar assinatura oficial da Play Store/App Store com validação no servidor.
6. Publicar política de privacidade, termos, suporte e canais de apelação.
7. Fazer teste fechado antes de produção.

## Limitações atuais

- O banco conectado ainda precisa do `schema.sql` corrigido reexecutado: a API pública mostrou RPCs com nomes diferentes dos esperados (`discover_profiles`/`mark_match_messages_read`) e ausência de `get_discovery_profiles`/`record_swipe`.
- Auth por e-mail está habilitado; telefone/SMS está desabilitado no projeto. O código OTP por e-mail só aparece se o template incluir `{{ .Token }}`; sem isso, o fluxo utilizável é o link mágico.
- A descoberta real exige `is_adult_verified = true`; contas novas ficam aguardando verificação adulta.
- Fotos, verificação adulta real, moderação operacional e pagamento real ainda não foram implementados.
- Distâncias dos perfis fictícios são valores de demonstração.
- Preços são conceitos definidos para o protótipo e devem ser revisados antes de cobrança.

## Preparação para Google Play e App Store

O projeto está configurado para builds de loja Android/iOS, mas **ainda não está pronto para publicação pública**: verificação adulta, moderação, pagamentos reais e alinhamento final do schema ainda estão pendentes.

Checklist, ficha pt-BR, privacidade/termos em rascunho, formulários de segurança/idade, screenshots, contas e bloqueios estão em [`docs/lojas/README.md`](docs/lojas/README.md).

Scripts de produção (não executam publicação sozinhos):

```bash
npm run config:check
npm run build:android:production  # AAB para Google Play
npm run build:ios:production      # IPA para App Store Connect/TestFlight
npm run build:ios:testflight      # perfil TestFlight (requer Apple Developer)
```

## Galeria de fotos

O perfil aceita até **10 fotos** selecionadas da galeria em Android, iOS e web. A primeira foto é a única principal; toque em uma foto para ampliar, trocar a principal, reordenar ou remover. No Supabase, a ordem fica em `profiles.photo_urls`, `photo_url` guarda a principal e os arquivos usam o bucket privado `profile-photos`. Reexecute `supabase/schema.sql` para ativar a coluna e as RPCs atualizadas.

---
<!-- marca-iran-vilacas -->
### ✦ Marca do autor

<p align="center"><img src="https://raw.githubusercontent.com/IranVilacas/IranVilacas/main/assets/marca-iran.jpg" alt="Marca de Iran Vilacas" width="420"></p>

**Iran Vilacas** — Analista de Desenvolvimento Jr. | Sistemas de Informação  
[GitHub](https://github.com/IranVilacas) · [LinkedIn](https://www.linkedin.com/in/iran-vilacas-0ba99320a/) · Rio das Ostras/RJ, Brasil

> Construído com curiosidade, código e persistência. — **Iran Vilacas**
