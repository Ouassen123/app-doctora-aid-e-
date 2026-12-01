import { NextResponse } from "next/server";

import { createArticleRepository } from "@/server/library/repo";
import { createCandidatesProvider } from "@/server/planner/candidates";
import { createDailyRecoRepository, ensureDailyRecommendation } from "@/server/planner/recommendations";
import { getDoctoralProfile } from "@/server/profile";
import { createSupabaseServerClient } from "@/server/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET/POST — reco du jour matérialisée (moteur v1, déterministe, AD-7).
// Même logique pour l'affichage dashboard et le dispatch 08:30.
async function ensure() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const profile = await getDoctoralProfile();
  const recommendation = await ensureDailyRecommendation({
    repo: createDailyRecoRepository(supabase),
    candidates: createCandidatesProvider(supabase),
    userId: user.id,
    day: new Date().toISOString().slice(0, 10),
    thesisTitle: profile?.thesisTitle,
    keywords: profile?.keywords,
  });

  if (!recommendation) {
    return NextResponse.json({ recommendation: null });
  }

  const article = await createArticleRepository(supabase).findById(recommendation.articleId, user.id);

  return NextResponse.json({ recommendation, article: article ? { id: article.id, title: article.title } : null });
}

export async function GET() {
  return ensure();
}

export async function POST() {
  return ensure();
}
