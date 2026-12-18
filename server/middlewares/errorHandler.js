const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status ?? err.statusCode;
  const code = Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
  if (code >= 500) {
    console.error(JSON.stringify({
      event: "request_failed",
      method: req.method,
      route: req.route?.path,
      status: code,
      type: err.name,
    }));
  }
  const frameworkMessages = {
    "entity.parse.failed": "Dữ liệu yêu cầu không đúng định dạng.",
    "entity.too.large": "Dữ liệu gửi lên vượt quá dung lượng cho phép.",
    "encoding.unsupported": "Kiểu mã hóa của yêu cầu không được hỗ trợ.",
    "charset.unsupported": "Bảng mã của yêu cầu không được hỗ trợ.",
    "request.aborted": "Quá trình gửi yêu cầu đã bị gián đoạn.",
    "request.size.invalid": "Kích thước dữ liệu gửi lên không hợp lệ.",
  };
  const message = code === 503 ? "Dịch vụ tạm thời gián đoạn. Vui lòng thử lại." :
    code < 500 ? frameworkMessages[err.type] ?? err.message : "Máy chủ gặp lỗi. Vui lòng thử lại.";
  res.status(code).json({
    code,
    status: false,
    message,
  });
};

export default errorHandler;
