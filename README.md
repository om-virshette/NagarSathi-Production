# NagarSathi – AI-Powered Civic Complaint Portal

Full-stack civic complaint portal with **Citizen**, **Department Staff**, **Worker**, and **Admin** workflows, built with **React + Vite** and **Django REST Framework + SimpleJWT**, configured for **Render Free Tier** deployment using **Render PostgreSQL**, **WhiteNoise**, **Cloudinary**, and **YOLO11 CPU inference hooks**.

---

## Render Blueprint Architecture (`render.yaml`)

1. **`nagarsathi-db` (Render PostgreSQL — Free Plan)**
   - Connected automatically to the backend via `DATABASE_URL`.
2. **`nagarsathi-backend` (Render Web Service — Python, Free Plan)**
   - **Build Command**: `bash build.sh` (installs `requirements.txt`, runs `collectstatic --noinput`, and runs `migrate --noinput`)
   - **Start Command**: `gunicorn nagarsathi.wsgi:application --bind 0.0.0.0:$PORT --workers 1 --threads 4 --timeout 120 --preload`
   - **Health Check**: `/api/health/` (lightweight HTTP 200; DB readiness at `/api/ready/`)
3. **`nagarsathi-frontend` (Render Static Site — Free Plan)**
   - **Root Directory**: `nagarsathi-frontend`
   - **Build Command**: `npm ci && npm run build`
   - **Publish Directory**: `dist`
   - **SPA Rewrite**: `/*` ? `/index.html`

---

## Persistent Image Storage (Cloudinary Free Tier)

Render Web Services use an ephemeral local filesystem. NagarSathi stores citizen complaint images (`complaints/`) and worker resolution evidence (`resolutions/`) persistently on Cloudinary whenever `CLOUDINARY_URL` is configured:

1. Create a free account at https://cloudinary.com.
2. Copy your `CLOUDINARY_URL` (`cloudinary://<API_KEY>:<API_SECRET>@<CLOUD_NAME>`).
3. Add `CLOUDINARY_URL` in the Render Dashboard for `nagarsathi-backend`.

---

## YOLO11 CPU Inference & Free-Tier Memory Considerations

- `complaints/ai_detection.py` and `complaints/ai_views.py` (`POST /api/complaints/analyze/`) implement single-load cached CPU inference (`device="cpu"`) mapping detections to `ROAD`, `GARBAGE`, `STREETLIGHT`, `WATER`, `DRAINAGE`, and `OTHER`.
- Render Free Web Services provide **512 MB RAM**. PyTorch + TorchVision + Ultralytics exceed 512 MB RAM at runtime, and `ai_models/best.pt` is currently a 0-byte placeholder.
- Therefore, `requirements.txt` keeps the web service under 512 MB RAM, and `requirements-ai.txt` holds the CPU-only PyTorch/Ultralytics dependencies. When weights or YOLO runtime are unavailable, `/api/complaints/analyze/` honestly reports unavailability and preserves manual category selection.
- When you have trained `best.pt` weights and want live inference, either upgrade the backend instance to >= 2 GB RAM with `requirements-ai.txt` or host a dedicated AI microservice (e.g., Hugging Face Spaces 16 GB Free CPU).

---

## Environment Variables Setup on Render

When deploying via Blueprint (**New + ? Blueprint** in Render Dashboard):

- **`nagarsathi-backend`**:
  - `CLOUDINARY_URL`: `cloudinary://<key>:<secret>@<cloud_name>`
  - `CORS_ALLOWED_ORIGINS`: `https://<your-frontend-service>.onrender.com`
  - `CSRF_TRUSTED_ORIGINS`: `https://<your-frontend-service>.onrender.com,https://<your-backend-service>.onrender.com`
  - Update `ALLOWED_HOSTS` if Render adds a random suffix to your service hostname (`RENDER_EXTERNAL_HOSTNAME` is also allowed automatically).
- **`nagarsathi-frontend`**:
  - `VITE_API_BASE_URL`: `https://<your-backend-service>.onrender.com/api/`

---

## Migrating Existing Records / Seeding Interview Demo Data

In the Render Backend Shell after deployment:

```bash
# Seed portfolio demo data across Admin, Staff, Worker, and Citizen roles:
python manage.py seed_demo

# Or import a MySQL dump exported via dumpdata:
python manage.py loaddata nagarsathi_mysql_backup.json
```
