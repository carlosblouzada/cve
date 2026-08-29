# CVE Simulados — Condutor de Veículo de Emergência

Plataforma web de treino com banco de questões, simulados de **30 questões** (apto com **≥ 21** acertos), cadastro com **código da turma**, painel admin e **ranking semanal** em tempo real.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Supabase (Auth, Postgres, Realtime)

## Configuração local

1. Copie `.env.example` para `.env.local` e preencha:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. Instale e rode:

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

> **Nota (Linux):** se a pasta do projeto tiver acentos no caminho (ex.: `Área de trabalho`), o Next.js 16 pode falhar ao iniciar. O script `npm run dev` detecta isso e usa automaticamente uma cópia em `/home/usuario/cve-run`. Para evitar isso, abra o projeto em um caminho só com ASCII (ex.: `/home/usuario/cve-app`).

## Produção

- App: [https://cve-simulados.vercel.app](https://cve-simulados.vercel.app)
- No Supabase → **Authentication → URL Configuration**, adicione:
  - Site URL: `https://cve-simulados.vercel.app`
  - Redirect URLs: `https://cve-simulados.vercel.app/**` e `http://localhost:3000/**`

## Código da turma (padrão)

`CVE2026` — já inserido no banco. Gere/revogue outros em **Admin → Códigos**.

## Conta admin

1. Cadastre-se normalmente no app (com o código da turma).
2. No SQL Editor do Supabase, promova:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'seu@email.com');
```

3. **Confirmação de e-mail (opcional):** para exigir confirmação por e-mail, ative **Confirm email** em **Authentication → Providers → Email** e atualize o template **Confirm signup** no Supabase:

```html
<h2>Confirme seu e-mail — CVE Simulados</h2>
<p>Olá! Clique no botão abaixo para confirmar seu cadastro e começar a treinar.</p>
<p>
  <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard">
    Confirmar e-mail
  </a>
</p>
<p>Se você não se cadastrou, ignore esta mensagem.</p>
```

O app já possui a rota `/auth/confirm` para concluir a verificação e redirecionar ao painel.

Para turmas fechadas, você pode **desativar Confirm email** e o aluno entra direto após o cadastro (comportamento atual recomendado em curso presencial).

## Lembretes e notificações

O app usa **três camadas** para o aluno não esquecer o simulado (web, sem app nativo):

### 1. Painel personalizado (sempre ativo)

No **dashboard**, o bloco **“Seu plano de estudo”** monta um resumo com:

- sequência de estudo e risco de perder hoje
- simulados da semana e posição no ranking
- patente mensal e quantos simulados faltam
- rival semanal/mensal, último resultado e dias até fechar a semana (domingo)

As mensagens mudam conforme o desempenho de cada aluno.

### 2. Notificação no navegador (Web Push — opcional)

No painel, o aluno pode clicar em **“Ativar lembretes”**. Funciona em Chrome/Edge/Firefox (desktop e Android). No iPhone só com o site instalado na tela inicial (PWA).

Configure na Vercel (Settings → Environment Variables):

```bash
npx web-push generate-vapid-keys
```

| Variável | Uso |
|----------|-----|
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Chave pública (client) |
| `VAPID_PRIVATE_KEY` | Chave privada (servidor) |
| `VAPID_SUBJECT` | `mailto:seu@email.com` |

Aplique a migration `010_push_subscriptions.sql` no Supabase.

### 3. E-mail automático + cron (opcional)

Com [Resend](https://resend.com) e cron na Vercel, o app envia lembrete **2× ao dia** (10h e 19h, horário de Brasília) para alunos que:

- ainda **não estudaram hoje**, e
- estão com sequência em risco, sem simulado na semana, ou no **último dia do ranking**

| Variável | Uso |
|----------|-----|
| `CRON_SECRET` | Token do cron (`Authorization: Bearer …`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Leitura de perfis/e-mails (só servidor) |
| `RESEND_API_KEY` | Envio de e-mail |
| `RESEND_FROM` | Remetente verificado no Resend |

O agendamento está em `vercel.json`. Teste manual:

```bash
curl -H "Authorization: Bearer SEU_CRON_SECRET" \
  https://cve-simulados.vercel.app/api/cron/study-reminders
```

### Setup automático (um comando)

Quase tudo é automatizado. Você só precisa da **service role** do Supabase (segredo — não dá para o agente inventar):

1. Supabase → **Project Settings → API → service_role** (Reveal → copiar)
2. No terminal, na pasta do projeto:

```bash
SUPABASE_SERVICE_ROLE_KEY=sua_service_role_aqui npm run setup:reminders
```

O script gera **VAPID keys** e **CRON_SECRET**, atualiza `.env.local`, aplica a migration `010_push_subscriptions`, envia variáveis à Vercel e faz **deploy de produção**.

E-mail opcional (Resend):

```bash
SUPABASE_SERVICE_ROLE_KEY=... RESEND_API_KEY=re_... npm run setup:reminders
```

Sem `RESEND_API_KEY`, funcionam **painel personalizado + Web Push**; só o e-mail fica desligado.

## Fluxo do aluno

Cadastro (código) → Login → **Simulado oficial** (30 q., ranking) ou **Treino por categoria** (10–30 q. de um tema, sem pontos) → Resultado / Histórico

## Gamificação

- Pontos da tentativa = acertos + **5** se apto (**somente simulado oficial**)
- Treinos por tema **não** entram no ranking nem geram pontos
- Ranking semanal (segunda–domingo, America/Sao_Paulo)
- Campeão de cada semana fica registrado ao encerrar (histórico em `/ranking`)
- Atualização via Realtime ao inserir novas tentativas

## Admin

- Questões (CRUD / ativar)
- Códigos da turma
- Ativar/desativar alunos

## Banco de questões

- **150 questões ativas** (legislação, direção defensiva, primeiros socorros, relacionamento)
- Cada simulado sorteia **30 questões diferentes** sempre que possível
- O sistema **evita repetir** questões dos **2 últimos simulados** (ou **3**, com banco ≥ 120 questões)
- Admin pode incluir mais questões em **Admin → Questões**

Arquivos de seed: `supabase/seed_questions.sql`, `supabase/seed_questions_batch2.sql`

## Projeto Supabase

- Nome: **CVE Simulados**
- Região: `sa-east-1`
