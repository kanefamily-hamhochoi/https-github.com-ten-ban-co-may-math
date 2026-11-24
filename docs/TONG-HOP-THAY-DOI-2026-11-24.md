# Tổng hợp thay đổi — phiên làm việc ngày 24/11/2026

Tài liệu này ghi lại **mọi thay đổi** trong phiên làm việc, **trạng thái hiện tại** của app trên Railway và **việc còn lại**, để phụ huynh kiểm tra lại và để phiên làm việc sau tiếp tục ngay.

> Không có key, token, mã PIN hay mật khẩu nào trong tài liệu này. Các giá trị bí mật nằm trong file `.env` trên máy (không đưa lên git) và trong tab **Variables** của Railway.

---

## 1. Trạng thái hiện tại

| Hạng mục | Trạng thái |
|---|---|
| App đang chạy | https://co-may-toan-7-app-production.up.railway.app |
| Railway | Project `co-may-toan-7`, service `co-may-toan-7-app`, môi trường `production` |
| Database | Postgres trên Railway (service `Postgres`), app nối qua `DB_URL = ${{Postgres.DATABASE_URL}}` |
| Bảo vệ truy cập | Có mã PIN gia đình (`APP_PIN`) + giới hạn số request theo IP |
| AI (Gemini) | Hoạt động; tự chuyển model khi model quá tải / hết hạn mức |
| Báo cáo Telegram | Hoạt động với **bot mới** (đã gửi tin nhắn thử thành công) |
| Học bài theo chương | 10 chương, có hình minh hoạ, ví dụ từng bước, 72 bài tập |
| Test | Backend 35 test đạt · Frontend 87 test đạt |

### Cách deploy (quan trọng)
- Deploy bằng lệnh **`railway up --service co-may-toan-7-app --ci`** chạy từ thư mục `co-may-math-tutor` (đã cài Railway CLI và đăng nhập trên máy này). Railway build bằng `Dockerfile`.
- Service **không** nối với GitHub. Nguồn "Function" (Bun) cũ do antigravity tạo **đã được gỡ**, và `dockerfilePath = Dockerfile`, nên đổi biến trong tab Variables sẽ tự build lại đúng cách (đã thử thành công).
- Bản cũ của antigravity (một app JavaScript nhúng trong start command) đã được thay hoàn toàn. Bản sao cấu hình cũ chỉ lưu tạm trên máy (thư mục scratchpad, có chứa token cũ đã bị thu hồi).

---

## 2. Các thay đổi theo nhóm

### 2.1. Bảo mật
- **Lỗ hổng đọc file tuỳ ý** (`/..%2F..%2F.env`, `//proc/self/environ`): đã chặn. Đường dẫn được `resolve()` rồi kiểm tra vẫn nằm trong thư mục `static`.
- **Không có đăng nhập:** mỗi phiên chat có **token ký HMAC** (`SECRET_KEY`). Không có token thì không gửi tin / không kết thúc phiên của người khác. Không tự tạo học sinh với id bất kỳ.
- **Mã PIN gia đình** (`APP_PIN`): mọi API `/api/*` cần header `X-App-Pin` đúng. Nhập sai 10 lần trong 15 phút bị khoá tạm.
- **Giới hạn request theo IP** (mỗi giờ): 30 buổi mới, 120 tin nhắn, 20 báo cáo, 300 lần mở bảng điều khiển, 60 lần nộp bài tập, 5 lần gửi Telegram thử. Lấy IP thật ở cuối `X-Forwarded-For` để chống giả mạo.
- **Spam Telegram:** nội dung báo cáo do server tự tính, client không gửi được chữ tuỳ ý; mỗi buổi chỉ gửi 1 lần.
- **CORS** đóng mặc định (chỉ mở cho `ALLOWED_ORIGINS`).
- **Ảnh tải lên:** chỉ nhận JPG/PNG/WEBP/HEIC, tối đa 10 MB.
- **Database:** không còn âm thầm chuyển sang SQLite khi Postgres lỗi; ghi rõ driver Postgres (SQLAlchemy 2.1 đổi mặc định).
- `.dockerignore` mới (không đưa `.env`, `*.db` vào image); Postgres cục bộ chỉ mở ở `127.0.0.1`.
- `index.html` gửi kèm `Cache-Control: no-cache` để điện thoại luôn nhận bản mới sau mỗi lần deploy.

### 2.2. AI Cô Mây (Gemini)
- Model cũ (`gemini-1.5-flash`, `gemini-2.5-pro`) đã ngừng → dùng danh sách model mới, thử lần lượt: `gemini-3.8-flash`, `3.6-flash`, `3.5-flash`, `3.5-flash-lite`, `3.1-flash-lite` (đổi được bằng `GEMINI_MODELS`).
- **Ghi nhớ model đang lỗi và bỏ qua tạm thời** (429 hết hạn mức: bỏ qua tới lúc Google cho phép lại; 503: 2 phút; treo/504: 5 phút). Tin nhắn giảm từ 40–70 giây xuống ~1–3 giây khi đã biết model nào hoạt động.
- Timeout 20 giây mỗi model; tắt cơ chế tự thử lại ẩn của thư viện; model Flash dùng `thinking_level=LOW` để trả lời nhanh hơn.
- Khi AI lỗi: báo thật "Cô Mây đang trục trặc", **không bịa** nhận xét bài làm (trước đây trả lời mẫu cố định, kể cả với ảnh trắng).
- Mỗi chế độ (Hỏi bài, Ôn bài, Kiểm tra nhanh, Chữa bài) có lời chào riêng và AI biết con đang ở chế độ nào.
- AI viết chữ thường (không Markdown/LaTeX) để hiển thị đúng trong khung chat.

### 2.3. Báo cáo phụ huynh, Sổ lỗi sai, tiến độ
- Báo cáo tính từ dữ liệu thật: thời gian học thật, chế độ học, điểm mạnh do AI tóm tắt từ hội thoại.
- **Phân tích buổi học bằng AI** khi kết thúc (JSON có cấu trúc): ghi **lỗi sai mới**, gạch **lỗi cũ đã sửa được**, ghi **chương đã luyện**.
- **Tự kết thúc buổi học bị bỏ dở** (im lặng quá 30 phút, chạy nền khi mở bảng điều khiển hoặc bắt đầu buổi mới).
- Bỏ dữ liệu giả: lỗi sai mẫu, Telegram ID mẫu `123456789`, tiến độ 80/45/20% giả. Script `backend/scripts/cleanup_placeholder_data.py` để dọn dữ liệu mẫu cũ (mặc định chỉ chạy thử, `--apply` mới ghi).
- Tiến độ chương = **số buổi đã luyện / 5** (gồm buổi chat được AI phân tích và lượt bài tập đúng ≥ 1/2). Hoàn thành chương khi đủ 5 buổi và không còn lỗi sai.
- Banner chỉ báo "đã gửi" khi Telegram gửi thành công.
- Telegram: thông báo lỗi rõ lý do (không lộ token), chỉ thử lại khi chưa kết nối được (tránh gửi trùng), ép IPv4 (IPv6 trên Railway không tới được Telegram), endpoint gửi tin thử `POST /api/reports/telegram-test` kèm chẩn đoán mạng.

### 2.4. Tính năng mới: Học bài theo chương
- Trang `/hoc` (danh sách 10 chương), `/hoc/:id` (bài giảng), `/hoc/:id/luyen-tap` (bài tập).
- Mỗi chương: 2–4 mục giải thích ngắn gọn, **hình minh hoạ SVG** (trục số, góc, đường song song, tam giác, biểu đồ, hình khối, xúc xắc, bảng), **ví dụ hiện lời giải từng bước**.
- **72 bài tập**: nhập số (chấp nhận `-1/4`, `−1/4`, `0,5`, đơn vị) hoặc trắc nghiệm. Sai lần 1 → gợi ý; sai lần 2 → lời giải từng bước. Nút "☁️ Hỏi Cô Mây" mở chat với đề bài điền sẵn.
- Kết quả lưu lên server: kỹ năng làm sai vào Sổ lỗi sai, làm đúng lần sau thì gạch; tính vào tiến độ chương.
- **Mọi đáp án số có phép tính kiểm tra độc lập (`check`)**, được test tự động.
- Bảng điều khiển: thẻ "📚 Học bài theo chương", lỗi sai có link "Ôn lại chương này", dòng tiến độ bấm được.

### 2.5. Sửa lỗi giao diện khác
- Chọn lại đúng ảnh vừa xoá giờ hoạt động (reset ô chọn file).
- Thêm icon PWA `icon-192.png`, `icon-512.png`.
- Thông báo lỗi kết nối / ảnh quá lớn hiển thị thành tin nhắn thay vì im lặng; khoá ô nhập sau khi kết thúc buổi.

---

## 3. Danh sách file chi tiết

### Backend — file mới
| File | Nội dung |
|---|---|
| `backend/app/core/security.py` | Token phiên chat ký HMAC (`make_session_token`, `require_session_token`) |
| `backend/app/core/access.py` | Giới hạn request theo IP, kiểm tra mã PIN gia đình |
| `backend/app/db/crud.py` | Tạo học sinh mặc định (id 1), áp dụng `PARENT_TELEGRAM_ID`, tạo danh sách 10 chương |
| `backend/app/services/session_service.py` | Kết thúc buổi học: phân tích AI, ghi sổ lỗi/tiến độ, lập & gửi báo cáo; tự đóng buổi bỏ dở |
| `backend/app/api/practice.py` | `POST /api/practice/{chapter_id}`: lưu kết quả bài tập, ghi/gạch Sổ lỗi sai |
| `backend/scripts/cleanup_placeholder_data.py` | Dọn dữ liệu mẫu cũ (chạy thử mặc định, `--apply` để ghi) |

### Backend — file sửa
| File | Thay đổi chính |
|---|---|
| `backend/app/main.py` | Chặn đọc file ngoài `static`; CORS theo `ALLOWED_ORIGINS`; PIN cho mọi router; `/api/auth/status`, `/api/auth/check`; `no-cache` cho `index.html`; logging |
| `backend/app/core/config.py` | Biến môi trường mới: `GEMINI_MODELS`, `GEMINI_TIMEOUT_SECONDS`, `SECRET_KEY`, `APP_PIN`, `PARENT_TELEGRAM_ID`, `STUDENT_NAME`, `ALLOWED_ORIGINS`, `MAX_UPLOAD_MB`, `ABANDONED_SESSION_MINUTES`; bỏ mật khẩu mặc định |
| `backend/app/core/prompts.py` | Lời chào theo chế độ, thông báo AI lỗi trung thực, `build_system_instruction` (chế độ + quy tắc định dạng) |
| `backend/app/db/models.py` | Bảng mới `chapter_practice`, `practice_attempts` |
| `backend/app/db/session.py` | Không tự chuyển sang SQLite; `normalize_db_url` ghi rõ driver Postgres |
| `backend/app/api/chat.py` | Chọn chế độ, token phiên, kiểm tra ảnh, không lưu câu báo lỗi của AI, chạy nền đóng buổi bỏ dở |
| `backend/app/api/report.py` | Báo cáo dùng `session_service`; endpoint gửi Telegram thử + chẩn đoán |
| `backend/app/api/dashboard.py` | Tiến độ thật (buổi chat + lượt bài tập), bỏ lỗi sai giả, chạy nền đóng buổi bỏ dở |
| `backend/app/schemas/chat_schema.py` | `mode`, `session_token`, `ai_ok` |
| `backend/app/schemas/user_schema.py` | Báo cáo chỉ nhận `session_id` + `session_token`; tiến độ có `sessions_count`, `sessions_target` |
| `backend/app/services/gemini_service.py` | Danh sách model dự phòng, bỏ qua model lỗi, timeout, thinking LOW, phân tích buổi học (JSON) |
| `backend/app/services/notify_service.py` | Báo cáo không còn câu bịa, lỗi Telegram rõ lý do, thử lại an toàn, ép IPv4, chẩn đoán mạng |
| `backend/tests/test_backend.py` | Viết lại: 35 test (bảo mật, chế độ, model dự phòng, báo cáo, sổ lỗi, tiến độ, PIN, giới hạn request, bài tập, Telegram) |
| `backend/static/*` | Bản build frontend mới + icon PWA (Railway phục vụ trực tiếp thư mục này) |

### Frontend — file mới
| File | Nội dung |
|---|---|
| `frontend/src/utils/answer.js` | Đọc & chấm đáp án số (phân số, thập phân dấu phẩy, dấu trừ dài, đơn vị) |
| `frontend/src/components/MathText.jsx` | Hiển thị `[[a/b]]` thành phân số xếp chồng, `**đậm**` |
| `frontend/src/components/PinGate.jsx` | Màn hình nhập mã PIN gia đình |
| `frontend/src/components/figures/Figure.jsx` | Tất cả hình minh hoạ SVG |
| `frontend/src/content/chapters1to5.js` | Nội dung + bài tập chương I–V |
| `frontend/src/content/chapters6to10.js` | Nội dung + bài tập chương VI–X |
| `frontend/src/content/index.js` | Gộp 10 chương, `getChapter(id)` |
| `frontend/src/pages/LessonList.jsx` | Trang danh sách chương |
| `frontend/src/pages/LessonPage.jsx` | Trang bài giảng (ví dụ hiện từng bước) |
| `frontend/src/pages/PracticePage.jsx` | Trang bài tập thực hành |
| `frontend/src/__tests__/lessons.test.jsx` | 80 test: kiểm tra mọi đáp án, mọi hình, luồng làm bài |
| `frontend/public/icon-192.png`, `icon-512.png` | Icon PWA |

### Frontend — file sửa
| File | Thay đổi chính |
|---|---|
| `frontend/src/App.jsx` | Bọc `PinGate`; route `/hoc`, `/hoc/:chapterId`, `/hoc/:chapterId/luyen-tap` |
| `frontend/src/services/api.js` | Gửi chế độ, token phiên, mã PIN; `savePractice`, `fetchAuthStatus`, `checkPin` |
| `frontend/src/hooks/useChat.js` | Token phiên, chế độ, báo lỗi thành tin nhắn, khoá sau khi kết thúc |
| `frontend/src/pages/ChatRoom.jsx` | Gửi đúng chế độ, banner báo cáo trung thực, điền sẵn câu hỏi từ `?q=` |
| `frontend/src/pages/Dashboard.jsx` | Thẻ "Học bài theo chương", link ôn chương, tiến độ "N/5 buổi", bỏ dữ liệu giả |
| `frontend/src/components/CameraPicker.jsx` | Reset ô chọn file |
| `frontend/src/__tests__/frontend.test.jsx` | Thêm test PIN, chọn lại ảnh, tiến độ |

### Cấu hình & tài liệu
| File | Thay đổi |
|---|---|
| `.dockerignore` (mới) | Không đưa `.env`, `*.db`, cache, test vào image |
| `.gitignore` | Thêm `frontend/dist/`, `*.log`, `.railway/` |
| `docker-compose.yml` | Postgres cục bộ chỉ mở ở `127.0.0.1` |
| `backend/alembic.ini` | Bỏ mật khẩu database thật khỏi `sqlalchemy.url`, thay bằng giá trị mẫu (`alembic/env.py` luôn dùng `DB_URL`) |
| `render.yaml` | Khai báo `SECRET_KEY` (tự tạo), `PARENT_TELEGRAM_ID`, `APP_PIN` |
| `README.md` | Bảng biến môi trường, giới hạn request, nâng cấp & dọn dữ liệu mẫu |
| `docs/TONG-HOP-THAY-DOI-2026-11-24.md` (mới) | Tài liệu này |

---

## 4. Biến môi trường trên Railway (service `co-may-toan-7-app`)
`GEMINI_API_KEY`, `TELEGRAM_TOKEN` (bot mới), `PARENT_TELEGRAM_ID`, `APP_PIN`, `SECRET_KEY`, `DB_URL` (= `${{Postgres.DATABASE_URL}}`), `ABANDONED_SESSION_MINUTES` (=30), `DEPLOY_CHECK` (biến thử, xoá được). Xem bảng đầy đủ trong `README.md`.

## 5. Chạy test
- Backend: `cd backend` rồi `pytest -q` (cần đặt `DB_URL=sqlite:///...`, `GEMINI_API_KEY=dummy` để không gọi AI thật).
- Frontend: `cd frontend` rồi `npm install` và `npx vitest run`. Build: `npm run build`, sau đó chép `dist/` vào `backend/static/` trước khi deploy.

## 6. Lưu ý cho phiên sau
- Mạng ở nhà **không vào được Telegram** (bị chặn), nên kiểm tra Telegram phải qua server: `POST /api/reports/telegram-test` (kèm header `X-App-Pin`).
- Gemini key đang dùng **gói miễn phí** (~20 lượt/ngày cho mỗi model Flash). Bật thanh toán trong Google AI Studio nếu muốn Cô Mây luôn dùng model tốt nhất.
- Bot Telegram cũ bị chặn "Too Many Requests" liên tục; đã chuyển sang bot mới.

## 7. Việc còn lại / gợi ý
1. **Đổi mã PIN** (mã hiện tại đã được gửi trong khung chat): sửa `APP_PIN` trong tab Variables của Railway.
2. Xoá biến thử `DEPLOY_CHECK` trên Railway (không bắt buộc).
3. Đưa repo git lên GitHub (private) để có bản sao lưu: tạo repo trống rồi `git remote add origin <link>` và `git push -u origin main`.
4. Gợi ý tính năng: thêm bài tập (có thể để Cô Mây ra thêm bài tương tự), lịch sử các buổi học cho phụ huynh, nhiều học sinh trong một gia đình.
