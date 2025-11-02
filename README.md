# Drone Telemetry Dashboard

A real-time drone monitoring system featuring WebSocket-based telemetry streaming at 100Hz. This application provides live visualization of simulated drone flight data with comprehensive metrics and automatic reconnection capabilities.

## Architecture

![Architecture Diagram](architecture-diagram.drawio)

The system consists of two main components:
- **Server**: Node.js with Express and WebSocket server providing 100Hz telemetry data
- **Client**: React dashboard with real-time visualization

The server runs on port 8080 and the client development server runs on port 5173. Start both services using `npm start`.

## Features

### Server
- High-frequency telemetry streaming (100Hz) delivering position, yaw, altitude, and battery percentage data
- Realistic flight simulation with configurable speed constraints
- Battery percentage simulation (100% full, 0% empty) with 5%/s drain rate
- Emergency landing behavior when battery is depleted
- Data validation and noise filtering mechanisms with angular wrapping support for yaw
- Robust connection handling with comprehensive logging
- Graceful handling of client disconnections

### Client
- Real-time dashboard with animated compass and 2D positional map
- Live network latency monitoring with visual indicators
- Automatic reconnection with configurable retry intervals
- Responsive design optimized for desktop and mobile devices

## Getting Started

**Requirements:**
- **Docker Method**: Docker and Docker Compose
- **Local Method**: Node.js 14+ and a modern web browser

### Option 1: Docker (Recommended for Production)

Docker provides an identical environment to local development with guaranteed consistency across all platforms.

**Quick Start with Docker:**
```bash
# Start both services with Docker
docker-compose up --build
```

**Docker Management:**
```bash
# View logs
docker-compose logs -f

# Stop containers
docker-compose down

# Or use convenience scripts:
# Windows: docker-stop.bat
# Mac/Linux: ./docker-stop.sh

# Rebuild after code changes
docker-compose up --build
```

The application will be available at [http://localhost:5173](http://localhost:5173). The server runs on port 8080.


### Option 2: Local Development

**Quick Start:**
```bash
# Install dependencies (first time only)
cd server && npm install
cd ../client && npm install
cd ..

# Start both services
npm start
```

**Alternative:** Execute `start.bat` (Windows) or `./start.sh` (Mac/Linux)

The application will be available at [http://localhost:5173](http://localhost:5173). The server runs on port 8080.

**Running Services Separately:**
```bash
# Terminal 1 - Server
cd server && npm install && npm start

# Terminal 2 - Client
cd client && npm install && npm run dev
```

**Note on Latency:**
- Expected latency: 5-15ms with direct connections (identical in Docker and local)
- Measured using RTT (Round-Trip Time) ping-pong approach for accuracy
- Latency is color-coded in the UI: green (<50ms), yellow (<120ms), red (≥120ms)

## Configuration

**Environment Variables:**

Both client and server can be configured via environment variables. Copy the `.env.example` files and customize:

```bash
# Client
cp client/.env.example client/.env
# Edit client/.env to set VITE_WS_URL and other settings

# Server
cp server/.env.example server/.env
# Edit server/.env to set PORT, CORS_ORIGIN, etc.
```

**Available settings:**
- Client: `VITE_WS_URL` (WebSocket URL), `VITE_RECONNECT_INTERVAL` (ms)
- Server: `PORT` (default 8080), `UPDATE_INTERVAL` (default 10ms), `BATTERY_DRAIN_RATE`, `CORS_ORIGIN`

## Docker Configuration

### Architecture

The Docker setup uses a multi-container architecture:

- **Server Container**: Node.js 18 Alpine running the WebSocket server
- **Client Container**: Multi-stage build with Node.js for building and Nginx Alpine for serving
- **Network**: Bridge network for low-latency inter-container communication
- **Health Checks**: Automatic monitoring to ensure services are ready

### Environment Variables for Docker

Edit [.env.docker](.env.docker) to customize Docker deployment:

```bash
# Server
PORT=8080
UPDATE_INTERVAL=10
CORS_ORIGIN=*

# Client (build-time)
VITE_WS_URL=ws://localhost:8080
VITE_RECONNECT_INTERVAL=3000
```

### Performance Optimizations

Docker configuration includes optimizations to match local performance:

1. **WebSocket Server**: `perMessageDeflate: false` for lower latency
2. **Nginx**: `tcp_nodelay on` to disable Nagle's algorithm
3. **Network**: Bridge driver with no network isolation overhead
4. **Build Cache**: Multi-stage builds for faster rebuilds
5. **Health Checks**: Ensures services are fully ready before connections

### Dockerfile Details

**Server Dockerfile** ([server/Dockerfile](server/Dockerfile)):
- Uses Node.js 18 Alpine for minimal image size
- Only production dependencies installed
- Health check on `/status` endpoint
- Runs as single-process Node application

**Client Dockerfile** ([client/Dockerfile](client/Dockerfile)):
- Multi-stage build separating build and runtime
- Builder stage: Node.js 18 for Vite build process
- Runtime stage: Nginx Alpine for serving static files
- Custom Nginx configuration for optimal WebSocket proxying
- Gzip compression for assets
- Cache headers for static resources

## Deployment

### Docker Deployment (Recommended)

1. **Clone and configure:**
```bash
git clone <repository>
cd sky_sapience_home_assignment
cp .env.docker .env
# Edit .env with your production settings
```

2. **For production with custom domain:**
```bash
# Edit .env.docker and set:
VITE_WS_URL=wss://your-domain.com
CORS_ORIGIN=https://your-domain.com
```

3. **Deploy:**
```bash
docker-compose up -d --build
```

4. **Set up reverse proxy (optional):**
   - Use nginx or traefik in front of the containers
   - Enable SSL/TLS termination
   - Configure WebSocket upgrade headers

### Traditional Deployment

For traditional deployment without Docker:
- Set up a systemd service for the server
- Configure Nginx as a reverse proxy for WebSocket connections
- Enable SSL/TLS (use wss:// instead of ws://)
- Build the client with `npm run build` and serve static files from `client/dist/`
- Set `CORS_ORIGIN` environment variable to your domain (not `*`)
- Set `VITE_WS_URL` to your production WebSocket URL

## How Latency is Calculated

The dashboard measures network latency using a **ping-pong (RTT-based) approach** that doesn't rely on clock synchronization:

1. **Client sends ping:** Every 1 second, the client sends a ping message with its current timestamp (`Date.now()`)
2. **Server responds:** The server immediately echoes back a pong response containing:
   - The original client timestamp (for RTT calculation)
   - Server timestamp (for reference)
3. **Client calculates RTT:** Client computes Round-Trip Time (RTT) = current time - ping send time
4. **One-way latency:** Network latency is approximated as RTT/2 (since RTT includes both client→server and server→client)
5. **Smoothing:** The latency is smoothed using an Exponential Moving Average (EMA) with factors 0.8 (old) and 0.2 (new) to reduce jitter
6. **Display:** The smoothed value is rounded and displayed in milliseconds

**Advantages of this approach:**
- **No clock synchronization required:** Unlike timestamp-based methods, this doesn't assume client and server clocks are synchronized
- **Accurate RTT measurement:** Measures true round-trip time independent of clock skew
- **Separate from telemetry:** Latency measurement is independent of telemetry data stream
- **Configurable frequency:** Ping interval can be adjusted via `VITE_PING_INTERVAL` (default: 1000ms)

**Visual indicators:**
- Green: <50ms (excellent)
- Yellow: 50-120ms (good)
- Red: ≥120ms (poor)

## Testing

### Automated Tests

**Server Tests:**
```bash
cd server
npm test
```

The server test suite includes:
- Telemetry data validation and range checking
- Speed limit enforcement
- Noise filtering functionality
- Data clamping mechanisms

**Client Tests:**
```bash
cd client
npm test
```

The client test suite covers:
- Component rendering and UI elements
- WebSocket connection handling
- Latency calculation and smoothing
- Reconnection logic

**Test Coverage:**
```bash
# Server coverage report
cd server
npm test -- --coverage

# Client coverage report
cd client
npm test -- --coverage
```

### Manual Testing

**Connection Resilience:**
1. Start the application
2. Open the dashboard in your browser
3. Terminate the server process
4. Observe the client displaying "Disconnected" status
5. Restart the server process
6. Verify the client automatically reconnects within 3 seconds

**Latency Monitoring:**
1. Open the dashboard and observe the latency indicator in the top-right corner
2. Expected latency: 5-15ms (green indicator) using RTT/2 measurement
3. Verify color coding: green (<50ms), yellow (<120ms), red (≥120ms)
4. Latency is measured via periodic ping-pong messages (every 1 second)

**Data Validation:**
1. Monitor the server console logs for any validation warnings
2. Verify telemetry values remain within expected ranges:
   - Position X: -7.5 to 12
   - Position Y: -12 to 9
   - Altitude: 0 to 20
   - Yaw: -180 to 180
   - Battery: 0% to 100%

**WebSocket Testing:**
You can test the WebSocket connection independently using the provided test script:
```bash
cd server
node test-websocket.js
```

This script connects to the WebSocket server and displays incoming telemetry data.

## Reconnection Mechanism

**Server Behavior:**
- Maintains continuous operation during client disconnections
- Logs all connection events and errors
- Supports multiple concurrent client connections

**Client Behavior:**
- Detects disconnections immediately
- Initiates reconnection attempts every 3 seconds (configurable via `VITE_RECONNECT_INTERVAL`)
- Continues retry attempts indefinitely until connection is restored
- Displays connection status in the UI

## Technical Details

### Advanced Features
- High-frequency telemetry updates at 100Hz (exceeding the 10Hz baseline requirement)
- Real-time latency monitoring and visualization
- Optional noise injection for filter testing (configurable in server/index.js:151)

### Flight Simulation
The drone simulation employs a target-based navigation system where the drone selects random waypoints and smoothly transitions between them while respecting velocity constraints. Upon reaching a target, a new waypoint is automatically generated, creating realistic flight patterns.

### Data Validation
The system implements multiple validation layers:
- Value clamping to enforce operational ranges
- Speed change rate limiting to prevent unrealistic movements
- Anomaly detection with comprehensive logging

## API

**WebSocket message:**
```json
{
  "yaw": 45.23,
  "x": 2.15,
  "y": -3.42,
  "altitude": 12.50,
  "battery": 85.50,
  "timestamp": 1635789012345
}
```

**Status endpoint:**
`GET http://localhost:8080/status`

## Technology Stack

**Backend:**
- Node.js with Express framework
- WebSocket server using the `ws` library
- Jest for unit testing

**Frontend:**
- React 18 with Vite build tool
- Native WebSocket API for real-time communication
- Vitest for component testing

---

Developed for Sky Sapience. Licensed under MIT.
