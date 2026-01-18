#!/bin/bash
# Gold Shop Management System - PHP Backend Startup Script

# Get the directory where this script is located
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"

# Navigate to the backend directory
cd "$SCRIPT_DIR"

# Kill any existing PHP server on port 8000
echo "🔍 Checking for existing PHP server on port 8000..."
lsof -ti :8000 | xargs kill -9 2>/dev/null || true

# Wait a moment for the port to be released
sleep 1

# Start the PHP server
echo "🚀 Starting PHP development server on http://localhost:8000"
echo "📁 Server directory: $SCRIPT_DIR"
echo "⏹️  Press Ctrl+C to stop the server"
echo "----------------------------------------"

php -S localhost:8000 index.php
