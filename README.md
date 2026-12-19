# Blog Project

## Giới thiệu

Ứng dụng Blog full-stack gồm client (React + Vite) và server (Node.js + Express). Ứng dụng hỗ trợ quản lý bài viết, danh mục, upload file (Cloudinary), xác thực người dùng, và tạo nội dung bằng AI (Google Gemini).

## Tech Stack

- **Frontend**: React, Vite, Tailwind CSS, TipTap, Zustand
- **Backend**: Node.js, Express, MongoDB, Mongoose
- **Upload**: Cloudinary
- **AI**: Google Gemini via `@google/genai`
- **Authentication**: JWT
- **Email**: Nodemailer

## Tính năng chính

- Quản lý bài viết: tạo, sửa, xóa, xem chi tiết
- Quản lý danh mục
- Upload hình ảnh/file lên Cloudinary
- Xác thực (SignUp / SignIn / Verify / Forgot password)
- Tạo nội dung bài viết bằng AI (API nội bộ gọi Google Gemini)

## Yêu cầu trước khi cài đặt

- Node.js 22.12 trở lên
- MongoDB replica set (Docker Compose bên dưới, hoặc MongoDB Atlas)
- Tài khoản Cloudinary để upload file
- Khóa Google Gemini (GEMINI_API_KEY)

## Cài đặt & chạy (Local)

1. Clone repo và vào thư mục gốc:

```bash
git clone <repo-url>
cd Blog
```

2. Client:

```bash
cd client
npm install
npm run dev
```

3. Server:

```bash
cd server
npm install
npm run dev
```

Sau khi chạy, frontend mặc định sẽ ở `http://localhost:5173` và backend ở `http://localhost:5000` (hoặc port trong `process.env.PORT`).

## Chạy MongoDB bằng Docker

Sao chép `.env.example` thành `.env` ở thư mục gốc và thay mật khẩu mẫu bằng mật khẩu riêng. Sau đó chạy:

```bash
docker compose up -d --wait mongo
```

Trong `server/.env`, đặt `CONNECTION_STRING=mongodb://blog_admin:YOUR_PASSWORD@127.0.0.1:27017/blog?authSource=admin&directConnection=true`. Đổi tên người dùng và mật khẩu theo `.env` ở thư mục gốc. Nếu có ký tự đặc biệt trong thông tin đăng nhập, mã hóa chúng theo cú pháp URL. Compose chỉ mở cổng MongoDB trên localhost và lưu dữ liệu trong volume `mongo-data`.

Compose khởi tạo replica set một nút `blog-rs` để hỗ trợ transaction khi lưu bài và xóa tài nguyên. Nếu đang dùng volume MongoDB từ phiên bản cũ, hãy sao lưu trước, giữ nguyên volume và thông tin đăng nhập rồi chạy lại Compose. Không dùng `down --volumes` khi nâng cấp volume có dữ liệu. URI từ máy host dùng `directConnection=true`; ứng dụng chạy cùng mạng Docker có thể kết nối qua `mongo:27017`. Production cần replica set hoặc cluster có hỗ trợ transaction.

Mỗi tài khoản có thể tạo tối đa 4 bài mỗi ngày theo giờ Việt Nam. Tài khoản đã xác minh cần 250 coin để dùng AI và có tối đa 4 lượt thành công mỗi ngày. Gemini lỗi hoặc trả nội dung rỗng thì hệ thống hoàn coin và lượt trong ngày. Khoản giữ coin hết hạn sau 2 phút được đối soát lúc API khởi động và mỗi 15 giây.

`POST_COIN_REWARDS=true` bật thưởng 5 coin cho bài mới đủ điều kiện của tài khoản đã xác minh. Cờ mặc định tắt, không tính thưởng cho bài cũ. Trang cá nhân có số dư, lịch sử coin, ảnh đại diện và danh sách theo dõi. Hộp thông báo hiển thị lượt theo dõi mới, bài mới từ người đang theo dõi và việc kiểm duyệt bài của mình. Mục Phổ biến trên trang chủ xếp bài theo số lượt thích.

## Biến môi trường

Sao chép `server/.env.example` thành `server/.env`. Backend cần `CONNECTION_STRING`, `JWT_ACCESS_TOKEN` và `JWT_REFRESH_TOKEN` để khởi động. Dùng hai JWT secret riêng. Điền khóa Cloudinary, Gemini và thông tin SMTP cho các tính năng tương ứng.

Trong môi trường phát triển, frontend gọi `/api/v1` qua proxy Vite tới `http://localhost:5000`. Nếu backend nghe cổng khác, sao chép `client/.env.example` thành `client/.env` và đặt `API_PROXY_TARGET` tương ứng.

## Các script chính

- Frontend: xem [client/package.json](client/package.json)
  - `npm run dev` — chạy Vite dev server
  - `npm run build` — build production

- Backend: xem [server/package.json](server/package.json)
  - `npm run dev` — chạy server với `node --watch index.js`
  - `npm start` — chạy backend khi triển khai.
  - `npm test` — chạy kiểm thử. Đặt `BLOG_TEST_MONGODB_URI` để chạy thêm kiểm thử tích hợp; bộ test tự tạo và xóa một database tạm trên MongoDB replica set được chỉ định.

## REST API chính (đường dẫn cơ bản)

- `POST /api/v1/auth/...` — xác thực & người dùng
- `GET/POST /api/v1/category` — quản lý danh mục
- `POST /api/v1/file` — upload file
- `GET/POST /api/v1/post` — quản lý bài viết
- `POST /api/v1/ai/generate-content` — tạo nội dung HTML bằng AI

Lưu ý: server hiện đang đăng ký các route trong `server/app.js` và sử dụng base path `/api/v1`.

## Cấu trúc thư mục chính

- **client/** — frontend (React + Vite)
- **server/** — backend (Express)
  - `config/` — cấu hình DB, Cloudinary
  - `controllers/` — xử lý request
  - `models/` — Mongoose models
  - `routes/` — định nghĩa route
  - `servives/` — service (kết nối AI)
  - `utils/` — helper (JWT, email...)

Chi tiết hơn: xem cấu trúc đã có trong workspace.

## Lưu ý bảo mật

- Không commit `.env` chứa secret lên Git.
- Sử dụng biến môi trường an toàn cho production (e.g., Secrets manager, CI/CD secrets).

## Triển khai

1. Trong `client`, chạy `npm ci` và `npm run build`. Phục vụ `client/dist` qua HTTPS. Cấu hình các URL giao diện như `/posts/123` trả về `index.html` để React Router xử lý.
2. Trong `server`, chạy `npm ci --omit=dev` và `npm start` với `NODE_ENV=production`, `PORT` và các biến bảo mật được cấp lúc chạy. Backend chỉ nhận kết nối sau khi MongoDB sẵn sàng.
3. Trên cùng tên miền HTTPS, chuyển tiếp `/api/` tới Express và giữ nguyên đường dẫn. Nếu có đúng một reverse proxy đứng trước Express và cổng backend chỉ mở cho proxy, đặt `TRUST_PROXY_HOPS=1` để giới hạn tần suất dùng IP khách đúng. Nếu frontend và API dùng hai origin cùng site, đặt `VITE_API_BASE_URL` trước khi build (ví dụ `https://api.example.com/api/v1`) và thêm origin frontend chính xác vào `CLIENT_ORIGINS` trên server. Có thể khai báo nhiều origin bằng dấu phẩy. Refresh cookie hiện dùng `SameSite=Lax` nên cấu hình khác site cần thay đổi cơ chế cookie.
4. Dùng `GET /healthz` trên backend để kiểm tra readiness. Endpoint trả 200 khi MongoDB đã kết nối và 503 khi chưa sẵn sàng. Lên lịch sao lưu trên máy chủ MongoDB hoặc bật dịch vụ sao lưu của nhà cung cấp và kiểm tra phục hồi trên database riêng.
5. Trước khi mở cho người dùng, xác nhận HTTPS và proxy trên tên miền thật, cấu hình MongoDB hỗ trợ transaction, kiểm tra phục hồi từ bản sao lưu của môi trường đích và thử luồng OTP, tải ảnh, Gemini với tài khoản dịch vụ sẽ dùng. Nếu mở hệ thống thưởng bài, bật `POST_COIN_REWARDS=true` và xác nhận một bài đủ điều kiện tạo đúng một giao dịch +5 coin.

API liệt kê bài viết và danh mục mặc định trả 10 mục mỗi trang, hỗ trợ tối đa 50 mục mỗi lần. Khi nhiều bản ghi có cùng thời điểm cập nhật, thứ tự được xác định thêm theo ID. Giá trị tìm kiếm được hiểu là văn bản và giới hạn 100 ký tự.

GitHub Actions chạy lint, build frontend và kiểm thử backend với MongoDB. Các dịch vụ Cloudinary, Gemini và SMTP không tham gia bộ kiểm thử CI.
