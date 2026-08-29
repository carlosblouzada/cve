"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, Button, Card, Input, Label } from "@/components/ui";

function getAuthRedirectUrl() {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    (typeof window !== "undefined" ? window.location.origin : "");
  return `${siteUrl}/auth/confirm?next=/dashboard`;
}

export default function CadastroPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [classCode, setClassCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPendingEmail(null);
    const supabase = createClient();

    const { data: valid, error: codeErr } = await supabase.rpc(
      "validate_class_code",
      { p_code: classCode },
    );
    if (codeErr || !valid) {
      setLoading(false);
      setError("Código da turma inválido ou inativo.");
      return;
    }

    const { data, error: signErr } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: getAuthRedirectUrl(),
      },
    });
    setLoading(false);
    if (signErr) {
      setError(signErr.message);
      return;
    }

    if (data.session) {
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setPendingEmail(email.trim());
  }

  if (pendingEmail) {
    return (
      <AuthShell>
        <Card>
          <p className="eyebrow">Quase lá</p>
          <h1 className="display mt-2 text-3xl font-bold">Confirme seu e-mail</h1>
          <p className="muted mt-3 text-sm leading-relaxed">
            Enviamos um link de confirmação para{" "}
            <strong className="text-[var(--text)]">{pendingEmail}</strong>.
            Abra o e-mail e clique em <strong className="text-[var(--text)]">Confirmar e-mail</strong>{" "}
            para ativar sua conta.
          </p>
          <p className="muted mt-2 text-sm leading-relaxed">
            Depois de confirmar, volte aqui e entre normalmente.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-[var(--signal)] px-4 py-2.5 text-sm font-semibold text-[#1a1200] shadow-[0_0_24px_var(--signal-glow)] transition hover:brightness-110"
          >
            Ir para entrar
          </Link>
        </Card>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <Card>
        <p className="eyebrow">Turma</p>
        <h1 className="display mt-2 text-3xl font-bold">Criar conta</h1>
        <p className="muted mt-1 text-sm">
          Use o código da turma informado pelo instrutor.
        </p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="name">Nome completo</Label>
            <Input
              id="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="name"
            />
          </div>
          <div>
            <Label htmlFor="email">E-mail</Label>
            <Input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>
          <div>
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <div>
            <Label htmlFor="code">Código da turma</Label>
            <Input
              id="code"
              required
              placeholder="Ex.: CVE2026"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value.toUpperCase())}
            />
          </div>
          {error && (
            <p className="text-sm text-[var(--bad)]" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Cadastrando…" : "Cadastrar"}
          </Button>
        </form>
        <p className="muted mt-4 text-center text-sm">
          Já tem conta?{" "}
          <Link href="/login" className="text-[var(--signal)] hover:underline">
            Entrar
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
