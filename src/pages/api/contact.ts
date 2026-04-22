import type { APIRoute } from "astro";
import { serviceClient } from "../../lib/supabase";
import { sendContactAck } from "../../lib/email";
import { hitOrReject } from "../../lib/rate-limit";
import { clampLen } from "../../lib/sanitize";

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const { ok: rlOk, retryAfterSec } = hitOrReject(ip);
  if (!rlOk) {
    return new Response(JSON.stringify({ error: "Too many requests" }), {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec), "Content-Type": "application/json" },
    });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), { status: 400 });
  }

  // Honeypot check
  if (body.website) {
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }
  // Timing check
  if (Date.now() - Number(body.renderedAt || 0) < 3000) {
    return new Response(JSON.stringify({ error: "Submitted too fast" }), { status: 400 });
  }

  const name = clampLen(String(body.name ?? "").trim(), 100);
  const email = String(body.email ?? "").trim().toLowerCase();
  const subject = clampLen(String(body.subject ?? "").trim(), 200);
  const message = clampLen(String(body.message ?? "").trim(), 2000);

  if (!name || !email || !message) {
    return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return new Response(JSON.stringify({ error: "Invalid email" }), { status: 400 });
  }

  const sb = serviceClient();
  if (sb) {
    await sb.from("contact_messages").insert({ name, email, subject, message });
  }

  // Fire-and-forget ack email
  sendContactAck({ to: email, name }).catch(console.error);

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
};
