const notFound = (req, res, next) => {
  res.status(404).json({
    code: 404,
    status: false,
    message: "Không tìm thấy tài nguyên được yêu cầu.",
  });
};

export default notFound;
