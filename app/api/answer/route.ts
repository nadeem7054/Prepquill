import { NextResponse } from "next/server";
import { getSupabaseServer, getSupabaseUserClient } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (
      typeof body.sessionId !== "string" ||
      typeof body.question !== "string" ||
      typeof body.answer !== "string" ||
      typeof body.score !== "number" ||
      !Number.isInteger(body.turnIndex) ||
      body.turnIndex < 0
    ) {
      return NextResponse.json({ error: "Invalid answer payload" }, { status: 400 });
    }
    const supabase = getSupabaseServer();
    if (!supabase) return NextResponse.json({ saved: false });

    const accessToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!accessToken) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const { data: auth, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !auth.user) {
      console.error("Supabase answer auth error:", authError?.message ?? "No authenticated user");
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const userSupabase = getSupabaseUserClient(accessToken);
    if (!userSupabase) {
      return NextResponse.json({ error: "Supabase public key is not configured" }, { status: 500 });
    }

    const { error } = await userSupabase.from("answers").upsert(
      {
        session_id: body.sessionId,
        user_id: auth.user.id,
        question: body.question,
        user_answer: body.answer,
        score: body.score,
        feedback: body.feedback,
        topic: body.topic ?? null,
      },
      { onConflict: "session_id,question" }
    );

    if (error) {
      console.error("Supabase answer save error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: chat, error: chatError } = await userSupabase
      .from("chats")
      .select("id")
      .eq("session_id", body.sessionId)
      .eq("user_id", auth.user.id)
      .maybeSingle();
    if (chatError) {
      console.error("Supabase chat lookup error:", chatError.message);
      return NextResponse.json({ error: chatError.message }, { status: 500 });
    }
    if (!chat) {
      return NextResponse.json({ error: "Conversation record is missing; apply the latest database schema." }, { status: 409 });
    }

    const { error: messageError } = await userSupabase.from("messages").upsert(
      [
        {
          chat_id: chat.id,
          user_id: auth.user.id,
          role: "assistant",
          content: body.question,
          turn_index: body.turnIndex,
          metadata: { topic: body.topic ?? null },
        },
        {
          chat_id: chat.id,
          user_id: auth.user.id,
          role: "user",
          content: body.answer,
          turn_index: body.turnIndex,
          metadata: { score: body.score, feedback: body.feedback ?? {} },
        },
      ],
      { onConflict: "chat_id,turn_index,role" }
    );
    if (messageError) {
      console.error("Supabase conversation message save error:", messageError.message);
      return NextResponse.json({ error: messageError.message }, { status: 500 });
    }
    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Answer save error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Answer save failed" }, { status: 500 });
  }
}
