#!/bin/bash
cd "$(dirname "$0")"
echo "Starting PHP server from: $(pwd)"
php -S localhost:8000 index.php