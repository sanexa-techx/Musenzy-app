import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });
  }

  let query = new URL(req.url).searchParams.get("q") ?? "";
  if (req.method === "POST") {
    try {
      const body = await req.json();
      query = typeof body.q === "string" ? body.q : query;
    } catch {
      return Response.json({ error: "Invalid JSON body" }, { status: 400, headers: corsHeaders });
    }
  }

  query = query.trim();
  if (query.length < 2 || query.length > 120) {
    return Response.json({ error: "Query must contain 2–120 characters" }, { status: 400, headers: corsHeaders });
  }

  const upstream = Deno.env.get("MUSENZY_SEARCH_API") ?? "https://musenzy-api.onrender.com";
  try {
    const response = await fetch(`${upstream}/search?q=${encodeURIComponent(query)}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      return Response.json({ error: "Music provider temporarily unavailable" }, { status: 502, headers: corsHeaders });
    }
    return Response.json(
      { query, results: await response.json(), provider: "musenzy-search" },
      { headers: { ...corsHeaders, "Cache-Control": "public, max-age=30" } }
    );
  } catch {
    return Response.json({ error: "Music search timed out or provider is unavailable" }, { status: 504, headers: corsHeaders });
  }
});
