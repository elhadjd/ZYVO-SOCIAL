# ZYVO SOCIAL — STAGING SECURITY CHECK

**Data:** 28 de Dezembro de 2026  
**Classificação Geral da Etapa 1 (Segurança do Provisionamento):** `READY`  
**Classificação Geral da Etapa 2 (Verificação Real de `staging.zyvoerp.com`):** `PARTIALLY READY`

---

## 1. Auditoria de Segurança do Provisionamento de QA

### 1.1 Revisão dos Seeders Existentes (`DatabaseSeeder.php`)
- `DatabaseSeeder.php` invoca **42 seeders** (incluindo `PlanSeeder`, `LicenseSeeder`, `MigrateLegacyLicenseToSubscriptionSeeder`, `AssignAllAppsLicenseSeeder`, `UserPosAccessSeeder`).
- **Decisão de segurança:** **Não** recomendar `php artisan db:seed` global numa base de dados de staging já inicializada. Executar apenas os seeders de referência estritamente necessários (`RoleSeeder`, `activity_type`) em bases novas, e usar o novo comando dedicado para dados de QA.

### 1.2 Comando Dedicado e Seguro: `php artisan social:seed-staging-qa`
Implementado em [`SeedStagingQaCommand.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/app/Console/Commands/Social/SeedStagingQaCommand.php) e validado por [`ZyvoSocialStagingQaSeederTest.php`](file:///home/antigravity/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT/tests/Feature/Social/ZyvoSocialStagingQaSeederTest.php):

| Controlo de Segurança | Implementação Verificada |
|---|---|
| **Kill-switch anti-produção (3 camadas)** | Recusa execução (exit code `FAILURE`) se: (1) `APP_ENV` for `production` ou fora de `{staging, local, testing}`; (2) `APP_URL` apontar para `app.zyvoerp.com` ou host `*prod.*`; (3) `DB_DATABASE` for uma BD protegida (`zyvo_app`, `sigesc_prod`, `production`, `zyvo_prod`). |
| **Zero passwords fixas ou previsíveis** | Gera passwords aleatórias criptográficas de 32 caracteres (`Str::password(32)`) por utilizador, guardadas apenas em hash bcrypt. |
| **Zero fuga de segredos em logs/relatórios** | Nenhuma password, token ou segredo é impresso em stdout ou relatórios. O login recomendado em QA é via **Email OTP**. Exportação opcional (`--export-credentials-file`) grava apenas em `storage/app/private/zyvo-social-staging-qa-credentials.json` com permissão `chmod 0600`. |
| **Princípio do menor privilégio** | Atribui o role de negócio `Manager` (`role_id = 3` em `RoleSeeder`), nunca `Admin` global nem super-admin da plataforma. |
| **Identificadores sem colisão (RFC 2606)** | Domínio reservado `@qa-staging.zyvo.example`, NIFs prefixados `STGQA-990001`..`9900003` e referências `9900001`..`9900003`. |
| **Idempotência transacional** | Execuções repetidas via `DB::transaction` + `firstOrCreate`/`updateOrCreate` não duplicam empresas, armazéns, utilizadores nem perfis de marca. |

---

## 2. Verificação Real de `staging.zyvoerp.com` (Leitura Segura, Sem Mutação)

| Verificação | Resultado Observado | Estado |
|---|---|---|
| **Resolução DNS** | `getent hosts staging.zyvoerp.com` → `15.204.233.130` | **Verificado (`PASS`)** |
| **HTTPS / TLS válido** | `HTTP/2 302` em `https://staging.zyvoerp.com` (`location: https://staging.zyvoerp.com/auth/login`) | **Verificado (`PASS`)** |
| **Servidor esperado** | `server: nginx/1.28.3 (Ubuntu)` com cookies `XSRF-TOKEN` / `zyvo_session` | **Verificado (`PASS`)** |
| **API ZYVO Social v1 publicada** | `GET https://staging.zyvoerp.com/api/v1/social/auth/me` → `HTTP/2 401` (`{"success":false,"message":"Unauthenticated.","code":"unauthenticated"}`) | **Verificado (`PASS`)** |
| **BD exclusiva sem dados de clientes reais** | Não verificável externamente sem acesso SSH/servidor a `15.204.233.130` | **Pendente no host de staging (`BLOCKED`)** |
| **Migrações aplicadas na íntegra** | Não verificável externamente sem acesso ao host | **Pendente no host de staging (`BLOCKED`)** |
| **Workers `default` e `long` ativos** | Não verificável externamente sem acesso ao host | **Pendente no host de staging (`BLOCKED`)** |
| **Scheduler (`schedule:run`) ativo** | Não verificável externamente sem acesso ao host | **Pendente no host de staging (`BLOCKED`)** |
| **SMTP sandbox configurado** | Não verificável externamente sem acesso ao host | **Pendente no host de staging (`BLOCKED`)** |

### Comandos de Verificação Direta no Servidor `staging.zyvoerp.com` (Operador)
```bash
# 1. Confirmar ambiente, BD isolada e estado das migrações
php artisan env
php artisan migrate:status | tail -n 20

# 2. Confirmar workers default + long e cron do scheduler
ps aux | grep -E "queue:work|schedule:run"
crontab -l | grep schedule:run

# 3. Semear contas QA isoladas (idempotente, sem passwords fixas)
php artisan social:seed-staging-qa
```
