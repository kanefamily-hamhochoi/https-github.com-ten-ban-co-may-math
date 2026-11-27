import logging
from pathlib import Path
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.core.access import require_app_pin
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from app.core.config import settings
from app.db.session import engine
from app.db.models import Base
from app.api import chat, dashboard, parent, practice, report

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API cho ứng dụng Gia Sư Toán 7 - Cô Mây (Socratic AI Tutor)",
    version="1.0.0",
)

# Frontend được phục vụ cùng domain nên không cần CORS. Chỉ mở cho các origin khai báo trong ALLOWED_ORIGINS.
if settings.ALLOWED_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=False,
        allow_methods=["GET", "POST", "DELETE"],
        allow_headers=["Content-Type", "X-App-Pin"],
    )

pin_protected = [Depends(require_app_pin)]
app.include_router(chat.router, dependencies=pin_protected)
app.include_router(dashboard.router, dependencies=pin_protected)
app.include_router(report.router, dependencies=pin_protected)
app.include_router(practice.router, dependencies=pin_protected)
app.include_router(parent.router, dependencies=pin_protected)


@app.get("/health")
def health_check():
    return {"status": "ok", "service": settings.PROJECT_NAME}


@app.get("/api/auth/status")
def auth_status():
    """Cho frontend biết có cần hỏi mã PIN gia đình hay không."""
    return {"pin_required": bool(settings.APP_PIN)}


@app.get("/api/auth/check", dependencies=pin_protected)
def auth_check():
    """Trả 200 nếu mã PIN (header X-App-Pin) đúng, 401 nếu sai."""
    return {"ok": True}


STATIC_DIR = (Path(__file__).resolve().parent.parent / "static").resolve()

if (STATIC_DIR / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(STATIC_DIR / "assets")), name="assets")


@app.get("/{full_path:path}")
def serve_pwa_frontend(full_path: str):
    if full_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not Found")
    if STATIC_DIR.exists():
        # resolve() rồi kiểm tra vẫn nằm trong STATIC_DIR: chặn "../" và đường dẫn tuyệt đối (vd. //proc/self/environ).
        candidate = (STATIC_DIR / full_path).resolve()
        if full_path and candidate.is_relative_to(STATIC_DIR) and candidate.is_file():
            return FileResponse(str(candidate))
        index_file = STATIC_DIR / "index.html"
        if index_file.is_file():
            # no-cache: trình duyệt luôn hỏi lại index.html nên nhận đúng bản JS mới sau mỗi lần deploy.
            return FileResponse(str(index_file), headers={"Cache-Control": "no-cache"})
    return {"status": "ok", "service": settings.PROJECT_NAME}
