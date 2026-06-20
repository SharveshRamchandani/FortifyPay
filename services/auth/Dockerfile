# ==============================================================================
# FortifyPay Authentication Service Dockerfile
# ==============================================================================

# --- Stage 1: Build Dependencies ---
FROM python:3.11-slim AS builder

WORKDIR /build

# Install compilation prerequisites
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

# Install dependencies into user directory to facilitate copying
RUN pip install --no-cache-dir --user -r requirements.txt


# --- Stage 2: Final Runtime ---
FROM python:3.11-slim AS runner

WORKDIR /app

# Create a non-privileged system user/group to run the application safely
RUN groupadd -g 10001 appgroup && \
    useradd -u 10001 -g appgroup -d /app -s /sbin/nologin appuser

# Copy installed site-packages from builder stage
COPY --from=builder /root/.local /app/.local

# Copy source assets (requires building from services/ parent directory as build context)
COPY shared/ /app/services/shared/
COPY auth/ /app/services/auth/

# Set env parameters for python PATH execution
ENV PATH=/app/.local/bin:$PATH
ENV PYTHONPATH=/app
ENV PYTHONUNBUFFERED=1

# Assign ownership of the application folder to our non-root user
RUN chown -R appuser:appgroup /app

USER appuser

EXPOSE 8001

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8001/health')"]

CMD ["uvicorn", "services.auth.main:app", "--host", "0.0.0.0", "--port", "8001"]
