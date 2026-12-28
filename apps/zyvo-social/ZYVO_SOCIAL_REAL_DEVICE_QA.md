# ZYVO SOCIAL — REAL DEVICE QA CHECKLIST (14 VALIDAÇÕES)

**Data:** 28 de Dezembro de 2026  
**Regra de Integridade:** Nenhum item abaixo foi marcado como validado em dispositivo físico; a coluna **Estado Atual** distingue claramente testes automatizados de validações pendentes em hardware real.

---

## Matriz de Validação Real (`1–14`)

| # | Fluxo de QA | Estado Automatizado (Código/API) | Estado em Dispositivo Físico (iOS & Android) |
|---|---|---|---|
| **1** | **Instalação Android (APK `staging`)** | `expo prebuild` + Hermes `.hbc` `PASS` | **Pendente** (aguarda APK via EAS `staging` ou máquina local sem HTTP 429 Maven) |
| **2** | **Instalação iOS (EAS `staging` / TestFlight)** | `app.config.ts` + `eas.json` + Hermes `.hbc` `PASS` | **Pendente** (aguarda build EAS iOS com Apple Developer) |
| **3** | **Login e Email OTP** | `ZyvoSocialOnboardingAndOtpTest` `PASS` | **Pendente** (validar autofill teclado iOS/Android e entrega SMTP sandbox real) |
| **4** | **Sessão e `expo-secure-store` (Keychain/Keystore)** | `apiClient.test.ts` + `ZyvoSocialApiFeatureTest` `PASS` | **Pendente** (validar kill/reopen e logout físico) |
| **5** | **Multiempresa (seleção e isolamento)** | `ZyvoSocialOnboardingAndOtpTest` + tenant isolation `PASS` | **Pendente** (validar com contas `social:seed-staging-qa`) |
| **6** | **Produtos e Catálogo Comercial** | `ZyvoSocialProductCreativeTest` `PASS` | **Pendente** (validar seleção de imagens reais de produto no telemóvel) |
| **7** | **Upload de Imagem e Vídeo (Câmara & Galeria)** | `ZyvoSocialSmartMediaAndAutopilotTest` `PASS` | **Pendente** (validar diálogos nativos de permissão câmara/galeria/microfone) |
| **8** | **Geração de Conteúdo com IA (OpenAI/DeepSeek)** | `ZyvoSocialApiFeatureTest` (mock HTTP) `PASS` | **Pendente** (validar geração real com chaves de staging e idioma do utilizador) |
| **9** | **Consumo Real de Créditos (Reserva/Captura/Release)** | `ZyvoSocialWalletAndAiFirstTest` (5/5) `PASS` | **Pendente** (validar débito e sincronização com carteira central de staging) |
| **10** | **OAuth Social (Google, Facebook, Instagram, TikTok)** | Segurança, estado e multi-conta (mock HTTP) `PASS` | **Pendente** (validar OAuth real com contas de teste isoladas) |
| **11** | **Deep Links (`zyvosocial://accounts` e `zyvosocial://wallet?topup=success`)** | Redirect 302 backend + `maybeCompleteAuthSession` `PASS` | **Pendente** (validar retorno automático Safari / Chrome Custom Tabs) |
| **12** | **Stripe em Ambiente de Teste (`4242...`)** | Sessão tokenizada + redirect (mock) `PASS` | **Pendente** (validar checkout Stripe `sk_test_` no browser móvel) |
| **13** | **Agendamento Editorial (`social:dispatch-scheduled-publications`)** | Comando + presets + idempotência `PASS` | **Pendente** (validar disparo por cron real em staging sem publicar em contas públicas) |
| **14** | **Previews Multi-Plataforma & UI (Safe Areas, Font Scaling, Switches)** | `packages/social-contracts` + 9 capturas Web `390×844` `PASS` | **Pendente** (validar em iPhone SE/Standard/Pro Max + Android padrão + Android texto 140%) |

---

## Regras de Segurança Durante o QA Físico
- Executar **exclusivamente** contra contas QA isoladas (`php artisan social:seed-staging-qa`).
- **Nunca** usar contas de clientes reais nem publicar em páginas públicas sem autorização explícita.
- **Nunca** usar cartões reais no Stripe (usar apenas modo teste `sk_test_` / `4242 4242 4242 4242`).
