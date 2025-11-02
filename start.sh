#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "═══════════════════════════════════════════════════"
echo "   Drone Telemetry System - Starting..."
echo "═══════════════════════════════════════════════════"
echo ""

# Check if node_modules exist, if not run npm install
if [ ! -d "server/node_modules" ]; then
    echo -e "${YELLOW}Installing server dependencies...${NC}"
    cd server
    npm install
    cd ..
    echo ""
fi

if [ ! -d "client/node_modules" ]; then
    echo -e "${YELLOW}Installing client dependencies...${NC}"
    cd client
    npm install
    cd ..
    echo ""
fi

echo -e "${GREEN}Starting server and client...${NC}"
echo ""
echo -e "${BLUE}Server will run on: http://localhost:8080${NC}"
echo -e "${BLUE}Client will run on: http://localhost:5173${NC}"
echo ""
echo "Press Ctrl+C to stop both services"
echo "═══════════════════════════════════════════════════"
echo ""

# Trap Ctrl+C and kill both processes
trap 'kill $SERVER_PID $CLIENT_PID 2>/dev/null; echo ""; echo "Shutting down..."; exit 0' INT TERM

# Start server in background
cd server
npm start &
SERVER_PID=$!
cd ..

# Wait for server to start
sleep 3

# Start client in background
cd client
npm run dev &
CLIENT_PID=$!
cd ..

echo ""
echo -e "${GREEN}Both services started!${NC}"
echo "Server PID: $SERVER_PID"
echo "Client PID: $CLIENT_PID"
echo ""
echo "Waiting for services... (Press Ctrl+C to stop)"
echo ""

# Wait for both processes
wait $SERVER_PID $CLIENT_PID
