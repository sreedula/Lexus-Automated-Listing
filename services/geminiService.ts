
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";
import { MASTER_FEATURES } from "../constants";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
};

export const analyzeCarImage = async (
  base64Image: string,
  carModel: string
): Promise<AnalysisResult> => {
  const ai = getAIClient();
  
  const featureListStr = MASTER_FEATURES.map(f => f.label).join(", ");
  
  const prompt = `
    You are an expert vehicle appraiser for Johnson Lexus of Durham.
    Analyze this photo of a ${carModel}.
    
    TASK:
    Identify 2-3 features from this list that are either explicitly visible in the photo or are the most iconic/relevant for this ${carModel}:
    [${featureListStr}]

    RULES:
    1. If the photo shows a specific interior detail (e.g., screen, seats, steering wheel), prioritize the features visible there (e.g., NAV, CarPlay, Heated Seats).
    2. If the photo is a general exterior shot, prioritize "Premium Wheels", "Power Sunroof", or "L-cert".
    3. If the photo is VAGUE or generic, provide the top 3 selling points for a Lexus ${carModel} from the list (usually "L-cert", "NAV", "Unlimited mile warranty").
    4. Only return features found in the provided list.
    5. Always return exactly 2-3 features.
    
    Return the result in JSON format.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: base64Image.split(',')[1] || base64Image,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedFeatures: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Exactly 2 to 3 feature labels from the master list."
          },
          isLCertified: {
            type: Type.BOOLEAN,
            description: "Determine if this vehicle appears to be or should be marketed as L/Certified based on the model context."
          },
          confidence: {
            type: Type.NUMBER,
            description: "Confidence level."
          },
          reasoning: {
            type: Type.STRING,
            description: "Why these features were chosen."
          }
        },
        required: ["detectedFeatures", "isLCertified", "confidence", "reasoning"],
      },
    },
  });

  try {
    const text = response.text;
    if (!text) throw new Error("Empty response from AI");
    const result = JSON.parse(text);
    return result;
  } catch (error) {
    console.error("Failed to parse AI response:", error);
    // Fallback if parsing fails
    return {
      detectedFeatures: ["L-cert", "NAV", "Power Sunroof"],
      isLCertified: true,
      confidence: 0.5,
      reasoning: "Analysis failed, using fallback generic features."
    };
  }
};
