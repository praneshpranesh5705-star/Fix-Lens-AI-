type RequestLike = { method?: string; body?: { imageBase64?: string; mimeType?: string } };
type ResponseLike = { status: (code: number) => ResponseLike; json: (data: unknown) => void };

export default async function handler(req: RequestLike, res: ResponseLike) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "AI service is not configured. Add GEMINI_API_KEY to your Vercel environment variables." });

  const { imageBase64, mimeType } = req.body || {};
  if (!imageBase64 || typeof imageBase64 !== "string" || !mimeType) {
    return res.status(400).json({ error: "An image and its MIME type are required." });
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
    return res.status(415).json({ error: "Only JPEG, PNG, and WEBP images are supported." });
  }
  if (imageBase64.length > 7_000_000) {
    return res.status(413).json({ error: "Image is too large for this endpoint. Choose an image under 4 MB." });
  }

  try {
    const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [
              { inlineData: { mimeType, data: imageBase64 } },
              { text: "You are FixLens AI, a cautious visual troubleshooting assistant. Inspect only what is visibly supported by this image. Return a useful report with these headings: 1) What I can see 2) Possible issue (state uncertainty) 3) Risk level (Low/Medium/High/Unable to assess, with reason) 4) Possible causes (clearly label as possibilities) 5) Recommended next steps 6) Safety note. Do not claim certainty from an image alone, do not invent measurements or hidden faults, and do not instruct users to perform dangerous electrical, structural, automotive, gas, pressure, or medical repairs. Recommend a qualified professional for high-risk situations. If the image does not show a clear problem, say so." }
            ]
          }],
          generationConfig: { temperature: 0.25, maxOutputTokens: 1200 }
        })
      }
    );
    const data = await response.json() as any;
    if (!response.ok) {
      const message = data?.error?.message || "The vision AI request failed.";
      return res.status(response.status === 429 ? 429 : 502).json({ error: message });
    }
    const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("\n").trim();
    if (!text) return res.status(502).json({ error: "The AI provider returned an empty response. Please try another image." });
    return res.status(200).json({ analysis: text, model });
  } catch {
    return res.status(500).json({ error: "Unable to reach the AI provider. Please try again." });
  }
}
