import Link from "next/link";
import { AuthShell, Card } from "@/components/ui";

export default function AuthErrorPage() {
  return (
    <AuthShell>
      <Card>
        <p className="eyebrow">Confirmação</p>
        <h1 className="display mt-2 text-3xl font-bold">Link inválido ou expirado</h1>
        <p className="muted mt-3 text-sm leading-relaxed">
          Não foi possível confirmar seu e-mail. O link pode ter expirado, já ter
          sido usado ou ter sido aberto automaticamente pelo seu provedor de e-mail.
        </p>
        <p className="muted mt-2 text-sm leading-relaxed">
          Tente entrar com sua conta. Se ainda não confirmou o e-mail, cadastre-se
          novamente ou peça um novo link ao instrutor.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--signal)] px-4 py-2.5 text-sm font-semibold text-[#1a1200] shadow-[0_0_24px_var(--signal-glow)] transition hover:brightness-110 sm:flex-1"
          >
            Ir para entrar
          </Link>
          <Link
            href="/cadastro"
            className="inline-flex w-full items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--ink-elevated)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[color-mix(in_srgb,var(--signal)_40%,var(--line))] sm:flex-1"
          >
            Criar conta
          </Link>
        </div>
      </Card>
    </AuthShell>
  );
}
