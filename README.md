# 🚌 VEXE — Hệ Thống Đặt Vé Xe Khách Trực Tuyến (Frontend)

![React](https://img.shields.io/badge/React-19-blue.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0-blue.svg)
![Vite](https://img.shields.io/badge/Vite-8.2-purple.svg)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC.svg)
![Zustand](https://img.shields.io/badge/Zustand-5.0-orange.svg)

> **Đồ án môn học:** Lập trình WWW (Java) — **Nhóm 01** (Khoa CNTT, ĐH Công nghiệp TP.HCM)  
> **Mô tả:** Giao diện Web React + TypeScript cho hành khách (tìm chuyến, chọn ghế 2 tầng, giữ chỗ 5 phút, thanh toán QR, Chatbot AI, gợi ý cá nhân hóa) và nhân viên nhà xe (bán vé quầy, soát vé QR, phân quyền 27 CRUD, giám sát hành vi, báo cáo Excel/PDF).

---

## ⚙️ Yêu Cầu Môi Trường

- **Node.js** `18+` (khuyên dùng `20+` hoặc `22+`)
- **Backend VEXE** đang chạy tại `http://localhost:8080`

---

## 🚀 Cài Đặt & Chạy Nhanh

```bash
# 1. Cài đặt dependencies
npm install

# 2. (Tùy chọn) Tạo file .env nếu Backend chạy khác cổng 8080
# VITE_API_BASE_URL=http://localhost:8080/api

# 3. Chạy dev server
npm run dev
```

- Ứng dụng chạy tại: **http://localhost:5173**
- Bộ Slide thuyết trình HTML/CSS: **http://localhost:5173/presentation/index.html** (hoặc mở trực tiếp `presentation/index.html`, xem hướng dẫn tại `presentation/README.md`).

---

## 🧪 Kiểm Tra Build & Lint

```bash
# Kiểm tra TypeScript + đóng gói Vite
npm run build

# Kiểm tra lint
npm run lint
```

---

## 🔐 Tài Khoản Demo

- **Cổng Khách hàng (`/login`):** `luutrungnghia19012003@gmail.com` / `123456`
- **Cổng Quản trị (`/login/admin`):** `admin@vexe.vn` / `123456` · hoặc `staff3@vexe.vn` / `123456`
