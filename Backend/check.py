# Create test_connection.py in backend folder
import os
from dotenv import load_dotenv
import psycopg2

load_dotenv()

try:
    conn = psycopg2.connect(
        dbname   = os.getenv("DB_NAME"),
        user     = os.getenv("DB_USER"),
        password = os.getenv("DB_PASSWORD"),
        host     = os.getenv("DB_HOST"),
        port     = os.getenv("DB_PORT")
    )
    print("✅ PostgreSQL connection successful!")
    print(f"Database: {os.getenv('DB_NAME')}")
    print(f"Host:     {os.getenv('DB_HOST')}")
    print(f"Port:     {os.getenv('DB_PORT')}")
    conn.close()

except Exception as e:
    print(f"❌ Connection failed: {e}")