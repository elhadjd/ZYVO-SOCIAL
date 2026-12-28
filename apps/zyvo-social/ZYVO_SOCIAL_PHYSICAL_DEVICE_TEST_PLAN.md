# ZYVO SOCIAL — PHYSICAL DEVICE TEST PLAN (iOS & ANDROID)

**Data:** 28 de Dezembro de 2026  
**Objetivo:** Roteiro executável de QA em telemóveis físicos (iOS e Android) contra o ambiente de **Staging controlado**, sem dados de produção e sem publicações públicas não autorizadas.

---

## 1. Dispositivos Alvo

| Perfil | Dispositivo de Referência | Verificações Específicas |
|---|---|---|
| **iOS Pequeno** | iPhone SE (2ª/3ª geração, 375×667) | Sem corte horizontal em chips/botões, teclado não tapa CTAs. |
| **iOS Padrão** | iPhone 14 / 15 / 16 (390×844) | Safe-area superior (Dynamic Island/Notch) e Home Indicator sob a dock flutuante. |
| **iOS Grande** | iPhone 15 / 16 Pro Max (430×932) | Proporção de cartões, previews multi-plataforma e scroll suave. |
| **Android Padrão** | Pixel / Samsung (360×800–412×915) | Barra de gestos / 3 botões sob a dock, `Switch` com manípulo branco, permissões de galeria/câmara. |
| **Android Acessibilidade** | Android com Tamanho de Fonte em **130%–150%** | Dock inferior sem corte (`tabBarAllowFontScaling: false`), cartões e textos legíveis com `maxFontSizeMultiplier`. |

---

## 2. Instalação e Preparação de Contas de Staging

### 2.1 Instalação da App
- **Android:** Instalar o `app-debug.apk` (ou build `preview` via EAS) num telemóvel físico com USB debugging ou link interno EAS. Confirmar que o servidor aponta para `EXPO_PUBLIC_API_BASE_URL` de staging.
- **iOS:** Instalar via Xcode (`npx expo run:ios --device`) ou TestFlight/EAS `preview`.

### 2.2 Contas de Teste Isoladas (Staging)
1. **Utilizador A (Single Company — Física + Online):** Proprietário de *QA Studio Física* com 3 produtos reais de teste (com imagens) e `200 créditos IA`.
2. **Utilizador B (Multi-Company):** Acesso a *QA Studio Física* e *QA Loja 100% Online* (flag `100% online` ativa).
3. **Utilizador C (Novo Negócio):** Email novo sem empresa registada no Comercial.
4. **Utilizador D (Sem Créditos):** Empresa com `0 créditos IA` para validar bloqueio `402` e recarga Stripe teste.

---

## 3. Cenários de Teste Obrigatórios

| ID | Área | Passos no Dispositivo Físico | Resultado Esperado |
|---|---|---|---|
| **T01** | **OTP, Autofill & Colagem** | Inserir email do Utilizador C → abrir email de staging → usar sugestão de autofill do teclado iOS/Android e testar também colar 6 dígitos completos. Testar código errado (3×) e aguardar cooldown de reenvio. | Autofill/colagem preenche os 6 campos automaticamente; mensagem de erro clara em código inválido; resposta inicial idêntica para emails novos e existentes (anti-enumeração). |
| **T02** | **Onboarding & Multi-Empresa** | 1) Login com Utilizador B (multi-empresa) → escolher empresa.<br>2) Login com Utilizador C → concluir criação de empresa, autocomplete de morada Google Maps e rascunho de perfil Marketplace. | Utilizador B seleciona empresa sem erro; Utilizador C cria empresa de forma idempotente, morada exata via Google Places e perfil Marketplace em rascunho até ativação explícita. |
| **T03** | **Sessão & Keychain/Keystore** | Fechar a app completamente (swipe kill) → reabrir. Em seguida fazer Logout em Definições e voltar a autenticar. | Sessão persiste após reinício via `expo-secure-store`; após logout redireciona para `/welcome` sem vazar dados anteriores. |
| **T04** | **Safe Areas, Font Scaling & Switches** | Percorrer todas as 5 abas nos 5 perfis de dispositivo; abrir `Identidade da Marca` e alternar `Empresa 100% online`. Ativar fonte 140% no Android. | Dock flutuante nunca sobrepõe Home Indicator / barra Android; rótulos da dock não cortam; `Switch` mostra manípulo branco limpo sobre pista roxa; teclado nunca tapa campos. |
| **T05** | **Câmara & Galeria (Permissões)** | Abrir Biblioteca / Estúdio IA / Estúdio de Vídeo → conceder permissão de câmara e galeria → carregar foto e vídeo curto (MP4/MOV). | Pedidos de permissão nativos exibem descrições corretas; upload conclui com progresso real e pré-visualização sem URL pública exposta. |
| **T06** | **OAuth Social & Deep Link `zyvosocial://accounts`** | Em `Contas Sociais`, ligar conta de teste Google Business Profile, Facebook Page (+ Instagram Professional ligado) e TikTok Sandbox. | Browser nativo (`ASWebAuthenticationSession` / Chrome Custom Tabs) abre fluxo OAuth, conclui e retorna automaticamente para `zyvosocial://accounts?oauth=success`; contas descobertas aparecem com estado real. |
| **T07** | **Criação IA, Produto & Preenchimento de Campo** | 1) Escolher produto com imagens → selecionar imagens → gerar carrossel/post.<br>2) Em `Identidade da Marca` (Empresa 100% Online), tocar em `Preencher com IA`. | IA respeita idioma definido pelo utilizador; botão mostra `"A gerar..."`; conteúdo da empresa 100% online nunca inclui endereço físico nem metadados internos de configuração. |
| **T08** | **Vídeo IA (3 Passos)** | Carregar vídeo de teste no `Estúdio de Vídeo IA` → ver estimativa de créditos → analisar e renderizar versão 9:16. | Estimativa apresentada antes da execução; worker `long` processa via FFmpeg; vídeo final reproduz corretamente no dispositivo. |
| **T09** | **Stripe Teste & Deep Link `zyvosocial://wallet?topup=success`** | Com Utilizador D (`0 créditos`), tentar gerar conteúdo IA (`402`) → tocar em `Carregar Créditos IA` → concluir pagamento com cartão de teste Stripe `4242 4242 4242 4242`. | Resposta `402` não bloqueia o resto da app; browser abre página tokenizada de preços; após pagamento regressa diretamente a `zyvosocial://wallet?topup=success` e o saldo atualiza. |
| **T10** | **Agendamento & Previews Multi-Destino** | Selecionar múltiplos destinos de teste → revisar previews individuais (IG/FB/GBP/TikTok) → escolher preset de agendamento (`Hoje 18:00` ou data futura). | Conteúdo adaptado por plataforma; publicação aparece na Agenda Editorial como `Agendado` com ícone correto (`IG`, `f`, `G`, `♪`). **Não publicar para contas reais públicas.** |

---

## 4. Checklist de Recolha de Evidências

Para cada cenário `T01–T10`, registar numa pasta de QA de staging:
- [ ] Captura de ecrã (ou gravação curta de ecrã) em **iOS** e **Android**.
- [ ] Modelo exato do dispositivo, versão do SO e build (commit hash / EAS build ID).
- [ ] Registo de sucesso ou falha com mensagem de erro exata e timestamp UTC (para cruzar com `storage/logs/laravel.log`).
- [ ] Confirmação de que o saldo de créditos na Carteira do Comercial corresponde exatamente aos movimentos na app.

---

## 5. Limitações Conhecidas Antes da Execução Física

1. **Publicação externa em plataformas:** Depende de aprovação de scopes de produção (Meta App Review, Google Business Profile API access, TikTok Content Posting API). Em staging validar exclusivamente com contas de teste/administrador e modo sandbox.
2. **Android `userInterfaceStyle` automático:** Recomenda-se adicionar `expo-system-ui` antes do release final de loja para eliminar o aviso observado no `expo prebuild` sobre a cor da janela raiz em modo claro/escuro.
3. **Sem binário gerado no VM Linux:** O debug APK e o build iOS precisam ser gerados em máquina com acesso Maven/NDK (Android) e macOS/Xcode (iOS), ou via **EAS Build** (`preview` profile).
