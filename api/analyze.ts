type RequestLike = { method?: string; body?: { imageBase64?: string; mimeType?: string } };
type ResponseLike = { status: (code: number) => ResponseLike; json: (data: unknown) => void };

const DEFAULT_MODELS = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.5-flash"];
const RETRYABLE_STATUS = new Set([404, 429, 500, 502, 503, 504]);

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
  if (imageBase64.length > 4_200_000) {
    return res.status(413).json({ error: "Image is too large for this endpoint. Choose an image under 3 MB." });
  }

  const preferredModel = process.env.GEMINI_MODEL || DEFAULT_MODELS[0];
  const configuredFallbacks = (process.env.GEMINI_FALLBACK_MODELS || DEFAULT_MODELS.slice(1).join(","))
    .split(",").map((name) => name.trim()).filter(Boolean);
  const models = [...new Set([preferredModel, ...configuredFallbacks])];

  const requestBody = {
    contents: [{
      role: "user",
      parts: [
        { inlineData: { mimeType, data: imageBase64 } },
        { text: "You are FixLens AI, a cautious visual troubleshooting assistant. Inspect only what is visibly supported by this image. Return a useful report with these headings: 1) What I can see 2) Possible issue (state uncertainty) 3) Risk level (Low/Medium/High/Unable to assess, with reason) 4) Possible causes (clearly label as possibilities) 5) Recommended next steps 6) Safety note. Do not claim certainty from an image alone, do not invent measurements or hidden faults, and do not instruct users to perform dangerous electrical, structural, automotive, gas, pressure, or medical repairs. Recommend a qualified professional for high-risk situations. If the image does not show a clear problem, say so." }
      ]
    }],
    generationConfig: { temperature: 0.25, maxOutputTokens: 1200 }
  };

  const failures: string[] = [];
  for (let index = 0; index < models.length; index++) {
    const model = models[index];
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody)
        }
      );
      const data = await response.json().catch(() => ({})) as any;
      if (!response.ok) {
        const message = data?.error?.message || `Gemini returned HTTP ${response.status}.`;
        failures.push(`${model}: ${message}`);
        if (RETRYABLE_STATUS.has(response.status) && index < models.length - 1) continue;
        return res.status(response.status >= 500 ? 502 : response.status).json({
          error: message,
          attemptedModels: models.slice(0, index + 1)
        });
      }

      const analysis = data?.candidates?.[0]?.content?.parts?.map((part: any) => part.text || "").join("\n").trim();
      if (!analysis) {
        failures.push(`${model}: Empty response from Gemini.`);
        if (index < models.length - 1) continue;
        return res.status(502).json({ error: "All configured Gemini models returned an empty response.", attemptedModels: models });
      }
      return res.status(200).json({
        analysis,
        model,
        fallbackUsed: index > 0,
        attemptedModels: models.slice(0, index + 1)
      });
    } catch (error) {
      failures.push(`${model}: ${error instanceof Error ? error.message : "Network request failed"}`);
      if (index === models.length - 1) {
        return res.status(502).json({
          error: "All configured Gemini models are currently unavailable. Please try again later.",
          details: failures
        });
      }
    }
  }

  return res.status(502).json({
    error: "No configured Gemini model could complete this image analysis. Check the model access and API quota.",
    details: failures
  });
}
