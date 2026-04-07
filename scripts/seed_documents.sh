#!/bin/bash
# Seed sample knowledge-base documents into the RAG system
# Run after the backend is up: ./scripts/seed_documents.sh

BACKEND_URL="http://localhost:13423"
DOCS_DIR="$(dirname "$0")/../data/documents"

echo "Seeding sample documents into RAG system..."
echo "Backend: $BACKEND_URL"
echo ""

# Check if backend is running
if ! curl -s "$BACKEND_URL/health" > /dev/null 2>&1; then
    echo "Error: Backend not running at $BACKEND_URL"
    exit 1
fi

# Upload each document
for file in "$DOCS_DIR"/*; do
    if [ -f "$file" ]; then
        filename=$(basename "$file")
        echo "Uploading: $filename"
        curl -s -X POST "$BACKEND_URL/api/documents/upload" \
            -F "file=@$file" | python3 -m json.tool
        echo ""
    fi
done

echo "Done. Check pipeline stats:"
curl -s "$BACKEND_URL/api/pipeline/stats" | python3 -m json.tool
