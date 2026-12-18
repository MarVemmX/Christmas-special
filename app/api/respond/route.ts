import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { sendGiftReplyEmail } from "@/lib/mailer";
import { MEMORIES_2026 } from "@/data/memories";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_MONTH_NAMES = new Set(MEMORIES_2026.map((m) => m.monthName));

interface RespondRequestBody {
  senderName?: unknown;
  favoriteMonth?: unknown;
  message?: unknown;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as RespondRequestBody | null;

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { ok: false, error: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!rawMessage) {
      return NextResponse.json(
        { ok: false, error: "Please enter a message before submitting." },
        { status: 400 }
      );
    }

    if (rawMessage.length > 2000) {
      return NextResponse.json(
        { ok: false, error: "Message is too long (maximum 2,000 characters)." },
        { status: 400 }
      );
    }

    const rawSender =
      typeof body.senderName === "string" && body.senderName.trim()
        ? body.senderName.trim().slice(0, 100)
        : "Guest";

    const rawFavoriteMonth =
      typeof body.favoriteMonth === "string" && body.favoriteMonth.trim()
        ? body.favoriteMonth.trim()
        : null;

    if (rawFavoriteMonth && !VALID_MONTH_NAMES.has(rawFavoriteMonth)) {
      return NextResponse.json(
        { ok: false, error: "Invalid favorite month selection." },
        { status: 400 }
      );
    }

    const createdAt = new Date().toISOString();

    // 1. Persist reply in Supabase (`gift_responses`)
    const supabase = getSupabaseServerClient();
    const { error: insertError } = await supabase.from("gift_responses").insert({
      sender_name: rawSender,
      message: rawMessage,
      favorite_month: rawFavoriteMonth,
    });

    if (insertError) {
      console.error("[POST /api/respond] Supabase insert failed:", insertError);
      return NextResponse.json(
        {
          ok: false,
          error: "Unable to save your note right now. Please try again in a moment.",
        },
        { status: 500 }
      );
    }

    // 2. Dispatch Gmail notification via Nodemailer
    await sendGiftReplyEmail({
      senderName: rawSender,
      favoriteMonth: rawFavoriteMonth,
      message: rawMessage,
      createdAt,
    });

    return NextResponse.json({
      ok: true,
      timestamp: createdAt,
    });
  } catch (error) {
    console.error("[POST /api/respond] Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "An unexpected server error occurred.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
