import { z } from "zod";

const generateContentSchema = z.object({
  body: z.object({
    topic: z
      .string()
      .min(3, "Topic phải có ít nhất 3 ký tự")
      .max(200, "Topic không vượt quá 200 ký tự"),
  }),
});

export { generateContentSchema };
