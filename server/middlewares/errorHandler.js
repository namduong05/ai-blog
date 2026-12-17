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
  const message = code === 503 ? "Dịch vụ tạm thời gián đoạn. Vui lòng thử lại." :
    code < 500 ? err.message : "Internal Server Error";
  res.status(code).json({
    code,
    status: false,
    message,
  });
};

export default errorHandler;
