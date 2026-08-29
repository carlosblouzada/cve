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

3. Em **Authentication → Providers → Email**, desative **Confirm email** para a turma entrar sem confirmação por e-mail (recomendado em curso fechado).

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
