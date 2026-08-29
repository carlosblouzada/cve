"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function ShareResultButton({
  title,
  text,
  url,
}: {
  title: string;
  text: string;
  url: string;
}) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // usuário cancelou ou share indisponível
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copie o link:", url);
    }
  }

  return (
    <Button type="button" variant="secondary" onClick={share}>
      {copied ? "Link copiado!" : "Compartilhar resultado"}
    </Button>
  );
}
