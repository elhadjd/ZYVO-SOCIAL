# ZYVO SOCIAL — GITHUB PUSH REPORT

**Data:** 28 de Dezembro de 2026  
**Política Executada:** Commits organizados e descritivos, sem force push, sem sobrescrever histórico remoto, zero segredos/tokens/certificados/`.env` incluídos.

---

## 1. Repositório Backend — `elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT`

| Campo | Valor Verificado |
|---|---|
| **Remote** | `https://github.com/elhadjd/SISGESC-COMERCIAL-NEW_LAYOUT.git` |
| **Branch** | `develop` |
| **Commit Anterior** | `11cfae7291` |
| **Novo Commit Publicado** | `5a2ef063ffabafb32e495aedf92025906ee6049e` (`5a2ef063ff`) |
| **Mensagem** | `feat(zyvo-social): harden staging config, long-queue video routing, OAuth allowlist, and staging-only QA seeder` |
| **Confirmação Remota (`git ls-remote`)** | `5a2ef063ffabafb32e495aedf92025906ee6049e refs/heads/develop` |
| **Ficheiros Alterados/Adicionados** | `.env.example`, `config/services.php`, `app/Http/Controllers/Api/V1/Social/SocialAccountController.php`, `app/Http/Controllers/Api/V1/Social/WalletController.php`, `app/Jobs/VideoIntelligence/ProcessVideoIntelligenceJob.php`, `app/Console/Commands/Social/SeedStagingQaCommand.php`, `tests/Feature/Social/ZyvoSocialApiFeatureTest.php`, `tests/Feature/Social/ZyvoSocialStagingQaSeederTest.php` |
| **Regressão Backend** | **40/40 testes a passar** (`tests/Feature/Social` + `tests/Feature/VideoIntelligence`, 910 asserções) |

---

## 2. Repositório Mobile — `elhadjd/ZYVO-SOCIAL`

| Campo | Valor Verificado |
|---|---|
| **Remote** | `https://github.com/elhadjd/ZYVO-SOCIAL.git` |
| **Branch** | `develop` |
| **Commit Anterior** | `c6f16a1` |
| **Commit 1 (Código & Perfis EAS)** | `9308f36` — `feat(zyvo-social): complete UX simplification, visual polish, native safe-area fixes, and staging/production EAS profiles` |
| **Commit 2 (Relatórios & Galerias)** | `e474a2e5da17cf3c267a85ab79c4933bb57c3646` (`e474a2e`) — `docs(zyvo-social): add UX audit, visual review, native QA, and staging readiness reports` |
| **Commit 3 (Relatórios Finais de Lançamento)** | Publicado imediatamente após a criação destes 5 relatórios (ver SHA atualizado na resposta final). |
| **Regressão Mobile** | `pnpm -r typecheck` (0 erros) · `pnpm -r test` (**15/15 testes a passar**) |

---

## 3. Verificação de Segurança do Push
- Nenhum ficheiro `.env`, keystore (`.jks`), certificado (`.p8`/`.p12`), token ou segredo foi adicionado ao Git.
- Nenhum `--force` foi utilizado.
