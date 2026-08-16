import generateContentAI from "../servives/ai.js";

const createContentByAI = async (req, res, next) => {
  try {
    const { topic } = req.validated.body;
    console.log(topic, "topic");
    const content = await generateContentAI(topic);

    const cleanHTML = content
      .replace(/^```html\s*/i, "")
      .replace(/^```\s*/, "")
      .replace(/\s*```$/, "")

      // 2. Bỏ thẻ <script> và nội dung bên trong script
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")

      // 3. Bỏ các thẻ bao bọc cấp cao: <html>, </html>, <head>...</head>, <body>, </body>, <!DOCTYPE...>
      .replace(/<!DOCTYPE[^>]*>/gi, "")
      .replace(/<\/?(html|head|body)\b[^>]*>/gi, "")

      // 4. Clean khoảng trắng thừa ở đầu/cuối
      .trim();
    res.json({
      code: 201,
      status: true,
      message: "Content generated successfully",
      data: { html: cleanHTML },
    });
  } catch (error) {
    next(error);
  }
};

export { createContentByAI };
