import { NextResponse } from "next/server";
import { getSupabaseServer, getSupabaseUserClient } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const supabase = getSupabaseServer();
    if (!supabase) return NextResponse.json({ saved: false });

    const accessToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!accessToken) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const { data: auth, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !auth.user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    const userSupabase = getSupabaseUserClient(accessToken);
    if (!userSupabase) {
      return NextResponse.json({ error: "Supabase anonymous key is not configured" }, { status: 500 });
    }

    const { data: session, error } = await userSupabase
      .from("sessions")
      .update({
        status: "completed",
        current_index: body.currentIndex,
        final_score: body.finalScore,
        duration_sec: body.durationSec,
      })
      .eq("id", body.sessionId)
      .eq("user_id", auth.user.id)
      .select("id")
      .maybeSingle();
    if (error) {
      console.error("Supabase session complete error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!session) return NextResponse.json({ saved: false }, { status: 404 });

    const { error: rpcError } = await userSupabase.rpc("update_streak_and_xp", {
      p_user_id: auth.user.id,
      p_xp_gain: body.xpGain ?? 100,
      p_session_id: body.sessionId,
    });
    if (rpcError) {
      console.error("Supabase streak XP error:", rpcError.message);
      return NextResponse.json({ error: rpcError.message }, { status: 500 });
    }

    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Session completion error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Completion save failed" }, { status: 500 });
  }
}
