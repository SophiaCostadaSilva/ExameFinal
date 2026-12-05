# Projeto #16: Plataforma de Estudos por Flashcards (Repetição Espaçada)

- **Modalidade:** Projeto de Exame / Recuperação (Valendo 100 pontos · Prazo: 10/12/2026 23:59)
- **Estudante:** Sophia Costa da Silva
- **Turma:** 2B
- **Chave Única:** `E26-2B-AABC-BA2F-FB4B-A3FA`
- **URL_CLOUDFLARE:** `https://projeto-e26-2b-aabc-ba2f-fb4b-a3fa.pages.dev`
- **Termos de Serviço:** `https://projeto-e26-2b-aabc-ba2f-fb4b-a3fa.pages.dev/termos.html`
- **Política de Privacidade:** `https://projeto-e26-2b-aabc-ba2f-fb4b-a3fa.pages.dev/privacidade.html`

---

## Especificação do Projeto

Implemente uma ferramenta de memorização baseada em baralhos de cartões de frente e verso. A interface deve utilizar animações CSS para virar o cartão ao clique do usuário, revelando a resposta e apresentando três botões de autoavaliação: "Difícil", "Bom" e "Fácil". O login OAuth2 do Discord identifica o estudante e carrega seus baralhos pessoais.

O banco de dados Cloudflare D1 armazena os cartões e a data da próxima revisão de cada item. Quando o usuário avalia um cartão, uma Cloudflare Function aplica um algoritmo simplificado de repetição espaçada (inspirado no SuperMemo SM-2), recalculando o intervalo em dias para a próxima aparição daquele cartão e atualizando a fila de estudos diária do aluno.

---

## Como Publicar esta Subpasta no Cloudflare Pages + D1 + Discord OAuth2

1. No painel da Cloudflare (**Workers & Pages** → **Create** → **Pages** → **Connect to Git**), selecione o seu fork do repositório `Avalia2026-2`.
2. Configure os parâmetros de build apontando para esta subpasta:
   - **Root directory (Diretório raiz):** `E26-2B-AABC-BA2F-FB4B-A3FA`
   - **Build command:** *(deixe em branco — HTML/CSS/JS puro)*
   - **Build output directory:** `public`
3. Crie o banco de dados D1 e aplique a migração inicial (no terminal do laboratório usando Scoop):
   ```powershell
   cd E26-2B-AABC-BA2F-FB4B-A3FA
   npx.cmd wrangler d1 create db-e26-2b-aabc-ba2f-fb4b-a3fa
   # Copie o database_id gerado para o arquivo wrangler.jsonc e execute:
   npx.cmd wrangler d1 migrations apply DB --remote
   ```
4. **Vincule o Banco D1 ao seu Cloudflare Pages (Obrigatório para ativar env.DB):**
   - No painel da Cloudflare: acesse seu projeto Pages → **Settings** → **Functions** → **D1 database bindings**.
   - Clique em **Add binding**:
     - **Variable name:** `DB`
     - **D1 database:** selecione o banco que você criou (`db-e26-2b-aabc-ba2f-fb4b-a3fa`).
5. **Configuração do Discord OAuth2 (Obrigatório para autenticação real):**
   - Acesse o **Discord Developer Portal** (https://discord.com/developers/applications) e crie uma nova Application.
   - Na aba **OAuth2**:
     - Copie o **Client ID** e gere o **Client Secret**.
     - Em **Redirects**, adicione a URL exata do deploy:
       `https://projeto-e26-2b-aabc-ba2f-fb4b-a3fa.pages.dev/api/auth/discord/callback`
   - No painel do seu projeto no Cloudflare Pages:
     - Acesse **Settings** → **Environment variables**.
     - Adicione as variáveis de ambiente:
       - `DISCORD_CLIENT_ID`
       - `DISCORD_CLIENT_SECRET`
6. Atualize o campo **URL_CLOUDFLARE** no topo deste `README.md` com o endereço público gerado pela Cloudflare.
7. Na raiz do repositório, execute `node validar-local.mjs E26-2B-AABC-BA2F-FB4B-A3FA` para validar todos os critérios antes de fazer o commit e abrir o Pull Request.
