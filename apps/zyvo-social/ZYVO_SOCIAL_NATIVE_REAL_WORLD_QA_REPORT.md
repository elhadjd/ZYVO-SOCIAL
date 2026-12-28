# ZYVO SOCIAL — NATIVE EXPERIENCE & REAL-WORLD PRODUCT QA REPORT

**Data:** 28 de Dezembro de 2026  
**Ambiente de Execução:** Linux x86_64 (`Ubuntu 24.04`, Java 21, `ANDROID_HOME=/opt/android-sdk` sem emulador AVD nem dispositivos USB ligados, sem macOS/Xcode).  
**Política de Integridade:** Nenhum teste foi declarado como *"Passed on physical device"* ou *"Passed in simulator/emulator"* sem execução real em hardware ou simulador/emulador. Não foi efetuado `git push`, deploy, alteração de credenciais, modificação de dados de produção nem publicação real em redes sociais.

---

## 1. Resumo Executivo e Classificação do Gate de Qualidade

| Dimensão | Resultado Verificado | Classificação Honesta |
|---|---|---|
| **Compilação nativa iOS (Metro + Hermes `.hbc`)** | `2988 modules`, `5.1 MB`, 0 erros (`48.0s`) | **Passed through automated test** |
| **Compilação nativa Android (Metro + Hermes `.hbc`)** | `2983 modules`, `5.1 MB`, 0 erros (`81.5s`) | **Passed through automated test** |
| **TypeScript Monorepo (`pnpm -r typecheck`)** | 0 erros em todos os pacotes | **Passed through automated test** |
| **Testes Mobile & Contratos (`pnpm -r test`)** | **15/15** testes a passar | **Passed through automated test** |
| **Testes Backend ZYVO Social + Video Intelligence** | **37/37** testes a passar (**870 asserções**) | **Passed through automated test** |
| **Execução visual em iPhone SE / Standard / Pro Max & Android real** | Sem hardware físico, sem Xcode/iOS Simulator e sem Android AVD neste VM Linux | **Blocked by external configuration** |
| **OAuth real (Google, Meta, TikTok), OpenAI/DeepSeek ao vivo e Stripe live** | Variáveis de API/OAuth vazias ou em modo placeholder/teste no `.env` do VM | **Blocked by external configuration** |

---

## 2. Defeitos Nativos Detetados e Corrigidos Nesta Auditoria

Durante a inspeção do código nativo de iOS/Android antes da compilação Hermes, foram detetados e corrigidos **2 defeitos reais de experiência nativa**:

1. **Sobreposição da Barra de Navegação Inferior (Safe Area + Font Scaling)** — [`app/(tabs)/_layout.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/(tabs)/_layout.tsx)
   - **Problema:** A dock flutuante usava `bottom: 14` fixo, o que em iPhones com Home Indicator (`insets.bottom = 34pt`) e Android com barra de gestos/3 botões podia sobrepor controlos do sistema; além disso, sob escala de fonte aumentada no Android, os 5 rótulos da barra inferior podiam quebrar linha e cortar.
   - **Correção:** Aplicado `useSafeAreaInsets()` com `bottom: Math.max(14, insets.bottom)` e `tabBarAllowFontScaling: false` na barra de navegação inferior.
2. **Conclusão de Sessão de Browser Externo (OAuth & Stripe)** — [`app/(tabs)/accounts.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app/(tabs)/accounts.tsx) e [`src/utils/walletTopup.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/utils/walletTopup.ts)
   - **Problema:** Faltava a chamada `WebBrowser.maybeCompleteAuthSession()` no escopo de módulo para garantir o fecho limpo da sessão `ASWebAuthenticationSession` / Chrome Custom Tabs no retorno via deep link.
   - **Correção:** Adicionado `WebBrowser.maybeCompleteAuthSession()` em ambos os módulos.

---

## 3. Matriz Completa de Validação por Área

### 3.1 Validação Visual Nativa (iOS & Android)

| Cenário / Verificação | Evidência Real | Classificação |
|---|---|---|
| **iPhone SE / ecrã pequeno (375×667)** | `ScrollView` flexível, `SafeAreaView`, `flexWrap: 'wrap'` em chips, `KeyboardAvoidingView` verificado em código; sem simulador/iPhone físico no VM | **Blocked by external configuration** |
| **Standard iPhone (390×844)** | 9 ecrãs capturados em `390×844` via Expo Web (ver `screenshots/final-premium-review/gallery.html`), mas não em iOS Simulator/iPhone físico | **Mocked only** *(Web viewport 390×844; iOS nativo requer macOS/iPhone)* |
| **iPhone Pro Max (430×932)** | Safe-area inferior corrigida com `Math.max(14, insets.bottom)`; sem simulador/iPhone físico no VM | **Blocked by external configuration** |
| **Android standard device** | Bundle nativo Android `.hbc` compilado sem erros; `app.config.ts` com `package: com.zyvo.social` e permissões `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `CAMERA`; sem emulador AVD nem dispositivo USB (`adb devices` vazio) | **Blocked by external configuration** |
| **Android com font scaling aumentado** | `maxFontSizeMultiplier` (1.2–1.35) configurado em `src/components/ui.tsx` e `tabBarAllowFontScaling: false` adicionado em `(tabs)/_layout.tsx`; requer validação visual em Android real | **Blocked by external configuration** |
| **Switches, Keyboard, Touch Targets & Expo Config** | `thumbColor="#FFFFFF"` + `ios_backgroundColor` em `brand-settings.tsx`, `KeyboardAvoidingView` em `ui.tsx`, alvos táteis >= `44pt`, config Expo validada em teste unitário | **Passed through automated test** *(config/contratos; toque físico pendente em hardware)* |

---

### 3.2 Autenticação e Onboarding

| Cenário / Verificação | Evidência Real | Classificação |
|---|---|---|
| **Entrega de OTP por email (backend + anti-enumeração)** | `ZyvoSocialOnboardingAndOtpTest`: resposta idêntica para emails existentes/novos, expiração, limite de tentativas e cooldown | **Passed through automated test** |
| **Entrega real de email OTP (SMTP/Mail em caixa de entrada real)** | `MAIL_MAILER` configurado no ambiente local, sem envio/verificação em caixa de email externa real | **Blocked by external configuration** |
| **Autofill e colagem de OTP (6 dígitos)** | [`OnboardingUI.tsx`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/src/components/OnboardingUI.tsx) implementa `textContentType="oneTimeCode"`, `autoComplete="sms-otp"`, `keyboardType="number-pad"` e distribuição de colagem de 6 dígitos; validação real de teclado do SO requer iOS/Android físico | **Blocked by external configuration** *(código pronto; autofill do SO requer hardware)* |
| **Descoberta automática de empresa existente** | `ZyvoSocialOnboardingAndOtpTest::owner_admin_and_authorized_manager_auto_discover_existing_company` + bloqueio de membro não autorizado | **Passed through automated test** |
| **Seleção multi-empresa** | `ZyvoSocialOnboardingAndOtpTest::multi_company_user_selects_company_securely` + isolamento de token | **Passed through automated test** |
| **Criação de nova empresa + Marketplace draft idempotente** | `ZyvoSocialOnboardingAndOtpTest` + `ZyvoSocialMarketplaceOnboardingTest` (retoma rascunho, cria de forma idempotente, ativa apenas após confirmação do proprietário) | **Passed through automated test** |
| **Persistência de sessão (`expo-secure-store`) e expiração 401** | `apiClient.test.ts` (Bearer token + callback 401) e `ZyvoSocialApiFeatureTest::mobile_auth_login_me_and_logout_flow`; keychain/keystore nativo requer dispositivo físico | **Passed through automated test** *(API/cliente; Keychain/Keystore físico pendente)* |
| **Logout e reautenticação** | `ZyvoSocialApiFeatureTest::mobile_auth_login_me_and_logout_flow` | **Passed through automated test** |

---

### 3.3 Deep Links (`zyvosocial://`)

| Cenário / Verificação | Evidência Real | Classificação |
|---|---|---|
| **Registo do esquema `zyvosocial://` no manifesto Expo** | `app.config.ts` (`scheme: 'zyvosocial'`) validado por `npx expo config --json` e `navigationAndI18n.test.ts` | **Passed through automated test** |
| **`zyvosocial://accounts` (retorno de OAuth social)** | Backend (`ZyvoSocialApiFeatureTest::dedicated_zyvo_social_oauth_callbacks_and_app_deep_link_redirect`) emite `302` para `zyvosocial://accounts?platform=...&oauth=success`; cliente trata `useLocalSearchParams` + `WebBrowser.openAuthSessionAsync` + `maybeCompleteAuthSession` | **Passed through automated test** *(contrato backend + handler mobile; retorno real Safari/Chrome Custom Tabs requer hardware)* |
| **`zyvosocial://wallet?topup=success` (retorno de recarga Stripe)** | Backend (`ZyvoSocialWalletAndAiFirstTest::tokenized_browser_topup_session_and_mobile_deep_link_redirect`) emite `302` para `zyvosocial://wallet?topup=success`; `wallet.tsx` atualiza saldo e mostra feedback | **Passed through automated test** *(contrato backend + handler mobile; checkout Stripe real no browser do telemóvel requer credenciais live e hardware)* |

---

### 3.4 Ligações Sociais (OAuth & Descoberta de Contas)

| Plataforma | Validação Automatizada / Mock | Validação Real com API Externa | Classificação Final |
|---|---|---|---|
| **Google Business Profile** | Segurança OAuth, estado, sem exposição de tokens, múltiplas localizações e verificação de morada Google Places/Geocoding (`ZyvoSocialApiFeatureTest`, `ZyvoSocialGoogleAddressTest`, `ZyvoSocialMultiAccountPublishingTest`) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `ZYVO_SOCIAL_GOOGLE_REDIRECT_URI` vazios no `.env` do VM | **Passed through automated test** (fluxo interno) / **Blocked by external configuration** (OAuth real) |
| **Facebook Pages** | Múltiplas páginas, descoberta de relações e validação de permissões (`ZyvoSocialMultiAccountPublishingTest`) | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `META_APP_ID` e `ZYVO_SOCIAL_META_REDIRECT_URI` vazios no `.env` do VM | **Passed through automated test** (fluxo interno) / **Blocked by external configuration** (OAuth real) |
| **Instagram Professional** | Deteção de contas ligadas a páginas Facebook, assistente guiado de ligação FB+IG e validação de permissões (`ZyvoSocialMultiAccountPublishingTest`) | Credenciais Meta/Instagram não configuradas neste VM | **Passed through automated test** (fluxo interno) / **Blocked by external configuration** (OAuth real) |
| **TikTok** | Requisitos de media (`social-contracts`), estado OAuth e callback dedicado (`ZyvoSocialApiFeatureTest`) | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` e `ZYVO_SOCIAL_TIKTOK_REDIRECT_URI` vazios no `.env` do VM | **Passed through automated test** (fluxo interno) / **Blocked by external configuration** (OAuth real) |

---

### 3.5 Inteligência Artificial, Vídeo e Publicação

| Cenário / Verificação | Evidência Real | Classificação |
|---|---|---|
| **Seleção de imagem e geração automática de conteúdo IA** | `ZyvoSocialSmartMediaAndAutopilotTest` + `ZyvoSocialApiFeatureTest` (retorna `503` honesto quando faltam chaves IA; guarda quando configurado) | **Passed through automated test** *(chamada OpenAI/DeepSeek real: **Blocked by external configuration** — `OPENAI_API_KEY` e `DEEPSEEK_API_KEY` vazios)* |
| **Geração criativa baseada em produto (carrossel + vídeo curto + música)** | `ZyvoSocialProductCreativeTest::product_media_returns_product_images_and_creates_carousel_and_short_video` (com renderização real em FFmpeg) | **Passed through automated test** |
| **Análise e renderização de vídeo (Global Video Engine)** | `GlobalVideoIntelligenceEngineTest`: pipeline real com **FFmpeg** + bloqueio por créditos + libertação em falha parcial + segurança de EDL (2 testes, `10.5s`) | **Passed through automated test** *(FFmpeg real validado; inferência OpenAI Vision/Whisper ao vivo: **Blocked by external configuration**)* |
| **Preenchimento automático de campos IA (`AiFillButton` + privacidade 100% online)** | `ZyvoSocialApiFeatureTest::online_only_privacy_no_config_leak_and_ai_fill_field_endpoint` | **Passed through automated test** |
| **Previews multi-plataforma e validação de limites** | `packages/social-contracts` (3/3 testes) + `ZyvoSocialMultiAccountPublishingTest` | **Passed through automated test** |
| **Agendamento, comando de despacho e idempotência** | `ZyvoSocialApiFeatureTest::scheduled_publication_command_dispatches_due_posts` + `uxFormatters.test.ts` (`buildSmartSchedulePresets`) | **Passed through automated test** |
| **Estado de publicação, erros e publicação real** | Idempotência, gate de permissões e parcial retry testados com mocks de plataforma; publicação real **não executada** (sem autorização e sem credenciais live) | **Passed through automated test** (motor) / **Blocked by external configuration** (publicação real) |
| **Reserva, captura, libertação e recarga de créditos via ZYVO Comercial** | `ZyvoSocialWalletAndAiFirstTest` (5/5 testes: saldo suficiente, `402` sem débito, release em falha de IA, sessão tokenizada de recarga) + `apiClient.test.ts` (`402` com `topupUrl`) | **Passed through automated test** *(Stripe checkout live: **Blocked by external configuration** — `STRIPE_SECRET_KEY` em modo placeholder/teste)* |

---

## 4. Comandos Executados no Gate de Qualidade Final

| Ferramenta / Suite | Comando | Resultado |
|---|---|---|
| **Mobile Typecheck** | `pnpm -r typecheck` | **PASS** (0 erros) |
| **Mobile Unit & Contract Tests** | `pnpm -r test` | **PASS** (**15/15**: 3 em `@zyvo/social-contracts`, 12 em `@zyvo/social`) |
| **Native Metro + Hermes Export (iOS + Android)** | `npx expo export --platform ios --platform android` | **PASS** (`ios: 2988 modules / 5.1MB .hbc`, `android: 2983 modules / 5.1MB .hbc`) |
| **Backend ZYVO Social & VideoIntelligence** | `php artisan test tests/Feature/Social tests/Feature/VideoIntelligence` | **PASS** (**37/37 testes · 870 asserções · 28.16s**) |

*(Nota: ao correr `php artisan test --filter="Social|Video|Wallet"` em todo o monólito ERP, 5 testes pré-existentes fora do escopo do ZYVO Social falharam em módulos legados do Comercial — `CjProductNormalizerTest`, `CompanyWalletProofDeepSeekExtractorTest`, `MetaSocialInboxWhatsappParityTest` e `AiMarketingVideoStudioTest` — enquanto **100% dos 37 testes do ZYVO Social e Global Video Intelligence passaram**.)*

---

## 5. Checklist de Execução Obrigatória em Hardware Físico (Próximo Passo)

Para promover os itens classificados como **Blocked by external configuration** para **Passed on physical device**, executar num iPhone (SE / Standard / Pro Max) e num Android físico ligados ao ambiente de staging com credenciais configuradas:

1. Abrir a app em **iPhone SE**, **iPhone Standard/Pro Max** e **Android** (incluindo Android com tamanho de letra em **130%–150%**) e confirmar visualmente a dock inferior sobre o Home Indicator / barra de gestos e os switches em `Identidade da Marca`.
2. Completar o fluxo **Email → OTP real** verificando preenchimento automático do código pelo teclado iOS/Android, colagem de 6 dígitos, encerramento da app e retoma de sessão (`expo-secure-store`).
3. Testar o retorno real de browser externo nos deep links **`zyvosocial://accounts`** (Google, Meta, TikTok) e **`zyvosocial://wallet?topup=success`** (Stripe checkout de teste/staging).
4. Validar geração real com OpenAI/DeepSeek, carregamento de foto/vídeo pela câmara e galeria nativa, e agendamento com conta de teste autorizada.
