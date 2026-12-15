# Contas necessárias e bloqueios reais

## Contas e acessos

| Serviço | Necessário para | Estado/decisão |
|---|---|---|
| Expo/EAS | Builds Android/iOS e submit | Projeto `vinculo-app` já configurado; confirmar plano/limites antes de builds de produção |
| Google Play Console | Publicar Android, Data Safety, testes e Play Billing | `[CRIAR/VERIFICAR CONTA DO RESPONSÁVEL]` |
| Apple Developer Program | TestFlight/App Store, certificados e StoreKit | `[CRIAR/VERIFICAR MEMBERSHIP]` |
| App Store Connect | Ficha, privacidade, idade, revisão e compras iOS | Depende do Apple Developer |
| Supabase ou backend equivalente | Auth, banco, storage, realtime, moderação | Ainda não conectado |
| Hospedagem HTTPS | Política, termos, suporte e exclusão de conta | `[DEFINIR DOMÍNIO/HOSPEDAGEM]` |
| E-mail de suporte | Lojas, privacidade e usuários | `[E-MAIL DE SUPORTE]` |
| Pagamentos das lojas | Premium real | Play Billing + StoreKit; contratos fiscais/bancários nas lojas |
| Moderação/suporte | Denúncias, abuso, segurança | `[DEFINIR RESPONSÁVEL E PROCESSO]` |

Custos de Play Console, Apple Developer, Expo/EAS, backend, domínio, verificação de idade e moderação devem ser confirmados nas páginas oficiais no momento da contratação. Nenhum pagamento foi feito nesta preparação.

## Bloqueios para publicação pública

1. **Backend não conectado:** sem contas reais, perfis reais, chat real, denúncia persistente ou exclusão de conta real.
2. **Perfis fictícios/mock:** adequado para teste interno/fechado, não para prometer dating real ao público.
3. **Idade 18+:** falta método final de verificação e processo para remover menores.
4. **Moderação:** falta operação humana, SLAs, anti-golpe, revisão de fotos/textos e escalonamento de segurança.
5. **Pagamentos:** Premium é demonstrativo; venda digital exige Play Billing/StoreKit, restauração, cancelamento e suporte.
6. **Legal/privacidade:** placeholders de responsável, suporte, URLs, retenção e jurisdição precisam ser preenchidos e revisados.
7. **Contas de loja:** Play Console e Apple Developer precisam estar ativos/verificados em nome do responsável correto.
8. **Marca/nome:** confirmar disponibilidade de “Vínculo”, domínio e package/bundle antes do primeiro envio.
9. **Testes reais:** validar iOS em aparelho/TestFlight e Android em aparelhos variados; até aqui o foco foi APK interno.
10. **Materiais:** faltam screenshots finais, feature graphic e ícone Play 512×512 exportado.

## Ordem recomendada

1. Decidir responsável legal, nome/marca, países e modelo Premium.
2. Criar/verificar Play Console e Apple Developer.
3. Conectar backend e migrar telas de mock para serviços reais.
4. Implementar idade 18+, moderação, denúncia/bloqueio persistentes e exclusão de conta.
5. Publicar política/termos/suporte em HTTPS e preencher formulários.
6. Integrar compras das lojas e restaurar compras.
7. Gerar AAB/IPA de produção, testar em trilhas internas/TestFlight.
8. Capturar screenshots do build final e enviar para revisão.
