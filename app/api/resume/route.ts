import { NextResponse } from "next/server";
import { getSupabaseServer, getSupabaseUserClient } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const supabase = getSupabaseServer();
    if (!supabase) return NextResponse.json({ session: null });
    const accessToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!accessToken) return NextResponse.json({ session: null });
    const { data: auth, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !auth.user) return NextResponse.json({ session: null });
    const userSupabase = getSupabaseUserClient(accessToken);
    if (!userSupabase) {
      return NextResponse.json({ error: "Supabase public key is not configured" }, { status: 500 });
    }

    const { data: session, error } = await userSupabase
      .from("sessions")
      .select("id, role, level, status, current_index, updated_at")
      .eq("user_id", auth.user.id)
      .eq("status", "in_progress")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Supabase resume load error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    let answers: unknown[] = [];
    if (session?.id) {
      const { data, error: answerError } = await userSupabase
        .from("answers")
        .select("question,user_answer,score,feedback,topic")
        .eq("session_id", session.id)
        .eq("user_id", auth.user.id)
        .order("created_at");
      if (answerError) console.error("Supabase resume answers error:", answerError.message);
      answers = data ?? [];
    }

    return NextResponse.json({ session: session ? { ...session, answers } : null });
  } catch (error) {
    console.error("Resume load error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ session: null });
  }
}
