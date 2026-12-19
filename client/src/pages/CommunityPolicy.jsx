export default function CommunityPolicy({ standards = false }) {
  return <main className="mx-auto max-w-3xl space-y-5 px-5 py-10">
    <h1 className="page-title">{standards ? "Tiêu chuẩn cộng đồng" : "Chính sách sử dụng"}</h1>
    {standards ? <>
      <ul className="list-disc space-y-2 pl-5">
        <li>Tôn trọng người khác. Không đe dọa, quấy rối hoặc công kích người khác vì danh tính của họ.</li>
        <li>Không đăng thư rác, nội dung lừa đảo hoặc mạo danh.</li>
        <li>Chỉ chia sẻ nội dung bạn có quyền sử dụng. Không công khai thông tin cá nhân của người khác khi chưa được đồng ý.</li>
        <li>Báo cáo thiện chí và mô tả cụ thể điều bạn cho là vi phạm.</li>
      </ul>
      <h2 className="section-title">Mức xử lý tài khoản</h2>
      <ul className="list-disc space-y-2 pl-5">
        <li>1 vụ vi phạm đã xác nhận: cảnh báo.</li>
        <li>2–3 vụ: hạn chế đăng bài 3 ngày.</li>
        <li>4–7 vụ: khóa tài khoản 10 ngày.</li>
        <li>Từ 8 vụ: khóa tài khoản vĩnh viễn.</li>
      </ul>
    </> : <>
      <p>Hãy bảo mật tài khoản và chỉ đăng nội dung bạn có quyền chia sẻ. Email tài khoản dùng cho xác minh, khôi phục và liên hệ về kiểm duyệt. Email tác giả không được hiển thị công khai trên bài viết.</p>
      <p>Số báo cáo đang chờ quyết định thứ tự kiểm tra. Chỉ quyết định kiểm duyệt mới có thể ẩn bài. Nhiều báo cáo về cùng một bài trong cùng vụ việc chỉ tính là một vi phạm khi quyết định được xác nhận.</p>
      <p>Tác giả có 14 ngày để kháng nghị một quyết định về bài viết. Admin khác với người xử lý ban đầu xét kháng nghị và ghi lý do. Bài chỉ bị ẩn sẽ tiếp tục ẩn nếu kháng nghị bị bác. Xóa vĩnh viễn cần admin thứ hai xác nhận.</p>
    </>}
  </main>;
}
