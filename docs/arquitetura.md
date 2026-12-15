# Arquitetura do Vínculo

## Decisão principal

O MVP usa **React Native + Expo + TypeScript**. Sem variáveis públicas do Supabase, ele roda com estado local e dados fictícios. Com `.env` configurado, a camada `src/services/` usa Supabase Auth, Postgres, RPCs e Realtime; a migração completa das telas para chamadas assíncronas é a próxima etapa antes de usuários reais.

O produto é inspirado em padrões gerais de descoberta por cartões, mas usa nome, identidade, textos e componentes próprios. Não copia marca, ícones, assets ou interface proprietária de outro aplicativo.

## Estrutura

```text
vinculo-app/
├── App.tsx
├── app.json
├── package.json
├── src/
│   ├── components/
│   │   ├── MatchModal.tsx
│   │   ├── PremiumModal.tsx
│   │   └── ProfileCard.tsx
│   ├── data/
│   │   └── mock.ts
│   ├── lib/
│   │   ├── database.types.ts
│   │   ├── supabase.ts
│   │   └── supabaseConfig.ts
│   ├── services/
│   ├── domain/
│   │   ├── logic.ts
│   │   └── types.ts
│   └── theme.ts
├── supabase/
│   └── schema.sql
├── docs/
│   ├── arquitetura.md
│   ├── modelo-de-dados.md
│   └── supabase-setup.md
└── tests/
    ├── logic.test.ts
    └── supabase-config.test.ts
```

## Fluxos do MVP

1. **Autenticação simulada:** nome, idade e confirmação 18+ apenas no aparelho.
2. **Descoberta:** deck ordenado por distância, gesto de arrastar e botões passar, super curtir e curtir.
3. **Limite gratuito:** 30 curtidas/super curtidas por dia; Premium simulado libera uso ilimitado.
4. **Match:** quando o perfil fictício já curtiu o usuário e recebe curtida, abre modal e cria conversa.
5. **Chat:** mensagens locais e resposta automática fictícia para demonstrar tempo real.
6. **Perfil:** edição local de nome, idade, bio e interesses.
7. **Localização:** permissão do Expo Location somente após toque do usuário; interface mostra região aproximada. Mudança mundial é recurso Premium simulado.
8. **Segurança:** denúncia/bloqueio locais, orientações de encontro seguro e privacidade.

## Evolução para produção

- Conectar as telas aos serviços Supabase já preparados, com sessão persistida, loading e tratamento de erro.
- Adicionar verificação de idade adequada ao país; o campo `is_adult_verified` não é alterável pelo cliente.
- Usar Supabase Realtime apenas nos canais do match autenticado.
- Armazenar fotos em bucket privado com URLs assinadas, moderação e remoção rápida.
- Calcular distância no servidor com localização aproximada; nunca expor coordenadas precisas.
- Implementar assinatura pela loja oficial e validar recibos no servidor.
- Criar painel de moderação, auditoria, denúncia, bloqueio e apelação.
- Publicar política de privacidade, termos, exclusão de conta/dados e canais de suporte.
- Testar acessibilidade, desempenho, abuso, spam, golpes e contas falsas antes da loja.

## Segurança e privacidade

- Produto exclusivamente para adultos.
- Consentimento explícito para localização.
- Minimização de dados e retenção curta.
- RLS em todas as tabelas expostas pelo Supabase.
- Nenhuma chave secreta no aplicativo; apenas URL e anon key pública quando houver backend.
- Pagamentos reais somente pelos mecanismos oficiais da Play Store/App Store.
