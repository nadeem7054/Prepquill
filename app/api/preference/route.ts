import { NextResponse } from "next/server";
import { getSupabaseServer, getSupabaseUserClient } from "@/lib/supabaseServer";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    if (
      (body.kind !== "learned" && body.kind !== "bookmarked") ||
      typeof body.questionId !== "string" ||
      typeof body.active !== "boolean"
    ) {
      return NextResponse.json({ error: "Invalid preference payload" }, { status: 400 });
    }
    const supabase = getSupabaseServer();
    if (!supabase) return NextResponse.json({ saved: false });
    const accessToken = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
    if (!accessToken) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

    const { data: auth, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !auth.user) {
      console.error("Supabase preference auth error:", authError?.message ?? "No authenticated user");
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const userSupabase = getSupabaseUserClient(accessToken);
    if (!userSupabase) {
      return NextResponse.json({ error: "Supabase public key is not configured" }, { status: 500 });
    }

    const table = body.kind === "learned" ? "learned_questions" : "bookmarked_questions";
    const { error } = body.active
      ? await userSupabase.from(table).upsert({
          user_id: auth.user.id,
          question_id: body.questionId,
        }, { onConflict: "user_id,question_id" })
      : await userSupabase.from(table).delete()
          .eq("user_id", auth.user.id)
          .eq("question_id", body.questionId);

    if (error) {
      console.error("Supabase preference save error:", error.message);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("Preference save error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Preference save failed" }, { status: 500 });
  }
}
