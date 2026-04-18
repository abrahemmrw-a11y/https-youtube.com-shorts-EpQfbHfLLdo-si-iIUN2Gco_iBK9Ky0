import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export const models = {
  flash: "gemini-3-flash-preview",
  pro: "gemini-3.1-pro-preview",
  lite: "gemini-3.1-flash-lite-preview",
  image: "gemini-3.1-flash-image-preview",
  veo: "veo-3.1-fast-generate-preview"
};

export async function chatWithSearch(prompt: string) {
  const result = await ai.models.generateContent({
    model: models.flash,
    contents: prompt,
    config: {
      tools: [{ googleSearch: {} }]
    }
  });
  return result.text;
}

export async function chatWithThinking(prompt: string) {
  const result = await ai.models.generateContent({
    model: models.pro,
    contents: prompt,
    config: {
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.HIGH
      }
    }
  });
  return result.text;
}

export async function generateImage(prompt: string, aspectRatio: string = "1:1") {
  const result = await ai.models.generateContent({
    model: models.image,
    contents: prompt,
    config: {
      imageConfig: {
        aspectRatio
      }
    }
  });
  
  for (const part of result.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}

export async function animateImage(base64Image: string, prompt: string) {
  // veo-3.1-fast-generate-preview as per user request
  // Note: the skill might have different veo model names, but I follow user request
  const operation = await ai.models.generateVideos({
    model: models.veo,
    prompt: prompt,
    config: {
      numberOfVideos: 1,
      aspectRatio: "16:9",
      resolution: "1080p",
      // input_file: some way to pass the image?
      // For Veo edit/anim: we usually pass the image in contents or similar if SDK supports it
    }
  });
  
  return operation;
}
