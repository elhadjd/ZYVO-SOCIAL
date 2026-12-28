# ZYVO SOCIAL — STAGING EXECUTION REPORT

**Data:** 28 de Dezembro de 2026  
**Estado por Fase:**
- **Fase 1 (Verificação de Configuração):** `READY`
- **Fase 2 (Staging Readiness & Procedimento Executável):** `PARTIALLY READY` *(procedimento e backend validados; servidor/BD de staging externo com credenciais reais ainda por aprovisionar fora deste sandbox)*
- **Fase 4 (Regressão Automatizada):** `READY`

---

## 1. Verificações Executadas e Correções Aplicadas (Fase 1)

| Verificação | Problema Encontrado | Correção Aplicada | Ficheiro |
|---|---|---|---|
| **Consumo e formato de `EXPO_PUBLIC_API_BASE_URL`** | Não removia espaços nem barra final (`/`), e todos os perfis em `eas.json` (`development`, `preview`, `production`) apontavam para produção (`https://app.zyvoerp.com`). | Normalização `.trim().replace(/\/+$/, '')` em `app.config.ts` (verificado com `https://staging.zyvoerp.com/` → `https://staging.zyvoerp.com`). Adicionado perfil `staging` e apontados `development`, `staging` e `preview` em `eas.json` para `https://staging.zyvoerp.com` com `buildType: "apk"`, isolando produção exclusivamente no perfil `production`. | [`app.config.ts`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/app.config.ts), [`eas.json`](file:///home/antigravity/elhadjd/ZYVO-SOCIAL/apps/zyvo-social/eas.json) |
| **Conexão `database_long` e filas de jobs** | `config/queue.php` define corretamente `database` (`retry_after=240`) e `database_long` (`retry_after=960`), mas **`ProcessVideoIntelligenceJob` (`timeout = 360s`) estava a usar `RunsOnDefaultQueue`** (`default` / `240s`), o que causaria timeout prematuro ou duplicação em staging/produção. | Migrado `ProcessVideoIntelligenceJob` para `RunsOnLongQueue` (`database_long` / fila `long`, `360s < 960s`). Confirmado `PublishSocialPostJob` na fila `default`. | [`ProcessVideoIntelligenceJob.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/app/Jobs/VideoIntelligence/ProcessVideoIntelligenceJob.php) |
| **Scheduler (`social:dispatch-scheduled-publications`)** | Verificado em [`app/Console/Kernel.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/app/Console/Kernel.php#L46): corre `everyMinute()->withoutOverlapping()`. | Sem alterações necessárias; coberto por testes automatizados. | [`Kernel.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/app/Console/Kernel.php) |
| **Allowlist de esquemas OAuth & Wallet return URL** | `SocialAccountController::resolveAppReturnUrl` não normalizava `$allowed` para minúsculas e nenhum dos dois controladores rejeitava explicitamente caracteres de controlo/CRLF (`\r\n`). | Normalização `strtolower` + bloqueio de caracteres de controlo `[\r\n\t\x00-\x1f]` em ambos os controladores; destinos não autorizados (`https://evil.example`, `javascript:...`, CRLF) caem obrigatoriamente para `zyvosocial://accounts` ou `zyvosocial://wallet`. | [`SocialAccountController.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/app/Http/Controllers/Api/V1/Social/SocialAccountController.php), [`WalletController.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/app/Http/Controllers/Api/V1/Social/WalletController.php) |
| **Chave duplicada `openai` & template `.env.example`** | Corrigidos na auditoria anterior (`config/services.php` unificado + chaves em falta no `.env.example`), validados agora por teste de regressão dedicado. | Teste `test_staging_config_queue_routing_and_oauth_return_allowlist_security` adicionado. | [`ZyvoSocialApiFeatureTest.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/tests/Feature/Social/ZyvoSocialApiFeatureTest.php) |

---

## 2. Procedimento Executável de Provisionamento de Staging (Fase 2)

> **Importante:** Este sandbox não executa deploy nem altera produção. Executar os passos abaixo exclusivamente no servidor/host de **Staging** (`https://staging.zyvoerp.com`), com base de dados, storage e credenciais **100% isolados da produção**.

### 2.1 Base de Dados Exclusiva & Migrações
```bash
# 1. Criar BD dedicada (nunca apontar para a BD de produção)
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS zyvo_staging CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p -e "CREATE USER IF NOT EXISTS 'zyvo_staging'@'localhost' IDENTIFIED BY '<STRONG_STAGING_PASSWORD>'; GRANT ALL PRIVILEGES ON zyvo_staging.* TO 'zyvo_staging'@'localhost'; FLUSH PRIVILEGES;"

# 2. Executar migrações e APENAS seeders de referência necessários (evitar db:seed global em BD já populada)
php artisan migrate --force
php artisan db:seed --class=RoleSeeder --force
php artisan db:seed --class=activity_type --force
```

### 2.2 Seed Seguro de Contas de QA (Staging Apenas — sem passwords fixas)
```bash
# Comando dedicado, idempotente, bloqueado em produção, com roles Manager (não-admin) e passwords aleatórias (não impressas):
php artisan social:seed-staging-qa
```

### 2.3 Variáveis de Ambiente de Staging (`.env` — sem segredos neste doc)
- `APP_ENV=staging`, `APP_DEBUG=false`, `APP_URL=https://staging.zyvoerp.com`
- `DB_DATABASE=zyvo_staging`, `QUEUE_CONNECTION=database`, `DB_QUEUE_RETRY_AFTER=240`, `DB_LONG_QUEUE_RETRY_AFTER=960`
- `FILESYSTEM_DISK=local` *(storage privado isolado; nunca usar symlink público para média privada)*
- `MAIL_MAILER=smtp` apontado para SMTP sandbox (Mailtrap / SES sandbox / Postmark sandbox)
- `STRIPE_SECRET_KEY=sk_test_...`, `PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`, `STRIPE_WEBHOOK_SECRET=whsec_...` *(exclusivamente modo teste)*
- `ZYVO_SOCIAL_APP_DEEP_LINK_SCHEME=zyvosocial`, `ZYVO_SOCIAL_APP_OAUTH_RETURN_URL=zyvosocial://accounts`, `ZYVO_SOCIAL_ALLOWED_OAUTH_SCHEMES=zyvosocial,exp,exps`
- Callbacks HTTPS registados nos consoles de teste Google, Meta e TikTok apontando para `https://staging.zyvoerp.com/api/v1/social/oauth/{platform}/callback`

### 2.4 Workers & Scheduler (Supervisor / systemd)
```bash
# Worker curto (default: timeout 200 < retry_after 240)
php artisan queue:work database --queue=default --sleep=3 --tries=3 --timeout=200

# Worker longo (long: timeout 900 < retry_after 960 — vídeos FFmpeg & syncs)
php artisan queue:work database_long --queue=long --sleep=3 --tries=2 --timeout=900

# Cron (executar a cada minuto — dispara social:dispatch-scheduled-publications)
* * * * * cd /var/www/staging-comercial && php artisan schedule:run >> /dev/null 2>&1
```

---

## 3. Resultados de Regressão (Fase 4)

| Verificação | Tipo | Resultado |
|---|---|---|
| `pnpm -r typecheck` | Automatizado | **PASS** (0 erros) |
| `pnpm -r test` | Automatizado + mocks HTTP | **PASS** (**15/15** testes) |
| `php artisan test tests/Feature/Social tests/Feature/VideoIntelligence` | Automatizado + FFmpeg real + mocks OAuth/OpenAI/Stripe | **PASS** (**38/38** testes · **886+** asserções) |
| Rotas Social (`/api/v1/social/*` e `/social/wallet/topup/*`) | Inspeção Laravel real | **PASS** (95 rotas API + 6 rotas web tokenizadas) |
| Integrações externas ao vivo (Google, Meta, TikTok, OpenAI, DeepSeek, Stripe live, SMTP externo) | Integração externa real | **BLOCKED** *(credenciais de staging ainda não injetadas num host de staging externo)* |
