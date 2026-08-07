import requests
import sys
import os

AI_URL = "http://localhost:8001/detect"

def test_image(image_path):
    if not os.path.exists(image_path):
        print(f"❌ File not found: {image_path}")
        return

    print(f"🔍 Sending {image_path} to FastAPI service at {AI_URL}...")
    with open(image_path, "rb") as f:
        response = requests.post(
            AI_URL,
            files={"file": (os.path.basename(image_path), f, "image/jpeg")}
        )

    print(f"\nStatus Code: {response.status_code}")
    print("Response JSON:")
    import json
    print(json.dumps(response.json(), indent=2))

if __name__ == "__main__":
    if len(sys.argv) > 1:
        test_image(sys.argv[1])
    else:
        print("Usage: python3 scratch/test_ai_direct.py <path_to_image>")
