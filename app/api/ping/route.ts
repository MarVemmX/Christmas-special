import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { sendKeepAlivePingEmail } from "@/lib/mailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Computes 1-based UTC day of year (1..366).
 */
function getUtcDayOfYear(date: Date): number {
  const startOfYearUtc = Date.UTC(date.getUTCFullYear(), 0, 0);
  const todayUtc = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  );
  return Math.floor((todayUtc - startOfYearUtc) / 86_400_000);
}

export async function GET(request: NextRequest) {
  try {
    // 1. Optional CRON_SECRET Bearer token verification
    const cronSecret = process.env.CRON_SECRET?.trim();
    if (cronSecret && cronSecret !== "optional_random_secret_string") {
      const authHeader = request.headers.get("authorization");
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json(
          { ok: false, error: "Unauthorized cron request." },
          { status: 401 }
        );
      }
    }

    // 2. Lightweight head-only count query to keep free-tier Supabase database active
    const supabase = getSupabaseServerClient();
    const { count, error } = await supabase
      .from("gift_responses")
      .select("*", { count: "exact", head: true });

    if (error) {
      console.error("[GET /api/ping] Supabase keep-alive query failed:", error);
      return NextResponse.json(
        { ok: false, error: "Supabase keep-alive query failed." },
        { status: 500 }
      );
    }

    const totalResponses = count ?? 0;
    const now = new Date();
    const timestamp = now.toISOString();
    const dayOfYear = getUtcDayOfYear(now);

    // 3. Every 5th day of the year, send active confirmation email via Gmail Nodemailer
    let emailed = false;
    if (dayOfYear % 5 === 0) {
      await sendKeepAlivePingEmail({
        totalResponses,
        timestamp,
        dayOfYear,
      });
      emailed = true;
    }

    return NextResponse.json({
      ok: true,
      emailed,
      totalResponses,
      timestamp,
    });
  } catch (error) {
    console.error("[GET /api/ping] Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Unexpected keep-alive ping failure.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
