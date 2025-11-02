## Getting Started

### Prerequisites
- Node.js 16+ and npm
- Docker and Docker Compose (optional, for containerized deployment)

### Local Development

**Option 1: Run Everything Together**
```bash
npm start
```
This starts both the WebSocket server and React client concurrently. Access the application at `http://localhost:5173`.

**Option 2: Run Services Separately**
```bash
# Terminal 1 - Start server
cd server
npm start

# Terminal 2 - Start client
cd client
npm run dev
```

### Docker Deployment

**Development**
```bash
docker-compose up --build
```
Access the application at `http://localhost:5173`. Both services run in containers with performance identical to local development.

## Production Deployment

### Docker (Recommended)

1. Update environment configuration in `.env.docker`:
   - Change WebSocket URLs from `ws://` to `wss://` for secure connections
   - Set appropriate production hostnames/ports

2. Start the services:
```bash
docker-compose up -d --build
```

3. (Optional) Add SSL termination using nginx or traefik as a reverse proxy for HTTPS/WSS support.

### Traditional Server Deployment

1. **Server**: Deploy the Node.js WebSocket server as a Linux `systemd` service for automatic restarts and process management.

2. **Client**: Build the React application and serve static files via Nginx:
```bash
cd client
npm run build
```
Configure Nginx with SSL certificates and WebSocket proxy pass-through to the backend server.

## Resilience & Error Handling

**Connection Management:**
- The server maintains persistent WebSocket connections and handles reconnections gracefully
- The client automatically detects disconnections and displays a connection status indicator
- Automatic reconnection attempts occur every few seconds until the connection is restored
- Telemetry streaming resumes immediately upon successful reconnection with no data loss
