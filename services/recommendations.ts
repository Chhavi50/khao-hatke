import type { Restaurant } from "@/types";

export type BudgetFilter = "any" | "under-400" | "400-800" | "800-plus";

export interface RecommendationPreferences {
  prompt?: string;
  mood?: string;
  budget?: BudgetFilter;
  vegOnly?: boolean;
  city?: string;
  favoriteIds?: string[];
  limit?: number;
}

export interface RecommendedRestaurant {
  restaurant: Restaurant;
  score: number;
  reason: string;
  matchedSignals: string[];
}

export interface RecommendationResult {
  recommendations: RecommendedRestaurant[];
  summary: string;
  engine: "gemini_ai" | "smart_profile";
}

function getSavings(r: Restaurant): number {
  if (r.listedPrice && r.bestPrice && r.listedPrice > r.bestPrice) {
    return r.listedPrice - r.bestPrice;
  }
  return 0;
}

function extractPromptTokens(prompt: string): {
  keywords: string[];
  wantsVeg: boolean;
  maxPrice: number | null;
} {
  const lower = prompt.toLowerCase();
  const wantsVeg = /\b(veg|vegetarian|vegan|paneer)\b/.test(lower);
  const underMatch = lower.match(/\b(?:under|below|within|max)\s*₹?\s*(\d{2,4})\b/);
  const maxPrice = underMatch ? Number(underMatch[1]) : null;

  const stopWords = new Set([
    "i", "want", "need", "find", "me", "a", "an", "the", "for", "with", "in", "at", "near",
    "to", "and", "or", "good", "best", "place", "places", "restaurant", "restaurants", "food",
    "under", "below", "within", "max", "please", "some", "something",
  ]);

  const keywords = lower
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));

  return { keywords, wantsVeg, maxPrice };
}

export function computePersonalizedRecommendations(
  restaurants: Restaurant[],
  prefs: RecommendationPreferences = {}
): RecommendationResult {
  const {
    prompt = "",
    mood = "",
    budget = "any",
    vegOnly = false,
    city = "",
    favoriteIds = [],
    limit = 3,
  } = prefs;

  const favSet = new Set(favoriteIds);
  const favRestaurants = restaurants.filter((r) => favSet.has(r.id) || favSet.has(r.slug));

  // Build user taste profile from saved favorites
  const cuisineWeights = new Map<string, number>();
  const categoryWeights = new Map<string, number>();
  const tagWeights = new Map<string, number>();

  for (const fav of favRestaurants) {
    categoryWeights.set(fav.category, (categoryWeights.get(fav.category) ?? 0) + 1);
    for (const c of fav.cuisines) {
      cuisineWeights.set(c.toLowerCase(), (cuisineWeights.get(c.toLowerCase()) ?? 0) + 1);
    }
    for (const t of fav.tags) {
      tagWeights.set(t.toLowerCase(), (tagWeights.get(t.toLowerCase()) ?? 0) + 1);
    }
  }

  const parsedPrompt = extractPromptTokens(prompt);
  const effectiveVeg = vegOnly || parsedPrompt.wantsVeg;

  const scored: RecommendedRestaurant[] = [];

  for (const r of restaurants) {
    if (effectiveVeg && !r.isVeg) continue;
    if (city && city.toLowerCase() !== "all" && r.city.toLowerCase() !== city.toLowerCase()) {
      continue;
    }

    const price = r.bestPrice ?? r.priceForTwo ?? null;
    if (parsedPrompt.maxPrice && price && price > parsedPrompt.maxPrice) continue;

    if (budget === "under-400" && price && price >= 400) continue;
    if (budget === "400-800" && price && (price < 400 || price > 800)) continue;
    if (budget === "800-plus" && price && price <= 800) continue;

    let score = (r.rating || 4.0) * 10 + Math.min(r.reviewCount || 0, 500) / 50;
    const signals: string[] = [];

    // 1. Taste profile affinity from saved favorites
    const matchedCuisines = r.cuisines.filter((c) => cuisineWeights.has(c.toLowerCase()));
    if (matchedCuisines.length > 0 && !favSet.has(r.id)) {
      score += matchedCuisines.length * 14;
      signals.push(`Matches your ${matchedCuisines[0]} taste`);
    } else if (categoryWeights.has(r.category) && !favSet.has(r.id)) {
      score += 10;
      signals.push(`Similar to your saved ${r.category}s`);
    }

    // Slight penalty to already-favorited items so we surface fresh discoveries, unless pool is small
    if (favSet.has(r.id)) {
      score -= 8;
    }

    // 2. Mood / Vibe match
    if (mood && mood.toLowerCase() !== "all") {
      const m = mood.toLowerCase();
      const haystack = [
        r.category,
        ...r.cuisines,
        ...r.tags,
        ...r.features,
        r.description,
      ]
        .join(" ")
        .toLowerCase();

      if (m === "budget" && (getSavings(r) > 0 || (price !== null && price <= 500) || r.offer)) {
        score += 22;
        signals.push("High value & savings");
      } else if (haystack.includes(m)) {
        score += 24;
        signals.push(`Great for ${mood}`);
      }
    }

    // 3. Natural-language prompt keyword matching
    if (parsedPrompt.keywords.length > 0) {
      const searchable = [
        r.name,
        r.description,
        r.category,
        r.city,
        r.address,
        ...r.cuisines,
        ...r.tags,
        ...r.features,
      ]
        .join(" ")
        .toLowerCase();

      let kwHits = 0;
      for (const kw of parsedPrompt.keywords) {
        if (searchable.includes(kw)) kwHits++;
      }
      if (kwHits > 0) {
        score += kwHits * 18;
        signals.push(`Matches "${prompt.trim()}"`);
      }
    }

    // 4. Savings & Deal boost
    const savings = getSavings(r);
    if (savings > 0) {
      score += Math.min(savings / 15, 16);
      signals.push(`Save ₹${savings}`);
    } else if (r.offer) {
      score += 8;
      signals.push(r.offer);
    }

    if (r.rating >= 4.5) {
      signals.push(`${r.rating.toFixed(1)}★ top rated`);
    }

    const reason =
      signals.length > 0
        ? signals.slice(0, 2).join(" • ")
        : `${r.category} in ${r.city} • ${r.rating.toFixed(1)}★`;

    scored.push({
      restaurant: r,
      score: Math.round(score),
      reason,
      matchedSignals: signals,
    });
  }

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, limit);

  const summary =
    favRestaurants.length > 0
      ? `Personalized using your ${favRestaurants.length} saved spot${favRestaurants.length === 1 ? "" : "s"}${mood && mood !== "all" ? ` and "${mood}" mood` : ""}.`
      : prompt.trim()
        ? `Curated top matches for "${prompt.trim()}".`
        : "Top-rated picks balanced for quality, savings, and local popularity.";

  return {
    recommendations: top,
    summary,
    engine: "smart_profile",
  };
}

export async function getPersonalizedRecommendations(
  restaurants: Restaurant[],
  prefs: RecommendationPreferences = {}
): Promise<RecommendationResult> {
  const baseline = computePersonalizedRecommendations(restaurants, {
    ...prefs,
    limit: Math.max(prefs.limit ?? 3, 6),
  });

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || baseline.recommendations.length === 0) {
    return {
      ...baseline,
      recommendations: baseline.recommendations.slice(0, prefs.limit ?? 3),
    };
  }

  try {
    const candidates = baseline.recommendations.slice(0, 6).map((item) => ({
      id: item.restaurant.id,
      name: item.restaurant.name,
      city: item.restaurant.city,
      category: item.restaurant.category,
      cuisines: item.restaurant.cuisines,
      tags: item.restaurant.tags,
      priceForTwo: item.restaurant.priceForTwo,
      bestPrice: item.restaurant.bestPrice,
      offer: item.restaurant.offer,
      rating: item.restaurant.rating,
      isVeg: item.restaurant.isVeg,
    }));

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are Khao Hatke's food discovery AI. Pick the top 3 best restaurants from candidates for this user and give a short 1-sentence reason for each.\nUser preferences: ${JSON.stringify(
                    {
                      prompt: prefs.prompt || "",
                      mood: prefs.mood || "",
                      budget: prefs.budget || "any",
                      vegOnly: Boolean(prefs.vegOnly),
                      favoriteCount: prefs.favoriteIds?.length ?? 0,
                    }
                  )}\nCandidates: ${JSON.stringify(candidates)}\nReturn strict JSON: {"summary":"...","picks":[{"id":"...","reason":"..."}]}`,
                },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.4,
          },
        }),
      }
    ).finally(() => clearTimeout(timeout));

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }

    const payload = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) throw new Error("Empty Gemini response");

    const parsed = JSON.parse(rawText) as {
      summary?: string;
      picks?: Array<{ id: string; reason: string }>;
    };

    const byId = new Map(baseline.recommendations.map((r) => [r.restaurant.id, r]));
    const aiPicks: RecommendedRestaurant[] = [];

    for (const pick of parsed.picks || []) {
      const match = byId.get(pick.id);
      if (match && !aiPicks.some((p) => p.restaurant.id === match.restaurant.id)) {
        aiPicks.push({
          ...match,
          reason: pick.reason || match.reason,
        });
      }
    }

    if (aiPicks.length > 0) {
      return {
        recommendations: aiPicks.slice(0, prefs.limit ?? 3),
        summary: parsed.summary || baseline.summary,
        engine: "gemini_ai",
      };
    }
  } catch (err) {
    console.warn("[AI Recommendations] Falling back to smart_profile:", (err as Error).message);
  }

  return {
    ...baseline,
    recommendations: baseline.recommendations.slice(0, prefs.limit ?? 3),
  };
}
