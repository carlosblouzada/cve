"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { AuthShell, Button, Card, Input, Label } from "@/components/ui";

export default function CadastroPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [classCode, setClassCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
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

    const { error: signErr } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName.trim() },
      },
    });
    setLoading(false);
    if (signErr) {
      setError(signErr.message);
      return;
    }
    router.push("/dashboard");
    router.refresh();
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
