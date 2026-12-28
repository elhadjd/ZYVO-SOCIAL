# Resumo Executivo e Técnico Completo — ZYVO Social

Este documento consolida toda a arquitetura, funcionalidades, integrações, variáveis de ambiente, telas e validações do **ZYVO Social** (app mobile iOS/Android) integrado ao **ZYVO Comercial** (backend Laravel 12).

## 1. Repositórios & Stack
- **Mobile:** `ZYVO-SOCIAL` (`apps/zyvo-social` + `packages/social-contracts`) — Expo SDK 58, React Native 0.88, TypeScript, Expo Router, React Query, Zustand, SecureStore.
- **Backend:** `SISGESC-COMERCIAL-NEW_LAYOUT` — Laravel 12, Sanctum, `routes/social-api.php`, `routes/web.php`, OpenAI + DeepSeek + FFmpeg + Google Maps Places/Geocoding + Stripe.
- **Idiomas (100% app + backend + IA):** `pt`, `en`, `fr`, `es`.

## 2. Principais Funcionalidades Implementadas
1. **Onboarding Inteligente & Marketplace Automático:** Email (anti-enumeração) → OTP 6 dígitos → Descoberta de empresa → Descrição IA → Endereço verificado via Google Maps API → Horários → Ativação Marketplace.
2. **Estúdio IA & Criativos de Produto:** Seleção de fotos reais do produto → Carrosséis, Designs IA e Vídeos Curtos com Música + botão compacto **"Preencher com IA"** nos principais campos.
3. **Privacidade & Empresa 100% Online:** Bloqueio automático de endereços físicos em empresas 100% online e sanitização total do contexto para nunca vazar dados de configuração da empresa nos conteúdos gerados.
4. **Motor Global de Vídeo IA:** OpenAI + FFmpeg server-side com fluxo mobile simplificado em 3 passos (`1. Enviar` → `2. Estilo IA` → `3. Resultado`) + controlos avançados recolhíveis.
5. **Multi-Conta Social & Callbacks OAuth Isolados:** Múltiplas contas/páginas/localizações (Google, Facebook, Instagram, TikTok), ligação FB+IG e variáveis dedicadas `ZYVO_SOCIAL_*_REDIRECT_URI` que redirecionam `302` direto para dentro da app (`zyvosocial://...` / `exp://...`).
6. **Créditos IA da Conta Conectada & Recarga Tokenizada:** Leitura/débito direto na `AiCreditWallet` da empresa conectada + botão de recarga que gera token (`POST /api/v1/social/wallet/topup-session`), abre `/social/wallet/topup/{token}` com preços reais do país e Stripe, e redireciona de volta para dentro do app (`zyvosocial://wallet?topup=success`).
7. **Auditoria & Simplificação UX/UI:** Documentada em `ZYVO_SOCIAL_COMPLETE_UX_UI_AUDIT.md`, `ZYVO_SOCIAL_SIMPLIFICATION_IMPLEMENTATION_REPORT.md` e `ZYVO_SOCIAL_UX_BEFORE_AFTER.md`, com 9 capturas reais 390×844 em `screenshots/ux-simplification/gallery.html`.

## 3. Variáveis `.env` Essenciais no Servidor (Comercial)
```env
ZYVO_SOCIAL_APP_DEEP_LINK_SCHEME=zyvosocial
ZYVO_SOCIAL_APP_OAUTH_RETURN_URL=zyvosocial://accounts
ZYVO_SOCIAL_ALLOWED_OAUTH_SCHEMES=zyvosocial,exp,exps
ZYVO_SOCIAL_GOOGLE_REDIRECT_URI=https://app.zyvoerp.com/api/v1/social/oauth/google_business_profile/callback
ZYVO_SOCIAL_FACEBOOK_REDIRECT_URI=https://app.zyvoerp.com/api/v1/social/oauth/facebook_page/callback
ZYVO_SOCIAL_INSTAGRAM_REDIRECT_URI=https://app.zyvoerp.com/api/v1/social/oauth/instagram_professional/callback
ZYVO_SOCIAL_TIKTOK_REDIRECT_URI=https://app.zyvoerp.com/api/v1/social/oauth/tiktok/callback
OPENAI_API_KEY=...
DEEPSEEK_API_KEY=...
GOOGLE_MAPS_API_KEY=...
STRIPE_SECRET_KEY=...
PUBLIC_STRIPE_PUBLISHABLE_KEY=...
```
