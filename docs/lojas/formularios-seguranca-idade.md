# Formulários de segurança de dados, privacidade e idade

> Respostas de planejamento. Conferir o comportamento final do binário, SDKs e backend antes de enviar. Declarar de menos é risco de rejeição/remoção; declarar recurso futuro como atual também é incorreto.

## Estado atual do MVP (mock, sem backend conectado)

### Google Play — Data Safety

| Pergunta | Resposta planejada para o estado atual | Observação |
|---|---|---|
| Coleta/compartilha dados? | Revisar no console; localização aproximada é acessada com permissão e convertida em cidade/região no aparelho/serviço do sistema | Se houver transmissão para geocodificador do sistema ou qualquer servidor, declarar coleta conforme definição vigente da Play |
| Localização aproximada | Acessada opcionalmente para funcionalidade do app | Não declarar precisa: Android só pede coarse e código usa menor precisão |
| Localização precisa | Não | Permissão fina bloqueada |
| Nome/e-mail/telefone/IDs | Não coletados por backend neste MVP | Perfil é local/mock; mudar quando Auth existir |
| Fotos/vídeos/mensagens | Não enviados a servidor neste MVP | Perfis/chat fictícios; mudar com backend/storage |
| Atividade no app/analytics | Não identificado no código atual | Confirmar SDKs do binário final |
| Compras | Não há compra real | Premium demonstrativo |
| Criptografia em trânsito | Não aplicável a backend próprio atual; declarar conforme console | Com Supabase, usar HTTPS/TLS |
| Exclusão de dados | Estado local pode ser limpo no app; conta real ainda não existe | Produção exige exclusão de conta/dados e canal web quando aplicável |
| Compartilhamento para publicidade | Não | Sem ads/tracking identificados |

**Atenção:** mesmo com Data Safety correto, publicar publicamente um dating app com perfis fictícios e Premium simulado pode ser considerado experiência incompleta/enganosa. Usar teste fechado até o serviço real existir.

### Apple — App Privacy

| Tipo | Estado atual planejado |
|---|---|
| Tracking | Não |
| Localização aproximada | Declarada no privacy manifest para funcionalidade, não vinculada, sem tracking |
| Identificadores/contato/conteúdo do usuário | Não coletados por backend neste MVP |
| Compras | Não há compra real |
| Diagnósticos/analytics | Não identificados; confirmar SDKs finais |

### Idade

- Público: **18+**.
- Google Play: responder classificação de conteúdo como app de relacionamento/dating, interação entre usuários e conteúdo gerado por usuários quando houver backend; não direcionar a crianças.
- App Store: declarar relacionamento/dating e classificação **18+**; no Brasil, observar A18 quando o questionário apresentar essa regra.
- Compartilhamento de localização: o MVP mostra região/distância aproximada de perfis fictícios e não compartilha localização exata com outra pessoa. Na produção, responder conforme o desenho final: se cidade/distância de usuários reais forem exibidas, declarar o descritor/campo correspondente.

## Produção futura com backend real — revisar tudo

Prováveis declarações adicionais, conforme implementação:

- conta: nome, e-mail/telefone, ID de usuário;
- perfil e conteúdo: fotos, bio, interesses, mensagens e denúncias;
- localização aproximada e cidade/região;
- interações: curtidas, matches, bloqueios e preferências;
- compras/assinatura e histórico de transação das lojas;
- diagnósticos, logs de segurança e identificadores de aparelho, se coletados;
- compartilhamento com processadores (backend, storage, moderação, suporte), sem venda de dados;
- criptografia em trânsito, exclusão de conta/dados, retenção e controles do usuário.

## Perguntas que precisam de decisão antes do envio

1. Idade será verificada por documento/selfie/provedor ou apenas autodeclaração?
2. Fotos reais serão obrigatórias? Quem modera e em quanto tempo?
3. Mensagens serão criptografadas de ponta a ponta ou acessíveis para moderação sob regras claras?
4. Localização exibirá cidade, distância arredondada ou apenas faixa de distância?
5. Haverá analytics, crash reporting, push notifications ou login social?
6. Premium será assinatura, compra avulsa ou ambos? Quais preços/períodos finais?
7. Quais países e idiomas serão lançados primeiro?
