# The web app at a public address, for anybody to open (see docs/DEPLOY.md).
# No downloading and no library on the server: visitors' own songs stay in their browsers.
#   docker build -f deploy/web-app.Dockerfile -t festi-web . && docker run --rm -p 8765:8765 festi-web

FROM node:22-alpine AS web
WORKDIR /src
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/
COPY apps/site/package.json apps/site/
COPY apps/desktop/package.json apps/desktop/
RUN npm ci --workspace apps/web --include-workspace-root=false --ignore-scripts
COPY apps/web apps/web
RUN FESTI_PUBLIC=1 npm run build -w apps/web

FROM python:3.13-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 \
    CHILL_HOST=0.0.0.0 CHILL_DATA_DIR=/data CHILL_WEB_DIST=/app/web CHILL_SITE_DIST=/app/none \
    CHILL_PUBLIC=true CHILL_FEEDBACK=false
RUN useradd --create-home --uid 1000 chill && mkdir /data && chown chill /data
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install -r requirements.txt
COPY backend/pyproject.toml backend/alembic.ini ./
COPY backend/chillstation chillstation
RUN pip install --no-deps .
COPY --from=web /src/apps/web/dist web

USER chill
EXPOSE 8765
# Hosts say which port to listen on in PORT.
CMD ["sh", "-c", "CHILL_PORT=${PORT:-8765} exec chillstation serve"]
