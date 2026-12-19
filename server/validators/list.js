import { z } from "zod";
import { objectIdSchema } from "../utils/checkId.js";

const positiveInteger = z.string().regex(/^[1-9]\d*$/).transform(Number)
  .pipe(z.number().int().positive());

const listQuery = z.object({
  page: positiveInteger.pipe(z.number().max(Math.floor(Number.MAX_SAFE_INTEGER / 50))).optional().transform((value) => value ?? 1),
  size: positiveInteger.pipe(z.number().max(50)).optional().transform((value) => value ?? 10),
  q: z.string().trim().max(100).optional(),
});

export const categoryListValidator = z.object({ query: listQuery });
export const postListValidator = z.object({
  query: listQuery.extend({
    sort: z.enum(["latest", "popular"]).optional(),
    category: z.union([z.literal("").transform(() => undefined), objectIdSchema]).optional(),
  }),
});
