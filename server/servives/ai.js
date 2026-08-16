import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Thiếu GEMINI_API_KEY trong .env");
}

const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const generateContentAI = async (topic) => {
  try {
    const prompt = `Viết blog về "${topic}", trả về dạng HTML`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
    });

    const responseHTML = response.text.trim();

    if (!responseHTML) {
      throw new Error("Không có nội dung!");
    }

    return responseHTML;
  } catch (error) {
    console.error("Generate HTML error:", error);
    throw error;
  }
};

export default generateContentAI;
