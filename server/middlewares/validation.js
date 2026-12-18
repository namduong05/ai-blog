import { ZodError } from "zod";
import { vi } from "zod/locales";

const validationLocale = vi();

const validate = (schema) => {
  return async (req, res, next) => {
    try {
      const data = await schema.parseAsync({
        body: req.body,
        params: req.params,
        query: req.query,
      }, { error: validationLocale.localeError });

      req.validated = data;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          code: 400,
          status: false,
          message: "Dữ liệu không hợp lệ",
          errors: error.issues.map((e) => ({
            field: e.path.join("."),
            message: e.message,
            type: e.code,
          })),
        });
      }

      return res.status(500).json({
        code: 500,
        status: false,
        message: "Máy chủ gặp lỗi. Vui lòng thử lại.",
      });
    }
  };
};

export default validate;
