# ZYVO SOCIAL — STAGING READINESS REPORT

**Data:** 28 de Dezembro de 2026  
**Estado Geral:** **Pronto para implantação em ambiente de Staging controlado** (todos os gates automatizados aprovados; pendentes apenas injeção de credenciais de staging e compilação dos binários nativos fora do sandbox).

---

## 1. Verificação da Infraestrutura Backend (Staging)

| Componente | Estado Verificado | Detalhes Técnicos |
|---|---|---|
| **API Social REST** | **Verificado** | **95 rotas** registadas sob `/api/v1/social/*` (Auth/OTP, Onboarding, Marketplace, Contas Multi-Destino, AI Studio, Media Library, Video Intelligence, Autopilot, Calendário, Carteira). |
| **Callbacks OAuth Dedicados** | **Verificado** | Rota `GET /api/v1/social/oauth/{platform}/callback` ativa e testada para redirecionar `302` para `zyvosocial://accounts` sem redirecionar ao painel web do Comercial. |
| **Checkout Tokenizado de Créditos (Web → App)** | **Verificado** | **6 rotas web** sob `/social/wallet/topup/{token}/*` (`show`, `payment-intent`, `confirm`, `manual-purchase`, `return`, `cancel`) com regresso `302` para `zyvosocial://wallet?topup=success`. |
| **Base de Dados & Isolamento Multi-Tenant** | **Verificado** | Isolamento por `company_id` validado em testes automatizados; nunca confia em `company_id` enviado pelo cliente. Em staging usar base de dados dedicada (ex.: `zyvo_staging`) sem dados de produção. |
| **Filas (Queues)** | **Pronto** | `QUEUE_CONNECTION=database` com 2 filas separadas: `default` (`retry_after=240`, worker `--timeout=200`) e `long` (`retry_after=960`, worker `--timeout=900` para vídeo/sincronização). |
| **Scheduler (Cron)** | **Verificado** | [`app/Console/Kernel.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/app/Console/Kernel.php) agenda `social:dispatch-scheduled-publications`; requer `php artisan schedule:run` a cada minuto via cron/systemd no servidor de staging. |
| **Processamento de Vídeo (FFmpeg)** | **Verificado** | `ffmpeg 6.1.1` e `ffprobe` instalados e validados em execução real pelo `GlobalVideoIntelligenceEngineTest` e `ZyvoSocialProductCreativeTest`. |
| **Email OTP** | **Pronto** | Infraestrutura `config/mail.php` pronta; em staging configurar SMTP sandbox (Mailtrap / SES sandbox / Postmark) com `MAIL_FROM_ADDRESS` válido. |
| **Armazenamento Privado** | **Verificado** | Média de clientes e vídeos renderizados armazenados em disco privado com acesso autenticado e header `no-store`. |

---

## 2. Preparação de Builds Nativos (Android & iOS)

### 2.1 Android — Diagnóstico Real Executado Neste Ambiente
- **SDK detetado:** `Java 21`, `ANDROID_HOME=/opt/android-sdk`, `platforms` (`android-34`, `android-35`, `android-36`), `build-tools` (`33.0.2`, `34.0.0`, `35.0.0`), `adb`.
- **Expo Prebuild (`npx expo prebuild --platform android --no-install`):** **SUCESSO** em 11 segundos. O `AndroidManifest.xml` gerado foi inspecionado e confirmado com:
  - Pacote `com.zyvo.social`
  - Permissões `CAMERA`, `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `RECORD_AUDIO`, `INTERNET`
  - `android:windowSoftInputMode="adjustResize"` e `android:launchMode="singleTask"`
  - Proteção de backup do SecureStore (`@xml/secure_store_backup_rules`)
  - `<intent-filter>` com `<data android:scheme="zyvosocial"/>` (`DEFAULT` + `BROWSABLE`)
  - Nota de aviso observada no prebuild: instalar opcionalmente `expo-system-ui` para controlar a cor de fundo do root window em modo escuro/claro automático.
- **Compilação de Debug APK (`./gradlew assembleDebug --no-daemon`):** **BLOQUEADA NESTE SANDBOX** — **nenhum APK foi gerado**.
  - **Causa raiz verificada:** O Gradle 9.4.1 falhou em 37s ao tentar resolver `org.gradle.toolchains.foojay-resolver-convention:1.0.0` nos repositórios Maven/Gradle Plugin Portal (acesso de rede restrito no sandbox), além da ausência de Android NDK (`/opt/android-sdk/ndk` não instalado).
  - A pasta temporária `android/` foi removida após a verificação para manter o repositório limpo em modo managed Expo.
- **Como gerar o APK de debug numa máquina com acesso à internet ou via EAS Build:**
  ```bash
  # Opção A — Local (requer Android SDK + NDK + acesso Maven/Google):
  cd apps/zyvo-social
  EXPO_PUBLIC_API_BASE_URL=https://staging.zyvoerp.com npx expo prebuild --platform android --clean
  cd android && ./gradlew assembleDebug
  # Saída: android/app/build/outputs/apk/debug/app-debug.apk

  # Opção B — EAS Build (recomendado para equipa):
  npx eas-cli build --platform android --profile preview
  ```

### 2.2 iOS — Requisitos para Compilação em Ambiente Apple
- **Estado neste VM:** Ambiente Linux x86_64 sem `xcodebuild` — **nenhum binário `.ipa`/`.app` foi compilado**.
- **Requisitos obrigatórios num Mac (ou EAS Build):**
  - macOS com **Xcode 16+**, **CocoaPods** (`pod --version`), **Node 22 + pnpm**, e conta **Apple Developer** (para assinatura em dispositivo físico / TestFlight).
  - **Comandos de compilação local em macOS:**
    ```bash
    cd apps/zyvo-social
    EXPO_PUBLIC_API_BASE_URL=https://staging.zyvoerp.com npx expo prebuild --platform ios --clean
    cd ios && pod install
    cd .. && npx expo run:ios --device
    ```
  - **Ou via EAS Build (sem necessidade de Mac local):**
    ```bash
    npx eas-cli build --platform ios --profile preview
    ```

---

## 3. Regressão Pós-Correção de Configuração

| Suite | Comando | Resultado |
|---|---|---|
| **Mobile TypeScript** | `pnpm -r typecheck` | **PASS** (0 erros) |
| **Mobile & Contratos** | `pnpm -r test` | **PASS** (**15/15**) |
| **Backend Social + Video Intelligence** | `php artisan test tests/Feature/Social tests/Feature/VideoIntelligence` | **PASS** (**37/37 · 870 asserções**) |
| **Native Metro + Hermes Export (iOS + Android)** | `npx expo export --platform ios --platform android` | **PASS** (`iOS: 5.1MB .hbc`, `Android: 5.1MB .hbc`) |

---

## 4. Pré-Requisitos Antes de Iniciar QA em Staging

1. **Base de dados isolada:** Criar BD de staging e semear 2 empresas de teste isoladas (*Empresa QA A — Loja Física + Online* e *Empresa QA B — 100% Online*) com saldo inicial de créditos IA de teste.
2. **Contas sociais de teste:** Utilizar apenas Google Business Profile de teste, Facebook Page + Instagram Professional de teste (ligados e não ligados) e TikTok Sandbox. **Nunca** ligar contas de clientes reais ou de produção.
3. **Credenciais de staging:** Preencher `.env` do servidor de staging conforme [`ZYVO_SOCIAL_CONFIGURATION_MATRIX.md`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/ZYVO_SOCIAL_CONFIGURATION_MATRIX.md), garantindo Stripe em modo `sk_test_` / `pk_test_`.
4. **Workers & Cron:** Garantir ativos `queue:work database --queue=default --timeout=200`, `queue:work database_long --queue=long --timeout=900` e cron `* * * * * php artisan schedule:run`.
