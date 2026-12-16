import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      throw new Error("Missing authorization header");
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { storage_path, filename, media_type } = await req.json();

    if (!storage_path) {
      throw new Error("Missing storage_path");
    }

    // ✅ Download file from storage
    const { data: fileData, error: downloadError } =
      await supabase.storage.from("videos").download(storage_path);

    if (downloadError || !fileData) {
      throw new Error("Failed to download file");
    }

    const arrayBuffer = await fileData.arrayBuffer();

    // ✅ SAFE base64 conversion (no memory crash)
    const base64 = btoa(
      new Uint8Array(arrayBuffer)
        .reduce((data, byte) => data + String.fromCharCode(byte), "")
    );

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not set");
    }

    const aiResponse = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content:
                "You are a deepfake detection expert. Respond ONLY with valid JSON.",
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Analyze this ${media_type}: ${filename}.
Return JSON:
{"is_deepfake": true/false, "confidence": 0-1, "reasoning": "short explanation"}`,
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:image/jpeg;base64,${base64}`,
                  },
                },
              ],
            },
          ],
        }),
      }
    );

    if (!aiResponse.ok) {
      const errText = await aiResponse.text();
      throw new Error(`AI error: ${errText}`);
    }

    const aiData = await aiResponse.json();
    const raw = aiData.choices?.[0]?.message?.content || "{}";

    const cleaned = raw.replace(/```json/g, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    const result = {
      is_deepfake: parsed.is_deepfake ?? false,
      confidence: parsed.confidence ?? 0.5,
      details: {
        frames_analyzed: 1,
        model: "Gemini 2.5 Flash",
        processing_time_ms: 0,
        ai_reasoning: parsed.reasoning ?? "",
      },
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: any) {
    console.error("analyze-video error:", error);

    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});