# ZYVO SOCIAL — CONFIGURATION MATRIX

**Data:** 28 de Dezembro de 2026  
**Escopo:** Mapeamento verificado de todos os consumidores reais de configuração no backend Laravel (`SISGESC-COMERCIAL-NEW_LAYOUT`) e na aplicação móvel (`ZYVO-SOCIAL/apps/zyvo-social`).  
**Segurança:** Nenhum segredo, token ou chave real está incluído neste documento.

---

## 1. Inconsistências Detetadas e Corrigidas Nesta Auditoria

| Ficheiro | Inconsistência Encontrada | Correção Aplicada |
|---|---|---|
| [`config/services.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/config/services.php) | A chave `'openai'` estava definida **duas vezes** (linha 208 e linha 295). Em PHP, a segunda definição sobrescrevia silenciosamente a primeira, apagando `services.openai.model`, `services.openai.video_model` e o fallback `SIGESC_AI_IMAGE_MODEL`. | Fundidos num único bloco `'openai'` preservando `api_key`, `base_url`, `model`, `text_model`, `image_model`, `video_model` e `timeout`. |
| [`.env.example`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/.env.example) | Faltavam no template as variáveis efetivamente consumidas por `config/services.php`: `GOOGLE_MAPS_API_KEY`, `FACEBOOK_CLIENT_ID/SECRET/APP_ID/GRAPH_VERSION/REDIRECT_URI`, `TIKTOK_CLIENT_KEY/SECRET/REDIRECT_URI/OAUTH_SCOPES`, `DEEPSEEK_API_KEY/BASE_URL/MODEL`, `OPENAI_TEXT_MODEL`, `OPENAI_IMAGE_MODEL`. | Adicionadas todas as variáveis (com valores vazios/padrão seguros) na secção dedicada ao ZYVO Social no final do `.env.example`. |

---

## 2. Matriz Completa — Backend Laravel (`SISGESC-COMERCIAL-NEW_LAYOUT`)

### 2.1 Deep-Link Móvel & Redirects OAuth Dedicados (`config/zyvo_social_oauth.php`)

| Variável `.env` | Chave Laravel `config(...)` | Valor Padrão / Staging Recomendado | Consumidor Real |
|---|---|---|---|
| `ZYVO_SOCIAL_APP_DEEP_LINK_SCHEME` | `zyvo_social_oauth.app_scheme` | `zyvosocial` | `WalletController`, `SocialWalletTopupWebController`, `SocialOAuthController` |
| `ZYVO_SOCIAL_APP_OAUTH_RETURN_URL` | `zyvo_social_oauth.app_return_url` | `zyvosocial://accounts` | `SocialOAuthController` |
| `ZYVO_SOCIAL_ALLOWED_OAUTH_SCHEMES` | `zyvo_social_oauth.allowed_return_schemes` | `zyvosocial,exp,exps` | `SocialOAuthController`, `WalletController` |
| `ZYVO_SOCIAL_GOOGLE_REDIRECT_URI` | `zyvo_social_oauth.callbacks.google_business_profile` | `${APP_URL}/api/v1/social/oauth/google_business_profile/callback` | `GoogleBusinessProfileAdapter` |
| `ZYVO_SOCIAL_FACEBOOK_REDIRECT_URI` | `zyvo_social_oauth.callbacks.facebook_page` | `${APP_URL}/api/v1/social/oauth/facebook_page/callback` | `FacebookPageAdapter` |
| `ZYVO_SOCIAL_INSTAGRAM_REDIRECT_URI` | `zyvo_social_oauth.callbacks.instagram_professional` | `${APP_URL}/api/v1/social/oauth/instagram_professional/callback` | `InstagramProfessionalAdapter` |
| `ZYVO_SOCIAL_TIKTOK_REDIRECT_URI` | `zyvo_social_oauth.callbacks.tiktok` | `${APP_URL}/api/v1/social/oauth/tiktok/callback` | `TikTokAdapter` |

### 2.2 Provedores OAuth Sociais (`config/services.php`)

| Provedor | Variáveis `.env` | Chaves `config(...)` | Notas de Staging |
|---|---|---|---|
| **Google Business Profile** | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` *(web)* | `services.google.client_id`, `services.google.client_secret`, `services.google.redirect` | Registar `ZYVO_SOCIAL_GOOGLE_REDIRECT_URI` como *Authorized Redirect URI* na Google Cloud Console (isolado do redirect web). |
| **Facebook Pages & Instagram Professional** | `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET`, `FACEBOOK_APP_ID`, `FACEBOOK_GRAPH_VERSION`, `FACEBOOK_REDIRECT_URI` *(web)* | `services.facebook.client_id`, `services.facebook.client_secret`, `services.facebook.app_id`, `services.facebook.graph_version` (`v24.0`) | Registar `ZYVO_SOCIAL_FACEBOOK_REDIRECT_URI` e `ZYVO_SOCIAL_INSTAGRAM_REDIRECT_URI` em *Valid OAuth Redirect URIs* no Meta App Dashboard. |
| **TikTok** | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_REDIRECT_URI` *(web)*, `TIKTOK_OAUTH_SCOPES` | `services.tiktok.client_key`, `services.tiktok.client_secret`, `services.tiktok.scopes` (`user.info.basic,video.publish`) | Registar `ZYVO_SOCIAL_TIKTOK_REDIRECT_URI` no TikTok for Developers (ambiente Sandbox para staging). |

### 2.3 Inteligência Artificial — OpenAI & DeepSeek (`config/services.php`)

| Provedor | Variáveis `.env` | Chaves `config(...)` | Consumidor Real |
|---|---|---|---|
| **OpenAI** | `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, `OPENAI_TEXT_MODEL`, `OPENAI_IMAGE_MODEL` *(fallback `SIGESC_AI_IMAGE_MODEL`)*, `OPENAI_VIDEO_MODEL`, `OPENAI_WHISPER_MODEL`, `OPENAI_TIMEOUT` | `services.openai.*`, `services.speech.*` | `AiStudioController`, `SocialAiImageService`, `SocialAiContentService`, `VideoUnderstandingAgent`, `VideoAnalysisService` |
| **DeepSeek** | `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`, `DEEPSEEK_VISION_MODEL`, `DEEPSEEK_TIMEOUT` | `services.deepseek.*` | `AiStudioController`, `SocialAiContentService`, `SocialBusinessProfileAiService` |

### 2.4 Google Maps / Places (`config/services.php`)

| Variável `.env` | Chave `config(...)` | Padrão | Consumidor Real |
|---|---|---|---|
| `GOOGLE_MAPS_API_KEY` *(fallback `GOOGLE_PLACES_API_KEY`)* | `services.google.maps_api_key` | *(obrigatório para autocomplete)* | `GoogleAddressLookupService` |
| `GOOGLE_PLACES_AUTOCOMPLETE_URL` | `services.google.places_autocomplete_url` | `https://maps.googleapis.com/maps/api/place/autocomplete/json` | `GoogleAddressLookupService` |
| `GOOGLE_PLACES_DETAILS_URL` | `services.google.places_details_url` | `https://maps.googleapis.com/maps/api/place/details/json` | `GoogleAddressLookupService` |
| `GOOGLE_GEOCODE_URL` | `services.google.geocode_url` | `https://maps.googleapis.com/maps/api/geocode/json` | `GoogleAddressLookupService` |
| `GOOGLE_MAPS_TIMEOUT` | `services.google.maps_timeout` | `8` | `GoogleAddressLookupService` |

### 2.5 Stripe — Modo Teste para Staging (`config/services.php`)

| Variável `.env` | Chave `config(...)` | Requisito em Staging |
|---|---|---|
| `STRIPE_SECRET_KEY` | `services.stripe.secret` | Usar exclusivamente chave de teste `sk_test_...` |
| `PUBLIC_STRIPE_PUBLISHABLE_KEY` *(fallback `STRIPE_KEY`)* | `services.stripe.key` | Usar exclusivamente chave publicável de teste `pk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | `services.stripe.webhook_secret` | Secret `whsec_...` do endpoint de staging |

### 2.6 Infraestrutura Base (Mail, Queues, Storage)

| Área | Variáveis `.env` | Requisito em Staging |
|---|---|---|
| **Email OTP** | `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_ENCRYPTION`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | SMTP sandbox (ex.: Mailtrap / Postmark / SES sandbox) para validar entrega real de OTP sem spam. |
| **Filas (Queues)** | `QUEUE_CONNECTION=database`, `DB_QUEUE_RETRY_AFTER=240`, `DB_LONG_QUEUE_RETRY_AFTER=960` | Correr **dois workers**: `default` (`--timeout=200`) e `long` (`--timeout=900`). |
| **Armazenamento Privado** | `FILESYSTEM_DISK=local` *(disco privado para média social e vídeo)* | Nunca expor pasta privada de média de clientes como URL pública direta. |

---

## 3. Matriz Completa — Aplicação Móvel (`ZYVO-SOCIAL/apps/zyvo-social`)

| Variável / Propriedade | Ficheiro | Valor de Staging | Notas |
|---|---|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | [`.env.example`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/.env.example) / [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) | URL HTTPS do backend de staging (ex.: `https://staging.zyvoerp.com` ou IP LAN em dev local) | Nunca apontar builds de QA para produção. |
| `EXPO_PUBLIC_EAS_PROJECT_ID` | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) | UUID do projeto EAS (quando usar EAS Build) | Opcional em builds locais `expo run:android` / `expo run:ios`. |
| `scheme` | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) | `zyvosocial` | Deve coincidir com `ZYVO_SOCIAL_APP_DEEP_LINK_SCHEME` no backend. |
| `ios.bundleIdentifier` | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) | `com.zyvo.social` | Isolado do app ZM Business. |
| `android.package` | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts) | `com.zyvo.social` | Isolado do app ZM Business. |
