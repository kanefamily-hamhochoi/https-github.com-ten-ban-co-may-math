# Gia Sư Toán 7 - Cô Mây (Android/PWA)

Ứng dụng gia sư Toán học tập trung (Progressive Web App / Android Web-view) dành cho học sinh lớp 7 (chương trình Kết nối tri thức với cuộc sống). Tích hợp AI Gemini 2.5 Pro/Flash đóng vai trò "Cô Mây" - gia sư Socratic kiên nhẫn.

## 1. Cấu trúc dự án

```text
co-may-math-tutor/
├── .env                          # Biến môi trường (GEMINI_API_KEY, DB_URL, TELEGRAM_TOKEN)
├── docker-compose.yml            # Cấu hình chạy nhanh PostgreSQL Database cục bộ
├── README.md                     # Tài liệu hướng dẫn setup cho dev
├── backend/                      # PYTHON FASTAPI BACKEND
└── frontend/                     # REACT.JS VITE FRONTEND (PWA)
```

## 2. Hướng dẫn cài đặt & Chạy dự án

### 2.0. Biến môi trường (`.env` khi chạy máy, hoặc cấu hình trên Render/Railway)

| Biến | Bắt buộc | Ý nghĩa |
|---|---|---|
| `GEMINI_API_KEY` | Có | API key Google Gemini |
| `SECRET_KEY` | Có (production) | Chuỗi ngẫu nhiên dài để ký token phiên học. Thiếu thì mỗi lần server khởi động lại, các buổi học đang mở sẽ mất hiệu lực. Tạo bằng `python -c "import secrets; print(secrets.token_hex(32))"` |
| `DB_URL` | Production | URL PostgreSQL. Không đặt thì dùng SQLite cục bộ `comay_local.db`. Đã đặt mà không kết nối được thì server báo lỗi (không âm thầm chuyển sang SQLite) |
| `TELEGRAM_TOKEN` | Không | Bot token để gửi báo cáo cho phụ huynh |
| `PARENT_TELEGRAM_ID` | Không | Telegram chat ID của phụ huynh. Để trống thì không gửi báo cáo |
| `STUDENT_NAME` | Không | Tên học sinh hiển thị (mặc định "Bảo Ngọc") |
| `GEMINI_MODELS` | Không | Danh sách model, thử lần lượt khi model trước lỗi/quá tải. Mặc định `gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash` |
| `GEMINI_TIMEOUT_SECONDS` | Không | Thời gian chờ tối đa mỗi model (mặc định 30) |
| `MAX_UPLOAD_MB` | Không | Dung lượng ảnh tối đa (mặc định 10) |
| `ALLOWED_ORIGINS` | Không | Chỉ cần khi frontend chạy ở domain khác backend (phân tách bằng dấu phẩy) |
| `APP_PIN` | Nên đặt khi đưa lên mạng | Mã PIN gia đình. Đặt thì app hỏi PIN một lần trên mỗi thiết bị (nhập sai 10 lần bị khoá 15 phút). Để trống thì ai có địa chỉ app cũng dùng được |

Giới hạn request theo IP (mỗi giờ): 30 buổi học mới, 120 tin nhắn, 20 báo cáo, 300 lần mở bảng điều khiển. Bộ đếm nằm trong bộ nhớ, nên chỉ chạy **1 tiến trình** uvicorn (như cấu hình hiện tại).

Sổ lỗi sai và tiến độ chương được AI cập nhật khi con bấm "Kết thúc buổi học": ghi lỗi mới, đánh dấu lỗi cũ con đã sửa được, và cộng một buổi luyện cho các chương đã học (đủ 5 buổi và không còn lỗi là hoàn thành chương). Nếu con đóng app mà không bấm nút, buổi học im lặng quá `ABANDONED_SESSION_MINUTES` phút (mặc định 30) sẽ được tự kết thúc, phân tích và gửi báo cáo vào lần mở app tiếp theo (buổi con chưa gửi gì thì đóng lặng lẽ, không báo cáo).

### Nâng cấp từ phiên bản cũ: dọn dữ liệu mẫu

Bản cũ tự tạo liên hệ phụ huynh giả (Telegram `123456789`) và một lỗi sai giả trong database. Sau khi deploy bản mới, chạy **một lần** trong shell của server (Render/Railway):

```bash
cd backend
python -m scripts.cleanup_placeholder_data          # chạy thử: chỉ liệt kê sẽ dọn gì
python -m scripts.cleanup_placeholder_data --apply  # thực hiện
```

Sau đó đặt `PARENT_TELEGRAM_ID` để báo cáo gửi đúng phụ huynh (app tự cập nhật cho học sinh mặc định ở lần mở tiếp theo).

### 2.1. Khởi chạy Database (PostgreSQL)
```bash
docker-compose up -d
```

### 2.2. Cài đặt và chạy Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

### 2.3. Cài đặt và chạy Frontend (React + Vite PWA)
```bash
cd frontend
npm install
npm run dev
```

## 3. Chạy Kiểm thử (Testing)

### Backend Tests (Pytest)
```bash
cd backend
.venv\Scripts\pytest -v
```

### Frontend Tests (Vitest)
```bash
cd frontend
npm run test
```
