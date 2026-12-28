# ZYVO SOCIAL — ANDROID RELEASE REPORT

**Data:** 28 de Dezembro de 2026  
**Estado:** **Configuração `READY` · Compilação do APK `BLOCKED` por dependências externas do ambiente** (nenhum ficheiro `.apk` ou `.aab` foi gerado neste VM).

---

## 1. Configuração Nativa Verificada

| Propriedade | Valor Verificado | Estado |
|---|---|---|
| **Package Name** | `com.zyvo.social` (isolado do ZM Business) | Verificado |
| **Deep-Link Scheme** | `zyvosocial` (`zyvosocial://accounts`, `zyvosocial://wallet?topup=success`) | Verificado em `AndroidManifest.xml` |
| **Permissões Android** | `CAMERA`, `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `RECORD_AUDIO`, `INTERNET` | Verificado em `AndroidManifest.xml` |
| **SecureStore & Keyboard** | `@xml/secure_store_backup_rules`, `windowSoftInputMode="adjustResize"`, `launchMode="singleTask"` | Verificado em `AndroidManifest.xml` |
| **Safe Area & Font Scaling** | `useSafeAreaInsets()` + `tabBarAllowFontScaling: false` em `(tabs)/_layout.tsx` | Corrigido & testado |
| **Bundle Hermes Android** | `npx expo export --platform android` → `2983 modules`, `5.1 MB .hbc`, 0 erros | Verificado |
| **Perfil Android QA (`eas.json`)** | `staging` (`distribution: "internal"`, `buildType: "apk"`, `EXPO_PUBLIC_API_BASE_URL=https://staging.zyvoerp.com`) | Verificado |
| **Perfil Android Produção (`eas.json`)** | `production` (`autoIncrement: true`, `buildType: "app-bundle"`, `EXPO_PUBLIC_API_BASE_URL=https://app.zyvoerp.com`) | Verificado |

---

## 2. Causas Exatas do Bloqueio de Geração do APK Neste VM

1. **Build Local (`./gradlew assembleDebug`) bloqueado por rate-limit do Maven Central + falta de NDK:**
   - Verificado ao vivo: `https://plugins.gradle.org` redireciona (`303`) para `https://repo.maven.apache.org/maven2/...`, que responde **`HTTP/2 429 Too Many Requests`** ao IP de saída deste VM, impedindo o Gradle 9.4.1 de resolver `org.gradle.toolchains.foojay-resolver-convention:1.0.0` e dependências Maven.
   - Além disso, `/opt/android-sdk/ndk` não está instalado neste VM.
2. **EAS Cloud Build bloqueado por falta de autenticação Expo:**
   - `EXPO_TOKEN` não está definido, `eas-cli` não está autenticado (`~/.expo` sem sessão) e `EXPO_PUBLIC_EAS_PROJECT_ID` está vazio.

---

## 3. Comandos Exatos para Gerar os Binários Reais (Desbloqueio Imediato)

### A) Android QA (APK instalável ligado a Staging)
```bash
cd apps/zyvo-social
npx eas-cli login
npx eas-cli init
npx eas-cli build --platform android --profile staging
```
*(Alternativa local em máquina com Android SDK + NDK + acesso normal ao Maven Central:)*
```bash
cd apps/zyvo-social
EXPO_PUBLIC_API_BASE_URL=https://staging.zyvoerp.com npx expo prebuild --platform android --clean
cd android && ./gradlew assembleDebug
# APK final: apps/zyvo-social/android/app/build/outputs/apk/debug/app-debug.apk
```

### B) Android Produção (AAB para Google Play — apenas após QA aprovado)
```bash
cd apps/zyvo-social
npx eas-cli build --platform android --profile production
```
- Assinatura gerida de forma segura pelo EAS Credentials (nunca commitar keystores `.jks` no Git).
