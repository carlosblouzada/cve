import { NextResponse } from "next/server";
import webpush from "web-push";
import { buildStudyReminderDigest } from "@/lib/study-reminders";
import { fetchStudyReminderContext } from "@/lib/study-reminder-data";
import { getSiteUrl } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

async function sendReminderEmail(
  to: string,
  subject: string,
  html: string,
): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM ?? "CVE Simulados <onboarding@resend.dev>";
  if (!apiKey) return false;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html }),
  });

  return res.ok;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject =
    process.env.VAPID_SUBJECT ?? `mailto:${process.env.RESEND_FROM ?? "noreply@cve.local"}`;

  if (vapidPublic && vapidPrivate) {
    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  }

  const admin = createAdminClient();
  const siteUrl = getSiteUrl();

  const { data: profiles, error: profilesErr } = await admin
    .from("profiles")
    .select("id, full_name, active")
    .eq("active", true);

  if (profilesErr) {
    return NextResponse.json({ error: profilesErr.message }, { status: 500 });
  }

  let pushSent = 0;
  let emailsSent = 0;
  let skipped = 0;

  for (const profile of profiles ?? []) {
    const ctx = await fetchStudyReminderContext(
      admin,
      profile.id,
      profile.full_name,
    );
    const digest = buildStudyReminderDigest(ctx);

    if (!digest.shouldNotifyExternally || ctx.studiedToday) {
      skipped += 1;
      continue;
    }

    const { data: subs } = await admin
      .from("push_subscriptions")
      .select("endpoint, p256dh, auth")
      .eq("user_id", profile.id);

    if (vapidPublic && vapidPrivate && subs?.length) {
      const payload = JSON.stringify({
        title: digest.pushTitle,
        body: digest.pushBody,
        url: `${siteUrl}/simulado`,
      });

      for (const sub of subs) {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload,
          );
          pushSent += 1;
        } catch (err: unknown) {
          const status = (err as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410) {
            await admin
              .from("push_subscriptions")
              .delete()
              .eq("endpoint", sub.endpoint);
          }
        }
      }
    }

    const { data: authUser } = await admin.auth.admin.getUserById(profile.id);
    const email = authUser.user?.email;
    if (email) {
      const statsHtml = digest.stats
        .slice(0, 4)
        .map(
          (s) =>
            `<li><strong>${s.label}:</strong> ${s.value}${s.hint ? ` — ${s.hint}` : ""}</li>`,
        )
        .join("");

      const sent = await sendReminderEmail(
        email,
        digest.headline,
        `<div style="font-family:sans-serif;line-height:1.5">
          <h2>${digest.headline}</h2>
          <p>${digest.subheadline}</p>
          <ul>${statsHtml}</ul>
          <p><a href="${siteUrl}/simulado">Iniciar simulado oficial</a> ·
          <a href="${siteUrl}/dashboard">Abrir painel</a></p>
          <p style="color:#666;font-size:12px">CVE Simulados — Condutor de Veículo de Emergência</p>
        </div>`,
      );
      if (sent) emailsSent += 1;
    }
  }

  return NextResponse.json({
    ok: true,
    pushSent,
    emailsSent,
    skipped,
    profiles: profiles?.length ?? 0,
  });
}
