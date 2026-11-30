import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSupabaseServer, getSupabaseUserClient } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const supabase = getSupabaseServer();
    if (!supabase) return NextResponse.json({ sessionId: randomUUID() });

    const authHeader = req.headers.get("authorization");
    const accessToken = authHeader?.replace(/^Bearer\s+/i, "");
    if (!accessToken) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const { data: auth, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !auth.user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const userSupabase = getSupabaseUserClient(accessToken);
    if (!userSupabase) {
      return NextResponse.json({ error: "Supabase public key is not configured" }, { status: 500 });
    }

    const { data, error } = await userSupabase
      .from("sessions")
      .insert({
        user_id: auth.user.id,
        role: body.role,
        level: body.level,
        status: "in_progress",
        current_index: 0,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Supabase start session error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ sessionId: data.id });
  } catch (error) {
    console.error("Start session error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ sessionId: randomUUID() });
  }
}
