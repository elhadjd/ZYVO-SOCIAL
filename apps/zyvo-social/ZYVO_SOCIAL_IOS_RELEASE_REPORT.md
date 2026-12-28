# ZYVO SOCIAL — iOS RELEASE REPORT

**Data:** 28 de Dezembro de 2026  
**Estado:** **Configuração `READY` · Compilação `.ipa` `BLOCKED` por dependências externas** (ambiente Linux sem macOS/Xcode e EAS Cloud sem `EXPO_TOKEN` / credenciais Apple Developer — nenhum `.ipa` foi gerado).

---

## 1. Configuração Nativa iOS Verificada

| Propriedade | Valor Verificado | Ficheiro |
|---|---|---|
| **Bundle Identifier** | `com.zyvo.social` (isolado do ZM Business) | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **Deep-Link Scheme** | `zyvosocial` (`zyvosocial://accounts`, `zyvosocial://wallet?topup=success`) | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **Permissões `Info.plist`** | `NSPhotoLibraryUsageDescription`, `NSCameraUsageDescription`, `NSMicrophoneUsageDescription` (adicionada nesta revisão) | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **TestFlight Export Compliance** | `ITSAppUsesNonExemptEncryption: false` (adicionada nesta revisão para evitar bloqueio de conformidade no TestFlight) | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) |
| **Keychain & OAuth Browser** | `expo-secure-store` + `WebBrowser.openAuthSessionAsync` + `WebBrowser.maybeCompleteAuthSession()` | Verificado |
| **Safe Areas (Notch / Home Indicator)** | `SafeAreaProvider`, `SafeAreaView`, `useSafeAreaInsets()` na dock inferior | Corrigido & verificado |
| **Bundle Hermes iOS** | `npx expo export --platform ios` → `2988 modules`, `5.1 MB .hbc`, 0 erros | Verificado |
| **Perfis EAS iOS** | `staging` (`distribution: "internal"`, `simulator: false`, staging API) · `production` (`autoIncrement: true`, `simulator: false`, production API) | [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json) |

---

## 2. Pré-Requisitos Externos para Gerar o `.ipa` Real

1. **Conta Expo/EAS autenticada** (`npx eas-cli login` ou `EXPO_TOKEN`) + `EXPO_PUBLIC_EAS_PROJECT_ID` inicializado (`npx eas-cli init`).
2. **Conta Apple Developer Program** ativa para gerar certificados de distribuição e *provisioning profiles* (Ad Hoc / Internal para QA ou App Store Connect para TestFlight) geridos automaticamente pelo EAS Credentials.

---

## 3. Comandos Exatos de Compilação iOS (Via EAS Cloud — Sem Necessidade de Mac)

### A) Build iOS para QA (Distribuição Interna — Staging)
```bash
cd apps/zyvo-social
npx eas-cli device:create   # Registar UDID dos iPhones de QA (uma vez)
npx eas-cli build --platform ios --profile staging
```

### B) Build iOS para TestFlight (Produção — apenas após QA aprovado)
```bash
cd apps/zyvo-social
npx eas-cli build --platform ios --profile production
# Submissão ao TestFlight apenas após autorização explícita do proprietário:
# npx eas-cli submit --platform ios --profile production
```
