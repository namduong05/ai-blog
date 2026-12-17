import { GoogleGenAI, Type } from "@google/genai";

let genAI;

const generateContentAI = async (topic) => {
  try {
    genAI ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const prompt = `Viết nội dung bài blog tiếng Việt về chủ đề "${topic}".
Trường html chỉ chứa phần nội dung bài viết dưới dạng HTML, dùng tiêu đề, đoạn văn và danh sách khi phù hợp.
Không dùng Markdown, hàng rào mã, lời dẫn về yêu cầu hoặc thẻ html, head, body.`;

    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        httpOptions: { timeout: 30000 },
        maxOutputTokens: 4096,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: { html: { type: Type.STRING } },
          required: ["html"],
        },
      },
    });

    const result = response.text ? JSON.parse(response.text) : null;
    const responseHTML = typeof result?.html === "string" ? result.html.trim() : "";

    if (!responseHTML) {
      throw new Error("Không có nội dung!");
    }

    return responseHTML;
  } catch (error) {
    console.error(JSON.stringify({ event: "gemini_request_failed", type: error.name, status: error.status }));
    throw error;
  }
};

export default generateContentAI;
