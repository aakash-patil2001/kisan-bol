# syntax=docker/dockerfile:1
# Kisan Bol - multi-stage image. Used by docker-compose.yml with two targets:
#   web     -> nginx on :3000 serving the React build and proxying /api to the backend
#   backend -> FastAPI (uvicorn) on :8001 (internal to the compose network only)

# ---------- 1. build the React frontend ----------
FROM node:22-alpine AS frontend-build
WORKDIR /src
COPY frontend/package.json frontend/yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 600000
COPY frontend/ ./
# Empty backend URL => the app calls same-origin "/api", which nginx proxies to the backend.
ENV REACT_APP_BACKEND_URL="" \
    GENERATE_SOURCEMAP=false \
    CI=false
RUN yarn build

# ---------- 2. web: serve the build + proxy /api ----------
FROM nginx:1.27-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=frontend-build /src/build /usr/share/nginx/html
EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]

# ---------- 3. backend: FastAPI ----------
FROM python:3.11-slim AS backend
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DEFAULT_TIMEOUT=60 \
    PIP_RETRIES=5
WORKDIR /app/backend
COPY backend/requirements.runtime.txt ./
RUN pip install --no-cache-dir -r requirements.runtime.txt
COPY backend/ ./
EXPOSE 8001
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
