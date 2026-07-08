#!/bin/sh

# Exit immediately if a command exits with a non-zero status
set -e

# Wait for PostgreSQL to be ready
python -c "
import socket
import time
import os

host = os.environ.get('DB_HOST', 'db')
port = int(os.environ.get('DB_PORT', 5432))

print(f'Waiting for database at {host}:{port}...')
while True:
    try:
        with socket.create_connection((host, port), timeout=1):
            break
    except OSError:
        time.sleep(1)
print('Database is ready!')
"

# Run database migrations
echo "Running migrations..."
python manage.py migrate

# Start the Django development server
echo "Starting server..."
exec python manage.py runserver 0.0.0.0:8000
