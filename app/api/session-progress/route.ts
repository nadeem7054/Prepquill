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
      return NextResponse.json({ error: "Supabase public key is not configured" }, { status: 500 });
    }

    const { data: session, error } = await userSupabase
      .from("sessions")
      .update({
        current_index: body.currentIndex,
        status: "in_progress",
      })
      .eq("id", body.sessionId)
      .eq("user_id", auth.user.id)
      .select("id")
      .maybeSingle();

    if (error) {
      console.error("Supabase progress error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!session) return NextResponse.json({ saved: false }, { status: 404 });
    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Session progress error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Progress save failed" }, { status: 500 });
  }
}
