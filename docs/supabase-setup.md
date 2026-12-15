# Configurar o Supabase do Vínculo

Este guia prepara o backend real do MVP sem colocar segredos no código. O projeto atual usa URL + publishable key pública em `expo.extra` no `app.json`, com `.env` local ignorado tendo prioridade. Sem nenhuma configuração válida, o aplicativo continua em **modo mock**.

> Estado verificado em 15/12/2026 no projeto `wufpksaljmlornrnigqo`: Auth por e-mail habilitado, telefone/SMS desabilitado, tabelas presentes e acesso anônimo negado. A API pública indicou RPCs divergentes das esperadas pelo app; reexecute o `schema.sql` corrigido antes do teste completo. Sem `{{ .Token }}` no template, o e-mail traz link mágico, mas não o código digitável.

## 1. Criar o projeto

1. Acesse o painel do Supabase e crie uma conta, se ainda não tiver.
2. Crie um projeto novo, por exemplo `vinculo-dev`.
3. Escolha uma região próxima dos usuários de teste e uma senha forte para o banco.
4. Guarde a senha do banco em um gerenciador de senhas. Ela **não** vai no aplicativo.
5. Aguarde o projeto ficar pronto.

Use um projeto separado para desenvolvimento/teste. Não teste RLS, exclusões ou migrações diretamente em produção.

## 2. Executar o schema

1. No projeto Supabase, abra **SQL Editor**.
2. Crie uma nova query.
3. Copie todo o conteúdo de [`supabase/schema.sql`](../supabase/schema.sql).
4. Execute a query uma vez em um projeto novo.
5. Confira em **Table Editor** se existem:
   - `profiles`
   - `preferences`
   - `swipes`
   - `matches`
   - `messages`
   - `subscriptions`
   - `blocks`
   - `reports`
6. Confira em **Authentication > Policies** se RLS está habilitado nas tabelas públicas.

O schema cria também as RPCs:

- `get_discovery_profiles`: descoberta sem coordenadas, e-mail, data de nascimento ou indicação de quem curtiu você.
- `record_swipe`: valida limite gratuito de 30 curtidas/dia, Premium, bloqueios e match mútuo no servidor.
- `get_my_matches`: lista matches e perfil público controlado da outra pessoa.
- `mark_messages_read`: marca somente mensagens recebidas no match ativo.

### Importante sobre verificação adulta

Descoberta e swipe exigem `profiles.is_adult_verified = true`. O cliente não pode alterar esse campo. Isso evita que uma conta se declare verificada sozinha.

Para produção, esse campo só deve virar `true` após um processo real e proporcional de verificação de idade/identidade, com revisão jurídica e de privacidade. Para o teste com dois usuários adultos conhecidos, um administrador pode marcar os perfis de teste pelo SQL Editor, como explicado no passo 7.

## 3. Habilitar Auth por e-mail e telefone com código

O fluxo do app é sem senha: **Entrar** ou **Criar conta** → e-mail **ou** telefone → código de 6 dígitos. No e-mail, a pessoa também pode tocar no link de confirmação.

### E-mail (código + link)

1. Abra **Authentication > Providers** ou **Authentication > Sign In / Providers**.
2. Habilite **Email** e mantenha a confirmação de e-mail ativa para produção.
3. Em **Authentication > Email Templates**, revise os modelos de confirmação/magic link em pt-BR e garanta que o código apareça no corpo com `{{ .Token }}`; sem isso, o usuário recebe só o link e não consegue digitar o código no app.
4. Em **Authentication > URL Configuration**, adicione o redirect do app:
   - `vinculo://auth/callback`
   - URLs do Expo Go/desenvolvimento somente em projeto de teste, removendo antes de produção.
5. O app chama `signInWithOtp({ email, options: { shouldCreateUser, emailRedirectTo: 'vinculo://auth/callback' } })` e confirma com `verifyOtp({ email, token, type: 'email' })`. O retorno do link é tratado por `handleAuthCallbackUrl()`.

### Telefone (SMS OTP)

1. Em **Authentication > Providers**, habilite **Phone**.
2. Configure um provedor SMS suportado pelo Supabase (por exemplo Twilio, MessageBird ou Vonage) com as credenciais **somente no painel/servidor**, nunca no app ou no repositório.
3. Revise o modelo do SMS em pt-BR, limite de envio e custo por mensagem. Teste primeiro com números da equipe.
4. O app normaliza o número para E.164 (`+55DDD9XXXXXXXX` no Brasil; internacional exige `+` e código do país), chama `signInWithOtp({ phone, options: { shouldCreateUser, channel: 'sms' } })` e confirma com `verifyOtp({ phone, token, type: 'sms' })`.
5. Sem provedor SMS configurado, o login por telefone real falha com mensagem em pt-BR; o modo mock continua funcionando localmente.

### Sem duplicar conta e antiabuso

- **Criar conta** usa `shouldCreateUser: true`; e-mail/telefone são únicos no Supabase Auth, então repetir o cadastro não cria uma segunda conta — o código passa a servir para entrar.
- **Entrar** usa `shouldCreateUser: false`; identificador sem conta não cria conta nova sem querer.
- A tela aplica cooldown de reenvio de 60 segundos, código de 6 dígitos, estados de carregamento e erros em pt-BR. Configure também os rate limits de e-mail/SMS no painel do Supabase.
- Nunca peça código, senha ou documento ao usuário pelo chat/suporte. Código válido só é digitado no app.

O serviço `src/services/auth.ts` expõe `requestAuthCode`, `resendAuthCode`, `verifyAuthCode`, `handleAuthCallbackUrl`, logout, sessão e observação de mudanças. A validação pura fica em `src/domain/auth.ts` e o mock local em `src/services/mockAuth.ts`.

## 4. Pegar URL e anon key com segurança

1. Abra **Project Settings > API**.
2. Copie:
   - **Project URL**
   - **anon public** ou **publishable key**, conforme o nome mostrado no painel.
3. Na raiz do projeto, copie o exemplo:

```bash
cp .env.example .env
```

4. Edite somente o arquivo local `.env`:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=COLE_A_ANON_KEY_PUBLICA_AQUI
```

Substitua os placeholders pelos valores do seu projeto. Não envie esse arquivo para GitHub, WhatsApp, e-mail ou chat.

### O que pode e o que não pode ir no app

Pode ir no app, protegido por RLS:

- Project URL.
- Anon/publishable key.

Nunca pode ir no app:

- `service_role` ou secret key.
- Senha do banco.
- JWT secret.
- Chaves privadas de pagamento, loja, e-mail ou moderação.

A anon key não é uma senha de administrador: ela identifica o projeto e permite chamadas como usuário anônimo/autenticado. A segurança real vem de Auth + RLS + RPCs. Mesmo assim, trate o `.env` como arquivo local e não o versione.

Para builds, o fallback público em `expo.extra` já identifica o projeto. Se trocar de ambiente, prefira variáveis `EXPO_PUBLIC_*` no serviço de build/EAS, sem commitar o `.env`. Valores públicos embutidos no bundle podem ser lidos por quem baixar o app; por isso nunca use segredos neles.

## 5. Instalar dependências e verificar o ambiente

Na raiz do projeto:

```bash
npm install
npm run check:env
npm run typecheck
npm test
npx expo start -c
```

O `check:env` mostra apenas se cada variável está configurada; ele não imprime os valores.

Dependências adicionadas para React Native/Expo:

- `@supabase/supabase-js`
- `@react-native-async-storage/async-storage` para persistir a sessão.
- `react-native-url-polyfill` para compatibilidade de URL.
- `react-native-get-random-values` para geração segura de valores aleatórios usada por bibliotecas no React Native.

Se o Expo sugerir versões específicas para o SDK instalado, prefira instalar com:

```bash
npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill react-native-get-random-values
```

Depois confira o `package.json` antes de commitar.

## 6. Entender o fallback mock

Arquivo principal: `src/lib/supabase.ts`.

- Sem URL/anon key válidas: `supabase` é `null`, `getBackendMode()` retorna `mock` e os serviços usam dados fictícios em memória.
- Com URL/anon key válidas: `getBackendMode()` retorna `supabase` e os serviços chamam Auth/Postgres/RPC/Realtime.
- Placeholder do `.env.example` não ativa backend real.
- Alterou o `.env`? Reinicie o Expo com cache limpo: `npx expo start -c`.

Serviços preparados:

```text
src/services/auth.ts           e-mail/telefone com código, link, logout e sessão
src/services/profiles.ts       perfil próprio e preferências
src/services/discovery.ts      descoberta por RPC ou mock
src/services/swipes.ts         swipe validado e limite diário
src/services/matches.ts        lista de matches
src/services/messages.ts       mensagens e Realtime
src/services/subscriptions.ts  leitura de Premium; ativação só demonstrativa no mock
src/services/safety.ts         denúncia e bloqueio
```

## 7. Testar com dois usuários

Use dois e-mails que você controla e duas pessoas adultas reais de teste, ou duas contas suas claramente identificadas como teste. Não crie perfis falsos para enganar usuários reais.

1. Cadastre o usuário A pelo app usando e-mail ou telefone e confirme o código.
2. Cadastre o usuário B pelo outro método, se possível, para testar e-mail e SMS.
3. Para cada um, crie o perfil com o mesmo UUID do Auth. A camada de serviços faz isso com `upsertOwnProfile()` depois do login.
4. Como ainda não há verificação adulta real, marque somente as contas de teste como verificadas no SQL Editor:

```sql
update public.profiles
set is_adult_verified = true
where id in (
  'UUID_DO_USUARIO_A',
  'UUID_DO_USUARIO_B'
);
```

5. Entre como A e confirme que B aparece na descoberta.
6. Entre como B e confirme que A aparece.
7. Faça A curtir B. Ainda não deve existir match.
8. Faça B curtir A. Agora `record_swipe` deve retornar `matched = true` e um `match_id`.
9. Envie mensagem de A para B e de B para A.
10. Confirme que um terceiro usuário C não lê o match nem as mensagens de A/B.
11. Bloqueie B a partir de A e confirme que o match fecha e novas mensagens são recusadas.
12. Teste denúncia e confirme que B não consegue ler a denúncia feita por A.
13. Teste o limite gratuito em ambiente de teste. Não altere o limite em produção só para facilitar o teste.

Se a descoberta retornar `profile_not_ready`, confira se o perfil existe, está ativo e foi marcado como verificado para teste.

Se retornar `premium_required`, a busca por cidade/estado/país diferente foi tentada sem assinatura Premium ativa. O cliente não pode ativar Premium escrevendo na tabela.

## 8. Premium e pagamentos

A tabela `subscriptions` é somente leitura para o cliente.

Fluxo correto de produção:

1. Usuário compra na Play Store/App Store.
2. App envia o recibo/token para uma função de servidor.
3. Servidor valida com a loja oficial.
4. Servidor grava ou atualiza `subscriptions` usando credencial secreta fora do app.
5. Webhooks da loja atualizam renovação, cancelamento, reembolso e expiração.

Nunca ative Premium apenas porque o botão foi tocado no cliente. Os preços atuais — R$ 10/dia, R$ 29/mês e R$ 359/ano com selo de 10% de desconto — são conceito de protótipo e precisam de revisão comercial, fiscal e das regras das lojas.

## 9. Storage e galeria de fotos

A galeria aceita até 10 fotos ordenadas; `profiles.photo_urls[1]` é a principal e `photo_url` é sincronizado com ela. Reexecute `supabase/schema.sql` após atualizar o app.

Quando implementar:

1. Crie um bucket **privado**, por exemplo `profile-photos`.
2. Organize arquivos por pasta do usuário: `<auth.uid()>/<arquivo>`.
3. Crie políticas para cada usuário enviar/ler/apagar somente a própria pasta.
4. Sirva fotos por URLs assinadas de curta duração ou por função controlada.
5. Remova metadados EXIF e localização das imagens.
6. Adicione moderação humana/automatizada, denúncia, remoção rápida e apelação.
7. Não use bucket público para fotos de usuários.

## 10. Checklist de segurança antes de usuários reais

- [ ] E-mail com `{{ .Token }}`, redirect `vinculo://auth/callback` e provedor SMS testados.
- [ ] Rate limits de OTP/SMS e cooldown de reenvio revisados.
- [ ] RLS habilitado e testado com usuários A, B e C.
- [ ] Nenhuma `service_role` no app, repositório ou prints.
- [ ] Verificação adulta real definida com orientação jurídica.
- [ ] Política de privacidade, termos, exclusão de conta e suporte publicados.
- [ ] Moderação de perfil, foto, texto, denúncia e apelação operando.
- [ ] Bloqueio impede descoberta, match e chat.
- [ ] Localização precisa nunca aparece para outro usuário.
- [ ] Premium validado por recibo/webhook da loja.
- [ ] Backups, logs, alertas e plano de incidente configurados.
- [ ] Teste de abuso: spam, contas falsas, golpes, assédio e enumeração de perfis.
- [ ] Revisão LGPD/GDPR conforme países de operação.

## Problemas comuns

### O app continua em modo mock

Confira o `.env` local e o `expo.extra` do `app.json`; reinicie com `npx expo start -c` após alterar qualquer um deles.

### Erro de RLS ou permissão

Confirme se o usuário está logado, se `profiles.id` é o mesmo UUID de `auth.users.id` e se o schema completo foi executado. Não desabilite RLS para “fazer funcionar”.

### Descoberta vazia

Confira idade, filtros, bloqueios, swipes anteriores, `is_active` e `is_adult_verified`. Em teste, os dois perfis precisam estar verificados manualmente.

### Mensagem não chega em tempo real

Confira se a tabela `messages` está na publicação `supabase_realtime` em **Database > Replication** ou na área de Realtime do painel. A leitura inicial continua funcionando sem Realtime.
