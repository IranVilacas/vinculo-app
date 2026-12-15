# Modelo de dados do Vínculo

## Entidades

### users / profiles
Conta autenticada e perfil público controlado.

- `id`: UUID ligado ao Supabase Auth.
- `display_name`, `birth_date` ou faixa etária verificada, `bio`, `occupation`.
- `intention`: relacionamento sério, conhecer com calma ou amizade primeiro.
- `interests`, `values`: listas normalizadas ou arrays com validação.
- `city`, `state`, `country`: localização pública aproximada.
- `latitude_approx`, `longitude_approx`: somente servidor, com arredondamento e acesso restrito.
- `is_adult_verified`, `is_active`, `created_at`, `updated_at`.

### preferences
- `user_id`, `min_age`, `max_age`, `max_distance_km`, `intention`, `interest`.
- Preferências não devem revelar dados sensíveis de terceiros.

### swipes
- `id`, `from_user_id`, `to_user_id`, `action` (`like`, `pass`, `super`), `created_at`.
- Restrição única por par para evitar duplicidade.
- Limite diário calculado no servidor para impedir burla no cliente.

### matches
- `id`, `user_a_id`, `user_b_id`, `created_at`, `status`.
- Par ordenado e único; só nasce de curtidas mútuas válidas.
- Bloqueio encerra acesso ao chat.

### messages
- `id`, `match_id`, `sender_id`, `body`, `created_at`, `read_at`.
- Somente participantes ativos do match podem ler/enviar.
- Moderação e retenção devem seguir política pública e lei aplicável.

### subscriptions
- `user_id`, `plan`, `status`, `store`, `store_transaction_id`, `current_period_end`.
- Estado confirmado por recibo/webhook da loja, nunca apenas pelo cliente.
- Planos conceituais: diária R$ 10, mensal R$ 29 e anual R$ 359 com selo de 10% de desconto.

### reports / blocks
- `reporter_id`, `reported_user_id`, `reason`, `details`, `status`, `created_at`.
- Bloqueio é imediato para o usuário; denúncia vai para fila de moderação.
- Dados de denúncia têm acesso restrito e trilha de auditoria.

### locations
- Localização atual aproximada fica em `profiles.latitude_approx/longitude_approx` e nunca é retornada a outros usuários.
- Localização de descoberta Premium fica em `preferences.discovery_city/state/country` e é validada pela RPC de descoberta.
- Guardar somente o necessário, com consentimento, expiração e opção de apagar.
- Busca mundial usa cidade/estado/país escolhidos, sem fingir presença física.

## Regras importantes

1. Ninguém vê mensagens de match alheio.
2. Bloqueio impede descoberta, match e chat entre as contas.
3. Denúncia não expõe identidade do denunciante ao denunciado.
4. Limite de curtidas e Premium são validados no servidor.
5. Localização precisa nunca aparece para outros usuários.
6. Exclusão de conta remove ou anonimiza dados conforme obrigação legal.
