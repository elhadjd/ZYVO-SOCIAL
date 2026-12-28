# ZYVO SOCIAL — PRODUCTION READINESS REPORT

**Data:** 28 de Dezembro de 2026

---

## 1. Estado Objetivo Global

| Área | Estado | Evidência Verificada |
|---|---|---|
| **GitHub (`ZYVO-SOCIAL` + `SISGESC-COMERCIAL-NEW_LAYOUT`)** | **OPERACIONAL (`READY`)** | Ambos os repositórios em `origin/develop` com todas as correções e testes publicados. |
| **API Backend — Staging (`https://staging.zyvoerp.com`)** | **OPERACIONAL (HTTP) / PARCIAL (Ops)** | DNS (`15.204.233.130`), HTTPS/TLS válido (`HTTP/2`), Nginx `1.28.3`, `/api/v1/social/auth/me` responde `401 Unauthenticated`. Requer `git pull origin develop`, `php artisan migrate --force`, workers `default` + `long` e `php artisan social:seed-staging-qa` no servidor de staging. |
| **API Backend — Produção (`https://app.zyvoerp.com`)** | **OPERACIONAL (HTTP) / PENDENTE DEPLOY** | HTTPS/TLS válido (`HTTP/2`), `/api/v1/social/auth/me` responde `401 Unauthenticated`. Os últimos commits em `develop` (`5a2ef063ff`) **ainda não foram implantados em produção** (sem acesso SSH neste sandbox). |
| **Separação de Perfis (`eas.json` / `app.config.ts`)** | **OPERACIONAL (`READY`)** | `development`, `staging` e `preview` apontam exclusivamente para `https://staging.zyvoerp.com` (`android.buildType: "apk"`); apenas `production` aponta para `https://app.zyvoerp.com` (`android.buildType: "app-bundle"`). |
| **Build Android (APK QA / AAB Produção)** | **BLOQUEADO POR INFRA EXTERNA** | `expo prebuild` + Hermes `.hbc` (`5.1 MB`) passaram, mas build local no VM falha porque Maven Central (`repo.maven.apache.org`) devolve `HTTP/2 429 Too Many Requests` ao IP do VM + ausência de NDK; EAS Cloud aguarda `EXPO_TOKEN` / `eas login` e `EXPO_PUBLIC_EAS_PROJECT_ID`. |
| **Build iOS (QA Interno / TestFlight)** | **BLOQUEADO POR INFRA EXTERNA** | Config iOS completa (`com.zyvo.social`, `zyvosocial`, permissões câmara/galeria/microfone, `ITSAppUsesNonExemptEncryption: false`, `eas.json` staging + production); execução requer EAS Cloud (`EXPO_TOKEN` + Apple Developer) ou macOS com Xcode 16+. |

---

## 2. Estratégia Recomendada de Lançamento Controlado

1. **Primeiro: Validar em Staging (`https://staging.zyvoerp.com`)**
   - Atualizar o servidor de staging com o commit `5a2ef063ff` de `develop`, correr `php artisan migrate --force`, confirmar workers `default` (`--timeout=200`) e `long` (`--timeout=900`) + cron `schedule:run`, e executar `php artisan social:seed-staging-qa`.
   - Confirmar Stripe em modo teste (`sk_test_` / `pk_test_`), SMTP sandbox e callbacks `ZYVO_SOCIAL_*` apontando para `https://staging.zyvoerp.com/api/v1/social/oauth/{platform}/callback`.
2. **Segundo: Executar QA Físico (Android APK + iOS Interno)** com os perfis `staging` (`T01–T14`).
3. **Terceiro: Promover para Produção (`https://app.zyvoerp.com`)**
   - Apenas após aprovação de QA em staging, fazer deploy controlado do backend em produção, manter contas QA isoladas (nunca alterar dados/saldos de clientes reais nem publicar em páginas públicas), e gerar builds `production` (Android AAB + iOS TestFlight).
