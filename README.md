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

- Node.js (v18+ recommended)
- MongoDB (hoặc MongoDB Atlas)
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

## Biến môi trường

Tạo file `.env` trong thư mục `server` với các biến tối thiểu sau:

- **CONNECTION_STRING**: Chuỗi kết nối MongoDB
- **PORT**: Port cho server (mặc định 5000 nếu bỏ trống)
- **CLOUD_NAME**: Cloudinary cloud name
- **API_KEY**: Cloudinary API key
- **API_SECRET**: Cloudinary API secret
- **GEMINI_API_KEY**: Khóa Google Gemini (sử dụng `@google/genai`)
- **JWT_ACCESS_TOKEN**: Secret cho access token
- **JWT_REFRESH_TOKEN**: Secret cho refresh token
- **EMAIL_USER**: Email dùng để gửi mail (nodemailer)
- **EMAIL_PASS**: Mật khẩu / app password cho email

Ví dụ `.env` (đặt giá trị tương ứng):

```env
CONNECTION_STRING=mongodb://...
PORT=5000
CLOUD_NAME=your_cloud_name
API_KEY=your_cloudinary_key
API_SECRET=your_cloudinary_secret
GEMINI_API_KEY=your_gemini_key
JWT_ACCESS_TOKEN=some_access_secret
JWT_REFRESH_TOKEN=some_refresh_secret
EMAIL_USER=youremail@gmail.com
EMAIL_PASS=your_email_password
```

## Các script chính

- Frontend: xem [client/package.json](client/package.json)
  - `npm run dev` — chạy Vite dev server
  - `npm run build` — build production

- Backend: xem [server/package.json](server/package.json)
  - `npm run dev` — chạy server với `node --watch index.js`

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

- Build frontend: `cd client && npm run build`
- Triển khai thư mục build lên hosting tĩnh (Netlify, Vercel, S3, ...)
- Triển khai server lên VPS/Heroku/Render với các biến môi trường đã cấu hình.

## Góp ý & Phát triển

- Cần thêm: tests, CI, triển khai production-ready (PM2/pm2-runtime, logging), rate limiting, validation chặt chẽ hơn.
