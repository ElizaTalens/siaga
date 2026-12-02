# Satu layanan: FastAPI melayani API dan hasil build frontend.
FROM node:22-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements-deploy.txt ./
RUN pip install --no-cache-dir -r requirements-deploy.txt
COPY backend/main.py backend/config.py backend/onnx_service.py ./
COPY deploy/siaga.onnx ./siaga.onnx
COPY --from=web /web/dist ./static
ENV MODEL_PATH=/app/siaga.onnx STATIC_DIR=/app/static PYTHONUNBUFFERED=1
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
