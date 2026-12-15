# Como rodar o Vínculo no Android e no iOS

O MVP roda em **modo mock** sem Supabase real: perfis fictícios, match/chat simulados e Premium demonstrativo.

## Opção mais rápida: Expo Go no celular

Pré-requisitos:

- Node.js LTS instalado no computador.
- Aplicativo **Expo Go** instalado no Android ou iPhone.
- Computador e celular na mesma rede Wi-Fi, ou uso de tunnel.

No computador, dentro da pasta do projeto:

```bash
npm install
npm run check:env
npm start
```

O terminal mostra um QR Code.

- **Android:** abra o Expo Go e escaneie o QR Code pelo próprio app.
- **iPhone:** escaneie o QR Code com a câmera e abra no Expo Go.

Se o celular não conectar na rede local, use tunnel:

```bash
npm run start:tunnel
```

O tunnel é mais lento, mas ajuda quando Wi-Fi, roteador ou firewall bloqueiam a conexão local.

## Validações locais

```bash
npm run typecheck
npm test
npm run export:android-ios
npm run export:web
```

`export:android-ios` valida se o Metro gera os bundles Android e iOS. Isso **não** é o mesmo que gerar APK, AAB ou IPA instalável.

## Gerar APK/AAB/IPA com EAS Build

Instale e entre na conta Expo do dono do projeto:

```bash
npm install -g eas-cli
eas login
eas build:configure
```

Build interno Android em APK, para instalar/testar fora da Play Store:

```bash
eas build --platform android --profile preview
```

Build Android de produção em AAB, formato enviado à Play Console:

```bash
eas build --platform android --profile production
```

Build iOS para aparelho/TestFlight:

```bash
eas build --platform ios --profile production
```

Build iOS apenas para simulador em Mac:

```bash
eas build --platform ios --profile development
```

## Contas e limitações das lojas

- **Android/Play Store:** publicar exige conta Google Play Console do desenvolvedor, taxa da Google, política de privacidade, classificação etária, formulários de segurança de dados e revisão. APK de preview serve para teste interno, não é publicação.
- **iOS/App Store/TestFlight:** build para aparelho físico e TestFlight exige conta Apple Developer paga e certificados/perfis gerenciados pela Apple/EAS. Sem essa conta, o caminho prático é Expo Go no iPhone ou simulador em Mac.
- **Pagamentos Premium reais:** devem usar assinatura oficial da Play Store/App Store com validação no servidor. O Premium atual é demonstrativo.
- **Supabase real:** ainda não conectado. Quando conectar, use somente URL + anon/publishable key no `.env`; nunca `service_role`, senha do banco ou segredos no app.

## Problemas comuns

- QR Code não abre: confirme mesma rede, desative VPN/firewall temporariamente ou use `npm run start:tunnel`.
- Cache antigo: rode `npx expo start -c`.
- Porta ocupada: rode `npx expo start --port 8082`.
- Localização: o app só deve pedir permissão quando o recurso for acionado; negar a permissão deve manter o uso manual/mock.
