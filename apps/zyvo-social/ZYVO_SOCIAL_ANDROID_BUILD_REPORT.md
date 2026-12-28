# ZYVO SOCIAL — ANDROID BUILD REPORT (DEBUG QA APK)

**Data:** 28 de Dezembro de 2026  
**Estado da Fase 3 (Android Debug APK):** `BLOCKED` *(bloqueio de infraestrutura do sandbox Linux — **nenhum ficheiro `.apk` foi gerado neste VM**)*

---

## 1. Verificação Técnica do Projeto Android

| Item | Estado | Evidência Verificada |
|---|---|---|
| **Expo SDK & React Native** | Compatível | Expo SDK `58.0.0`, `expo-router@58.1.2`, `@react-native/gradle-plugin@0.88.2`, sem upgrades destrutivos. |
| **Identificadores & Deep Links** | Verificado | `android.package: com.zyvo.social`, `scheme: zyvosocial` (isolado do ZM Business). |
| **API Base URL para Staging** | Verificado | `EXPO_PUBLIC_API_BASE_URL="https://staging.zyvoerp.com/"` resolve exatamente para `"https://staging.zyvoerp.com"` em `app.config.ts` e nos perfis `development`, `staging` e `preview` de [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json). |
| **Bundle Nativo Android (Metro + Hermes)** | **PASS** | `npx expo export --platform android` compilou `2983 modules` num bundle Hermes `.hbc` de `5.1 MB` com 0 erros. |
| **Expo Prebuild Android (`android/`)** | **PASS** | `npx expo prebuild --platform android --no-install` concluiu em 11s e gerou `AndroidManifest.xml` válido (`CAMERA`, `READ_MEDIA_IMAGES`, `READ_MEDIA_VIDEO`, `RECORD_AUDIO`, `adjustResize`, `singleTask`, `@xml/secure_store_backup_rules`, `<data android:scheme="zyvosocial"/>`). |
| **Java & Android SDK no VM** | Parcial | `OpenJDK 21.0.13`, `ANDROID_HOME=/opt/android-sdk`, `platforms` (`android-34/35/36`), `build-tools` (`33.0.2/34.0.0/35.0.0`), `adb`. **Android NDK ausente (`/opt/android-sdk/ndk` não existe).** |

---

## 2. Tentativa Real de Geração do Debug APK e Causa Exata da Falha

Comando executado:
```bash
cd apps/zyvo-social/android
./gradlew assembleDebug --no-daemon
```

**Resultado:** `BUILD FAILED in 37s` — **nenhum ficheiro `.apk` foi produzido.**

### Causas Raiz Exatas
1. **Restrição de acesso a repositórios Gradle/Maven no sandbox:** Após descarregar o Gradle `9.4.1`, a avaliação de `node_modules/.pnpm/@react-native+gradle-plugin@0.88.2/node_modules/@react-native/gradle-plugin/settings.gradle.kts:16` falhou ao resolver o plugin `org.gradle.toolchains.foojay-resolver-convention:1.0.0` em `MavenRepo`, `Google` e `Gradle Central Plugin Repository`.
2. **Ausência de Android NDK no SDK do VM:** `/opt/android-sdk/ndk` não está instalado, sendo exigido pela compilação C++/CMake de módulos nativos React Native (`react-native-screens`, `react-native-safe-area-context`, etc.) durante `assembleDebug`.

*(A pasta temporária `android/` gerada durante o diagnóstico foi removida para manter o repositório limpo em modo managed Expo.)*

---

## 3. Como Gerar o Primeiro APK Debug de QA (Fora do Sandbox)

### Opção 1 — EAS Build (Mais rápido, sem precisar configurar NDK local)
```bash
cd apps/zyvo-social
npx eas-cli build --platform android --profile staging
```
- Usa automaticamente `EXPO_PUBLIC_API_BASE_URL=https://staging.zyvoerp.com` e `"buildType": "apk"` configurados em [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json).
- Não assina versão de produção/Play Store (distribuição interna de QA).

### Opção 2 — Compilação Local (Máquina de Dev com Android Studio / SDK + NDK + Internet)
```bash
cd apps/zyvo-social
EXPO_PUBLIC_API_BASE_URL=https://staging.zyvoerp.com npx expo prebuild --platform android --clean
cd android
./gradlew assembleDebug
```
- **Caminho esperado do APK gerado:** `apps/zyvo-social/android/app/build/outputs/apk/debug/app-debug.apk`
- **Verificação rápida após geração:** `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`
