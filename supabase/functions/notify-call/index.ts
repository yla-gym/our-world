import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const vapidPublic = Deno.env.get("VAPID_PUBLIC_KEY") || Deno.env.get("VAPID_PUBLIC")!;
    const vapidPrivate = Deno.env.get("VAPID_PRIVATE_KEY") || Deno.env.get("VAPID_PRIVATE")!;
    const vapidSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:nabil1shlala@gmail.com";

    webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

    const authHeader = req.headers.get("Authorization") ?? "";
    const sbAdmin = createClient(supabaseUrl, serviceRoleKey);
    const { data: authData, error: authErr } = await sbAdmin.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authErr || !authData.user) {
      return new Response(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { callType = "audio", callerName = "نورا", targetUserId = null } = await req
      .json()
      .catch(() => ({}));
    const senderId = authData.user.id;

    let query = sbAdmin
      .from("push_subscriptions")
      .select("id, endpoint, p256dh, auth, user_id");

    if (targetUserId && targetUserId !== senderId) {
      query = query.eq("user_id", targetUserId);
    } else {
      query = query.neq("user_id", senderId);
    }

    const { data: subs, error: subErr } = await query;
    if (subErr) throw subErr;

    const payload = JSON.stringify({
      type: "call",
      sticky: true,
      tag: "ow-call",
      title: callType === "video" ? `${callerName} بترن فيديو 🎥` : `${callerName} بترن عليك 📞`,
      body: callType === "video" ? "مكالمة فيديو واردة" : "مكالمة صوتية واردة",
      url: `call.html?role=callee&type=${callType === "video" ? "video" : "audio"}`,
    });

    let sent = 0;
    let failed = 0;
    const errors: Array<{ id: unknown; statusCode?: number; message: string }> = [];

    for (const s of subs || []) {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.p256dh, auth: s.auth },
          },
          payload,
          {
            TTL: 60,
            urgency: "high",
            topic: "ow-call",
          }
        );
        sent++;
      } catch (err: any) {
        failed++;
        const statusCode = err?.statusCode;
        if (errors.length < 5) {
          errors.push({
            id: s.id,
            statusCode,
            message: err?.body || err?.message || String(err),
          });
        }
        if (statusCode === 404 || statusCode === 410) {
          await sbAdmin.from("push_subscriptions").delete().eq("id", s.id);
        }
      }
    }

    return new Response(
      JSON.stringify({
        ok: true,
        targets: (subs || []).length,
        sent,
        failed,
        errors,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
