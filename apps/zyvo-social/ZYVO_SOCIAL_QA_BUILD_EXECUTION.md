# ZYVO SOCIAL — QA BUILD EXECUTION REPORT (ANDROID & iOS)

**Data:** 28 de Dezembro de 2026  
**Objetivo:** Preparar o primeiro build instalável de QA (`staging`) para Android (APK) e iOS (interno), sem utilizar o perfil `production` nem publicar nas lojas.

---

## 1. Classificação Objetiva por Etapa

| Etapa | Estado | Motivo Objetivo |
|---|---|---|
| **1. Segurança do Provisionamento (`social:seed-staging-qa`)** | **`READY`** | Comando idempotente criado com 3 camadas anti-produção, role `Manager` (menor privilégio), NIFs/emails RFC 2606 e passwords aleatórias não impressas. |
| **2. Verificação Real de `staging.zyvoerp.com`** | **`PARTIALLY READY`** | DNS (`15.204.233.130`), HTTPS/TLS válido, Nginx e `/api/v1/social/auth/me` (`401`) confirmados ao vivo; BD isolada, workers `default`/`long`, scheduler e SMTP sandbox requerem confirmação direta no servidor de staging. |
| **3. Android EAS Build (`staging` APK)** | **`BLOCKED`** | `eas.json` e `app.config.ts` estão 100% prontos (`com.zyvo.social`, `zyvosocial`, `buildType: "apk"`, `https://staging.zyvoerp.com`), mas **faltam neste ambiente**: `eas-cli` autenticado (`~/.expo` sem sessão), `EXPO_PUBLIC_EAS_PROJECT_ID` (vazio) e autorização do utilizador para iniciar build externo na conta Expo/EAS. |
| **4. Preparação de Instalação (APK)** | **`BLOCKED`** | **Nenhum ficheiro `.apk` foi gerado** (nem localmente por falta de NDK/acesso Maven no sandbox, nem via EAS por falta de autenticação e `projectId`). |
| **5. iOS EAS Staging** | **`READY` (Configuração)** / **`BLOCKED` (Execução)** | Perfil `staging` em [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json) configurado com `"distribution": "internal"` e `"ios": { "simulator": false }`, `bundleIdentifier: "com.zyvo.social"`, `scheme: "zyvosocial"`; execução requer autenticação EAS + credenciais Apple Developer / macOS Xcode. |
| **6. Regressão Automatizada** | **`READY`** | Todos os testes mobile e backend passaram após as correções. |

---

## 2. Auditoria da Configuração EAS & Expo (`staging`)

| Propriedade | Valor Verificado | Ficheiro |
|---|---|---|
| **Perfil EAS** | `staging` (`distribution: "internal"`, sem submissão às lojas) | [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json) |
| **Android Build Type** | `"buildType": "apk"` | [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json) |
| **iOS Staging Config** | `"simulator": false` (distribuição interna para dispositivo físico) | [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json) |
| **API Base URL embutida** | `https://staging.zyvoerp.com` (normalizada sem barra final; produção isolada apenas no perfil `production`) | [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json), [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **Android Package / iOS Bundle ID** | `com.zyvo.social` / `com.zyvo.social` | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **Deep-Link Scheme** | `zyvosocial` (`zyvosocial://accounts`, `zyvosocial://wallet?topup=success`) | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **Expo SDK** | `58.0.0` (sem upgrades destrutivos) | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **`EXPO_PUBLIC_EAS_PROJECT_ID`** | **Vazio (`""`)** — requer `eas init` na conta Expo da equipa | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **Autenticação EAS CLI** | **Não autenticado / CLI não instalado** no VM | Ambiente local |

---

## 3. Resultados da Regressão (Etapa 6)

| Suite | Comando | Resultado |
|---|---|---|
| **Mobile TypeScript** | `pnpm -r typecheck` | **PASS** (0 erros) |
| **Mobile & Contratos** | `pnpm -r test` | **PASS** (**15/15** testes) |
| **Backend Social + Video Intelligence + Staging Security** | `php artisan test tests/Feature/Social tests/Feature/VideoIntelligence` | **PASS** (**40/40** testes, incluindo kill-switch anti-produção, idempotência, role `Manager`, isolamento multi-tenant, filas `database_long` e allowlist OAuth) |

---

## 4. Ações Exatas para Desbloquear e Gerar o Primeiro APK Instalável

Executar na máquina do responsável técnico (autenticado na conta Expo da ZYVO):

```bash
cd apps/zyvo-social

# 1. Autenticar na conta Expo/EAS e associar o projectId (uma única vez)
npx eas-cli login
npx eas-cli init
# Guardar o UUID gerado em EXPO_PUBLIC_EAS_PROJECT_ID (sem commitar segredos)

# 2. Gerar APK Android de QA (perfil staging — NUNCA usar production)
npx eas-cli build --platform android --profile staging

# 3. (Opcional — quando pronto para iPhone físico interno)
npx eas-cli build --platform ios --profile staging
```

### Checklist de Validação Pós-Download do APK
1. Confirmar ficheiro `.apk` baixado, tamanho e integridade.
2. Verificar pacote e versão com `aapt2 dump badging <ficheiro.apk> | grep -E "package|sdkVersion"` (`name='com.zyvo.social'`, `versionName='1.0.0'`).
3. Confirmar no primeiro arranque em dispositivo Android físico que as chamadas apontam para `https://staging.zyvoerp.com` (nunca `app.zyvoerp.com`).
4. Iniciar o roteiro `T01–T10` de [`ZYVO_SOCIAL_PHYSICAL_DEVICE_TEST_PLAN.md`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/ZYVO_SOCIAL_PHYSICAL_DEVICE_TEST_PLAN.md).
