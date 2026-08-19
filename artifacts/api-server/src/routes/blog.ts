import { Router, type IRouter } from "express";
import {
  GenerateBlogOutlineBody,
  GenerateBlogOutlineResponse,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();
const defaultModel = "meta-llama/Llama-3.1-8B-Instruct";
const huggingFaceEndpoint = "https://router.huggingface.co/v1/chat/completions";

type HuggingFaceChatResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

router.post("/blog/outline", async (req, res): Promise<void> => {
  const parsed = GenerateBlogOutlineBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Invalid blog outline brief");
    res.status(400).json({ error: "Please complete the required brief fields." });
    return;
  }

  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error:
        "Hugging Face is not configured yet. Add HUGGINGFACE_API_KEY in Secrets, then try again.",
    });
    return;
  }

  const model = process.env.HUGGINGFACE_MODEL ?? defaultModel;
  const { data } = parsed;
  const personaContext = data.persona
    ? `Selected writing persona:\n${data.persona}`
    : "No custom persona selected. Let the brief lead the voice.";

  const prompt = `Create a reviewable outline for a ${data.contentType.toLowerCase()}.

Title: ${data.title}
Primary keyword: ${data.primaryKeyword}
Secondary keywords: ${data.secondaryKeywords || "None provided"}
Target audience: ${data.audience}
Reference website: ${data.website || "None provided"}
Brand or publication: ${data.brandName || "None provided"}
Language: ${data.language}
Reading level: ${data.readingLevel}
Writing tones: ${data.tones.join(", ")}
Target length: ${data.wordCount} words
${personaContext}

Return only a clear outline in ${data.language}. Include a short opening angle, 5 to 8 numbered sections with descriptive headings, and a one-sentence purpose for each section. Include a suggested conclusion. Do not write the full article.`;

  try {
    const response = await fetch(huggingFaceEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are an expert blog strategist. Follow the user's brief exactly and produce useful, specific structures.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1200,
      }),
    });

    if (!response.ok) {
      req.log.error({ status: response.status, model }, "Hugging Face outline request failed");
      res.status(503).json({
        error:
          "Meta Llama could not generate the outline. Check that your Hugging Face key has access to the selected model and try again.",
      });
      return;
    }

    const result = (await response.json()) as HuggingFaceChatResponse;
    const outline = result.choices?.[0]?.message?.content?.trim();
    if (!outline) {
      req.log.error({ model }, "Hugging Face returned an empty outline");
      res.status(503).json({ error: "Meta Llama returned an empty outline. Try again." });
      return;
    }

    res.json(GenerateBlogOutlineResponse.parse({ outline, model }));
  } catch (error) {
    req.log.error({ err: error, model }, "Unable to reach Hugging Face");
    res.status(503).json({
      error: "Hugging Face is temporarily unavailable. Try again in a moment.",
    });
  }
});

export default router;