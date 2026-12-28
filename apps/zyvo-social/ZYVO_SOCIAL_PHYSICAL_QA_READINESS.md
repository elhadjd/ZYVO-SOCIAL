# ZYVO SOCIAL — PHYSICAL QA READINESS

**Data:** 28 de Dezembro de 2026  
**Referência de Execução:** [`ZYVO_SOCIAL_PHYSICAL_DEVICE_TEST_PLAN.md`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/ZYVO_SOCIAL_PHYSICAL_DEVICE_TEST_PLAN.md) (Cenários `T01–T10`)

---

## 1. Painel Objetivo de Estado por Fase

| Fase | Estado | Resumo Objetivo |
|---|---|---|
| **Fase 1 — Verificação de Configuração** | **`READY`** | Todos os consumidores auditados; corrigidos `eas.json` (staging isolado de produção), normalização de `EXPO_PUBLIC_API_BASE_URL`, `ProcessVideoIntelligenceJob` movido para `database_long`/`long`, e endurecimento da allowlist de redirects OAuth/Wallet. |
| **Fase 2 — Staging Readiness** | **`PARTIALLY READY`** | Código, migrações, filas (`database` + `database_long`), scheduler, FFmpeg e procedimento executável prontos; aguarda provisionamento efetivo do servidor/BD de staging com credenciais sandbox/teste. |
| **Fase 3 — Android Debug APK** | **`BLOCKED`** | `expo prebuild` e bundle Hermes Android validados (0 erros), mas `./gradlew assembleDebug` bloqueado neste VM por acesso restrito ao Gradle Plugin Portal e ausência de Android NDK. **Nenhum APK foi gerado.** |
| **Fase 4 — Regressão Automatizada** | **`READY`** | `pnpm -r typecheck` (0 erros), `pnpm -r test` (**15/15**), `php artisan test tests/Feature/Social tests/Feature/VideoIntelligence` (**38/38**). |
| **Execução Física T01–T10 (iOS & Android)** | **`BLOCKED`** | Requer servidor de staging ativo + binários compilados (APK debug Android / build iOS Xcode ou EAS `staging`) + dispositivos físicos. |

---

## 2. Bloqueios Externos Atuais

1. **Ambiente de Staging ativo com HTTPS:** Necessário domínio HTTPS (ex.: `https://staging.zyvoerp.com`), BD isolada `zyvo_staging`, SMTP sandbox e workers `default` + `long` + cron a correr.
2. **Credenciais de Staging/Sandbox:** Preencher no `.env` do servidor de staging (nunca produção): `OPENAI_API_KEY`, `DEEPSEEK_API_KEY`, `GOOGLE_MAPS_API_KEY`, `STRIPE_SECRET_KEY=sk_test_...`, `GOOGLE_CLIENT_ID/SECRET`, `FACEBOOK_CLIENT_ID/SECRET`, `TIKTOK_CLIENT_KEY/SECRET` e callbacks dedicados `ZYVO_SOCIAL_*`.
3. **Compilação de Binários Nativos:**
   - **Android:** Executar `npx eas-cli build --platform android --profile staging` (ou `./gradlew assembleDebug` numa máquina com Android NDK + acesso Maven).
   - **iOS:** Executar `npx eas-cli build --platform ios --profile staging` (ou `npx expo run:ios --device` em macOS com Xcode 16+).
4. **Hardware Físico & Contas Sociais de Teste:** Telemóveis físicos (iPhone SE/Standard/Pro Max + Android padrão + Android com fonte 130%–150%) e contas de teste Google/Meta/TikTok sem dados de clientes reais.

---

## 3. Próximas Ações Exatas para Iniciar `T01–T10`

1. **Aprovisionar Staging** seguindo a secção 2 de [`ZYVO_SOCIAL_STAGING_EXECUTION_REPORT.md`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/ZYVO_SOCIAL_STAGING_EXECUTION_REPORT.md) e confirmar `GET https://staging.zyvoerp.com/api/v1/social/ai/capabilities` (autenticado).
2. **Gerar o APK de Staging** com `npx eas-cli build --platform android --profile staging` (ou build local com NDK) e instalar no Android físico; gerar build iOS via EAS ou Xcode.
3. **Executar os 10 cenários (`T01–T10`)** descritos em [`ZYVO_SOCIAL_PHYSICAL_DEVICE_TEST_PLAN.md`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/ZYVO_SOCIAL_PHYSICAL_DEVICE_TEST_PLAN.md), recolhendo capturas de ecrã e registos de saldo da carteira para cada teste.
4. **Aprovar ou corrigir** qualquer defeito encontrado em hardware físico antes de autorizar `git push`, build de produção ou submissão às lojas.
