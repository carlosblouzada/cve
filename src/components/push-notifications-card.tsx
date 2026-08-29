"use client";

import { useCallback, useEffect, useState } from "react";
import type { StudyReminderDigest } from "@/lib/study-reminders";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

type PushState = "unsupported" | "blocked" | "default" | "enabled" | "loading";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export function PushNotificationsCard({
  digest,
  className,
}: {
  digest: StudyReminderDigest;
  className?: string;
}) {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [state, setState] = useState<PushState>("default");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!vapidPublicKey) {
      setState("unsupported");
      return;
    }
    if (!("Notification" in window) || !("serviceWorker" in navigator)) {
      setState("unsupported");
      return;
    }
    if (Notification.permission === "granted") {
      setState("enabled");
      return;
    }
    if (Notification.permission === "denied") {
      setState("blocked");
    }
  }, [vapidPublicKey]);

  const enablePush = useCallback(async () => {
    if (!vapidPublicKey) return;
    setState("loading");
    setMessage(null);

    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "default");
        setMessage("Permissão negada. Ative nas configurações do navegador.");
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });
      await navigator.serviceWorker.ready;

      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });

      if (!res.ok) {
        throw new Error("Falha ao salvar inscrição");
      }

      setState("enabled");
      setMessage("Lembretes ativados neste navegador.");
    } catch {
      setState("default");
      setMessage("Não foi possível ativar lembretes agora.");
    }
  }, [vapidPublicKey]);

  if (state === "unsupported" || !vapidPublicKey) {
    return null;
  }

  if (state === "enabled") {
    return (
      <div
        className={cn(
          "rounded-xl border border-[color-mix(in_srgb,var(--ok)_35%,var(--line))] bg-[var(--ok-soft)] px-3 py-2.5 text-xs leading-relaxed text-[var(--ok)]",
          className,
        )}
      >
        Lembretes do navegador ativos neste dispositivo.
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--line)] bg-[var(--ink-elevated)] px-3 py-3",
        className,
      )}
    >
      <p className="text-xs font-semibold text-[var(--text)]">
        Lembrete no navegador
      </p>
      <p className="muted mt-1 text-xs leading-relaxed">
        {digest.shouldNotifyExternally
          ? "Receba aviso se ficar sem estudar ou perto do fim da semana."
          : "Aviso quando a sequência ou o ranking precisarem de atenção."}
      </p>
      {state === "blocked" ? (
        <p className="mt-2 text-xs text-[var(--bad)]">
          Notificações bloqueadas. Libere nas configurações do site/navegador.
        </p>
      ) : (
        <Button
          variant="ghost"
          className="mt-2 h-auto w-full px-0 py-1 text-xs text-[var(--signal)] hover:bg-transparent"
          disabled={state === "loading"}
          onClick={() => void enablePush()}
        >
          {state === "loading" ? "Ativando…" : "Ativar lembretes"}
        </Button>
      )}
      {message && (
        <p className="muted mt-1 text-[10px] leading-relaxed">{message}</p>
      )}
    </div>
  );
}
