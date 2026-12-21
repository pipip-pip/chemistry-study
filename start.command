#!/bin/bash
# Double-click (or run ./start.command) to open Chemistry Study on this Mac.
# It uses books/textbook.pdf if you've put your textbook there.
cd "$(dirname "$0")"
PORT=8766
( sleep 1; open "http://localhost:$PORT/" ) &
python3 -m http.server "$PORT"
