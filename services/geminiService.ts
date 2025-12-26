
import { GoogleGenAI, Type } from "@google/genai";
import { WaitlistEntry } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const getSmartWaitEstimate = async (currentQueue: WaitlistEntry[]) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this restaurant waitlist and provide a smart estimated wait time in minutes for the next party joining.
      Current Queue: ${JSON.stringify(currentQueue)}
      Return only the number representing minutes.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            estimatedMinutes: { type: Type.NUMBER }
          },
          required: ["estimatedMinutes"]
        }
      }
    });

    const data = JSON.parse(response.text || '{"estimatedMinutes": 15}');
    return data.estimatedMinutes;
  } catch (error) {
    console.error("Gemini Error:", error);
    return 15; // Fallback
  }
};

export const generateSMSNotification = async (entry: WaitlistEntry) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a friendly, professional SMS message for a restaurant customer named ${entry.name}. 
      The message should inform them that their table for ${entry.partySize} is ready. 
      Keep it under 160 characters.`,
    });
    return response.text.trim();
  } catch (error) {
    return `Hi ${entry.name}, your table for ${entry.partySize} is ready! Please head to the host stand.`;
  }
};

export const getManagementInsight = async (stats: { seatedToday: number, avgWait: number, activeWaiting: number }) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are a restaurant consultant. Analyze today's performance:
      - Total parties seated today: ${stats.seatedToday}
      - Average wait time: ${stats.avgWait} minutes
      - Currently waiting: ${stats.activeWaiting}
      Provide a one-sentence punchy insight or recommendation for the manager.`,
    });
    return response.text.trim();
  } catch (error) {
    return "Keep up the great work! Smooth operations lead to happy guests.";
  }
};
