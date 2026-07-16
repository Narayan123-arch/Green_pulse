FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY . .

RUN chmod +x /app/entrypoint.sh

EXPOSE 8000

# Use shell wrapper to strip CRLF at container START TIME
# (volume mount ./Backend:/app overwrites the image at runtime, so build-time sed is not enough)
ENTRYPOINT ["/bin/sh", "-c", "sed -i 's/\\r//' /app/entrypoint.sh && exec /app/entrypoint.sh"]