import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getIP, isRateLimited, trackLimiter } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

// Only these funnel steps are stored, so the table can't be filled with junk.
const EVENTS = [
  "crear_view",
  "quick_text_focus",
  "quick_expand",
  "generate_click",
  "cv_generated",
  "email_saved",
  "pdf_download",
  "pago_view",
  "checkout_start",
] as const;

const schema = z.object({
  event: z.enum(EVENTS),
  props: z.record(z.string(), z.union([z.string().max(100), z.number(), z.boolean()])).optional(),
  sid:   z.string().max(40),
  utm:   z.string().max(60).nullable().optional(),
  path:  z.string().max(200).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const { blocked } = await isRateLimited(trackLimiter, getIP(req));
    if (blocked) return new NextResponse(null, { status: 204 });

    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) return new NextResponse(null, { status: 204 });
    const { event, props, sid, utm, path } = parsed.data;

    // If the table doesn't exist yet, the insert just fails quietly.
    await supabaseAdmin.from("funnel_events").insert({
      event,
      props: props ?? {},
      session_id: sid,
      utm_source: utm ?? null,
      path: path ?? null,
    });
  } catch { /* analytics must never error the client */ }
  return new NextResponse(null, { status: 204 });
}
