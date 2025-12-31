
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";
import { MASTER_FEATURES } from "../constants";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeSpecificCarPhoto = async (
  carBase64: string,
  monroneyData: { data: string; mimeType: string } | null,
  carModel: string,
  previouslyUsedFeatures: string[] = []
): Promise<AnalysisResult> => {
  const ai = getAIClient();
  
  const masterList = MASTER_FEATURES.map(f => f.label).join(", ");
  const excludedStr = previouslyUsedFeatures.length > 0 ? previouslyUsedFeatures.join(", ") : "None";
  
  const prompt = `
    You are an expert automotive merchandiser for Johnson Lexus of Durham.
    Identify ONE or TWO high-impact sales features visible in this specific photo.

    CRITICAL: REPETITION IS FORBIDDEN.
    - DO NOT return any feature from this list: [${excludedStr}].
    - Every image in the VDP set must highlight a NEW and UNIQUE selling point.
    - If a feature like "Sunroof" is visible but already used, you MUST find a different feature (e.g., "CarPlay", "Blind Spot", or "L-cert").

    STRICT VISUAL MAPPING (ONLY IF ON STICKER):
    - DASHBOARD/SCREEN FOCUS: Use "NAV", "CarPlay", or "Wireless Phone Charger".
    - ROOF VIEW: Use "Power Sunroof".
    - INTERIOR/SEATS: Use "Heated & ventilated front seats" or "Heated Leather Steering Wheel".
    - WHEELS: Use "__” Premium Wheels" (verify size on sticker).
    - REAR VIEW: Use "Power liftage w/ kick sensor" or "Back-up Camera".
    - EXTERIOR/SIDE: Use "Blind spot monitor", "Lane departure alert", or "Park asst".

    STICKER VERIFICATION:
    - Cross-reference visual clues with the provided Monroney Sticker to ensure the car actually has the feature.
    - If the photo is a general shot, prioritize high-value brand features: "L- cert" or "Unlimited mile warranty till __".

    MASTER LABELS (USE EXACT TEXT):
    [${masterList}]

    OUTPUT:
    Return valid JSON only.
  `;

  const parts: any[] = [{ text: prompt }];
  parts.push({
    inlineData: {
      mimeType: 'image/jpeg',
      data: carBase64.split(',')[1] || carBase64,
    },
  });

  if (monroneyData) {
    parts.push({
      inlineData: {
        mimeType: monroneyData.mimeType,
        data: monroneyData.data.split(',')[1] || monroneyData.data,
      },
    });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: { parts },
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedFeatures: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "1-2 unique, verified feature labels."
          },
          confidence: {
            type: Type.NUMBER,
            description: "Detection confidence score."
          },
          reasoning: {
            type: Type.STRING,
            description: "Concise visual justification."
          }
        },
        required: ["detectedFeatures", "confidence", "reasoning"],
      },
    },
  });

  try {
    const text = response.text;
    if (!text) throw new Error("Empty response from AI engine");
    const parsed = JSON.parse(text);
    
    // Hard local filter to ensure zero repetition in the final array
    parsed.detectedFeatures = parsed.detectedFeatures.filter(
      (f: string) => !previouslyUsedFeatures.includes(f)
    );
    
    // If filtered to zero, pull a fresh high-value feature from the master list
    if (parsed.detectedFeatures.length === 0) {
      const fallback = MASTER_FEATURES.find(f => !previouslyUsedFeatures.includes(f.label))?.label || "Premium package";
      parsed.detectedFeatures = [fallback];
    }

    return parsed;
  } catch (error) {
    console.warn("AI mapping failed, using fallback logic", error);
    return {
      detectedFeatures: ["Premium package"],
      confidence: 0,
      reasoning: "Analysis engine fallback initiated."
    };
  }
};
