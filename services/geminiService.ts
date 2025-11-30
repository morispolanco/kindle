import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface QualityAnalysis {
  score: number;
  reasoning: string;
}

export const analyzeBookQuality = async (
  title: string,
  genre: string,
  synopsis: string,
  firstChapter: string
): Promise<QualityAnalysis> => {
  if (!synopsis && !firstChapter) {
    throw new Error("Please provide a synopsis or a first chapter for analysis.");
  }

  const prompt = `
    Act as a strict, world-class literary agent and editor. 
    Analyze the following book materials to determine its commercial potential and writing quality.
    
    Book Title: ${title}
    Genre: ${genre}
    
    Synopsis:
    ${synopsis}
    
    First Chapter Excerpt:
    ${firstChapter.substring(0, 3000)} ${firstChapter.length > 3000 ? "...(truncated)" : ""}

    Task:
    Rate the book's quality on a scale of 5.0 to 10.0 (in increments of 0.5).
    5.0 = Passable / Average standard.
    7.5 = Good / Professional quality.
    9.0+ = Excellent / Bestseller potential.
    10.0 = Masterpiece.

    Provide a short, 2-sentence reasoning for the score.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER, description: "The quality score from 5.0 to 10.0" },
            reasoning: { type: Type.STRING, description: "Brief explanation of the score" }
          },
          required: ["score", "reasoning"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text) as QualityAnalysis;
    
    // Ensure bounds and steps
    let score = result.score;
    score = Math.round(score * 2) / 2; // Round to nearest 0.5
    score = Math.max(5, Math.min(10, score));
    result.score = score;
    
    return result;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    // Fallback or rethrow
    throw error;
  }
};