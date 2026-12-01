# Bộ Slide Thuyết Trình Hệ Thống VEXE (HTML/CSS/JS)

Thư mục này chứa bộ **18 slide thuyết trình** cho đồ án **Hệ Thống Đặt Vé Xe Khách Thông Minh VEXE** — chạy trực tiếp trên trình duyệt (không cần cài PowerPoint), có sẵn ảnh chụp màn hình thật kèm khung highlight từ `dogo-test-automation`, ghi chú thuyết trình chi tiết từng slide và mã nguồn dẫn chứng cho các phần trọng tâm (**Vector AI**, **Tracking hành vi**, **Recommendation 6 Persona**, **Redis Seat Hold**, **Granular RBAC**).

---

## 1. Cách mở thuyết trình nhanh (30 giây)

### Cách 1: Mở trực tiếp file HTML (không cần chạy server)
- Mở thư mục `Nhom01_WWW_Frontend/presentation/`
- Nhấp đúp file **`index.html`** bằng Chrome hoặc Microsoft Edge.
- Toàn bộ ảnh nằm cục bộ trong `assets/shots/` nên chạy hoàn toàn offline.

### Cách 2: Mở qua Vite dev server (tiện chuyển tab sang Live Demo)
Nếu đang chạy Frontend (`npm run dev`), mở trực tiếp:
```text
http://localhost:5173/presentation/index.html
```

---

## 2. Phím tắt khi thuyết trình

| Phím tắt | Chức năng |
| :--- | :--- |
| `→` / `Space` / `PageDown` | Chuyển slide tiếp theo |
| `←` / `PageUp` | Quay lại slide trước |
| `Home` / `End` | Về slide đầu / cuối |
| **`L`** | **Đổi Nền Sáng / Nền Tối** *(mặc định là Nền Sáng kiểu Swiss-Grid để ảnh chụp giao diện VEXE nổi bật trên máy chiếu; bấm `L` nếu muốn chiếu Nền Tối trong phòng tối)* |
| **`N`** | Bật / tắt **Ghi chú thuyết trình** (kịch bản nói + thời lượng gợi ý cho từng slide) |
| **`G`** | Mở **Mục lục 18 slide** để nhảy nhanh đến bất kỳ phần nào khi giảng viên hỏi Q&A |
| **`T`** / **`R`** | Bắt đầu–tạm dừng / đặt lại đồng hồ bấm giờ |
| **`F`** | Toàn màn hình (Fullscreen) |
| **Click vào ảnh chụp** | Phóng to toàn màn hình (Lightbox) để giảng viên soi kỹ giao diện (`Esc` để đóng) |
| **`?`** | Mở bảng trợ giúp phím tắt |

### Xuất file PDF nộp giảng viên
1. Mở `index.html` trên Chrome/Edge (bấm `L` nếu muốn xuất nền sáng).
2. Nhấn **`Ctrl + P`** → chọn đích **Save as PDF**.
3. Chọn **Landscape (Ngang)**, Margins: **None**, bật **Background graphics** → bấm **Save**.

---

## 3. Cấu trúc 18 Slide (~15–18 phút)

1. **Slide 01–02 · Mở đầu & Kiến trúc 3 tầng:** Tổng quan hệ thống, số liệu thật & 16 module Backend.
2. **Slide 03–07 · Luồng Đặt Vé Khách Hàng (tuần tự 5 bước):** Trang chủ → Tìm kiếm & Bộ lọc → Sơ đồ ghế 2 tầng & Redis Lock 5 phút (`SeatHoldRedisServiceImpl.java`) → Thanh toán & E-Ticket QR ZXing → Lịch sử vé, đổi/hủy vé & Quầy POS/Check-in.
3. **Slide 08–11 · TRỌNG TÂM 1 — Vector AI & Trợ Lý Chatbot:**
   - Kiến trúc Spring AI + PostgreSQL `pgvector` (`text-embedding-3-small` 1536d, HNSW Cosine, `VietnameseLocationNormalizer`).
   - Pipeline nạp vector tăng dần idempotent (`VectorIngestionService.java`, `batch-size = 50`).
   - Chatbot RAG + **Security Whitelist Firewall** + **6 Intents** (`ChatbotService.java`, `ChatIntentClassifier.java`).
   - Luồng đặt vé & hủy vé hội thoại đa bước (`BookingAssistantService.java`).
4. **Slide 12–15 · TRỌNG TÂM 2 — Tracking Hành Vi & Gợi Ý Cá Nhân Hóa:**
   - Tiêu chí đo hiện diện (`ONLINE ≤ 120s`, `IDLE 120–300s`, `OFFLINE > 300s`) & Active/Idle Dwell Time (`TrackingServiceImpl.java`).
   - Phân tích nguồn lưu lượng & phễu tương tác thực tế (`369+` phiên, `1.258+` lượt xem, `923+` tương tác).
   - **Identity Stitching** (gộp khách vãng lai → thành viên) & **3 quy tắc tách hành trình động A–Z**.
   - **6 cụm Persona**, **Dual-Anchor GPS** (4 kịch bản) & công thức lai `0.60 × Persona + 0.40 × pgvector + GPS (±0.35/-0.25)` (`RecommendationServiceImpl.java`).
5. **Slide 16–17 · Tóm gọn Quản Trị Admin:** Ma trận phân quyền **27 quyền CRUD × 8 phân hệ**, Báo cáo đối soát tách thu thật/demo + Xuất Excel/PDF, Hàng đợi duyệt hủy vé & Audit Log.
6. **Slide 18–19 · Tổng kết, Kiểm thử & Kho Video Demo (Combobox):** Kết quả test tự động (`70/70` Unit Test · `49/49` E2E RBAC · `95/95` Verify) và **Slide 19 (phím `V`)** cho phép chọn nhanh từ Combobox để phát trực tiếp 7 video demo MP4 không tiếng (bao gồm Chatbot Vector RAG & Tracking/Hybrid AI).

---

## 4. Tùy chỉnh nhanh cho nhóm

- **Sửa tên thành viên / ngày báo cáo ở Slide 01:** Mở `index.html`, tìm thẻ `<div class="hero-foot">` (khoảng dòng 75) và chỉnh trực tiếp nội dung.
- **Chụp lại toàn bộ 16 ảnh màn hình có highlight** (khi có giao diện mới):
  1. Đảm bảo Backend (`http://127.0.0.1:8080`) và Frontend (`http://127.0.0.1:5173`) đang chạy.
  2. Chạy lệnh:
     ```bash
     node Nhom01_WWW_Frontend/presentation/scripts/capture-slides.mjs
     ```
  3. Ảnh mới sẽ tự động ghi đè vào `presentation/assets/shots/`.

---

## 5. Tài khoản Demo nhanh (dùng khi giảng viên yêu cầu Live Demo)

- **Admin (Toàn quyền):** `admin@vexe.vn` / `123456` (đăng nhập tại `/login/admin`)
- **Nhân viên điều phối:** `staff3@vexe.vn` / `123456` (đăng nhập tại `/login/admin`)
- **Khách hàng (có đủ lịch sử đặt vé & 33+ phiên tracking):** `luutrungnghia19012003@gmail.com` / `123456` (đăng nhập tại `/login`)
- **Lịch chuyến xe mẫu:** Đã có sẵn 64 chuyến rải đều từng ngày từ `30/11/2026` đến `10/12/2026` trên các tuyến chính (TP.HCM ⇌ Đà Lạt, TP.HCM ⇌ Phú Yên, TP.HCM ⇌ Nha Trang, TP.HCM ⇌ Vũng Tàu, TP.HCM ⇌ Cần Thơ, Hà Nội → Sapa).
