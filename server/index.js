const WebSocket = require('ws');
const express = require('express');
const http = require('http');

// Configuration - Use environment variables with fallbacks
const PORT = parseInt(process.env.PORT) || 8080;
const UPDATE_INTERVAL = parseInt(process.env.UPDATE_INTERVAL) || 10; // 100Hz (10ms) - BONUS: 10ms instead of 100ms
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*'; // Allow all origins in development

// Battery percentage configuration
// Drains at 5% per second
const BATTERY_FULL_PERCENTAGE = 100; // 100%
const BATTERY_EMPTY_PERCENTAGE = 0; // 0%
const BATTERY_DRAIN_RATE = (5 / 1000) * UPDATE_INTERVAL; // 5% per second

// Telemetry constraints - speeds are calculated based on UPDATE_INTERVAL
// Spec: 1 deg/s for yaw, 1 m/s for x/y, 0.8 m/s for altitude
const CONSTRAINTS = {
  yaw: { min: -180, max: 180, maxSpeed: (1 / 1000) * UPDATE_INTERVAL }, // 1 deg/s
  x: { min: -7.5, max: 12, maxSpeed: (1 / 1000) * UPDATE_INTERVAL }, // 1 m/s
  y: { min: -12, max: 9, maxSpeed: (1 / 1000) * UPDATE_INTERVAL }, // 1 m/s
  altitude: { min: 0, max: 20, maxSpeed: (0.8 / 1000) * UPDATE_INTERVAL }, // 0.8 m/s
  battery: { min: BATTERY_EMPTY_PERCENTAGE, max: BATTERY_FULL_PERCENTAGE } // Battery percentage range
};

// Server state
let telemetryData = {
  yaw: 0,
  x: 0,
  y: 0,
  altitude: 10,
  battery: BATTERY_FULL_PERCENTAGE, // Start at full battery (100%)
  timestamp: Date.now()
};

let connectedClients = 0;
const serverStartTime = Date.now();

// Express app for status endpoint
const app = express();
const server = http.createServer(app);

// WebSocket server with performance optimizations
const wss = new WebSocket.Server({
  server,
  perMessageDeflate: false, // Disable compression for lower latency
  maxPayload: 1024 // Small payload size for telemetry
});

// Status endpoint
app.get('/status', (req, res) => {
  const uptime = Math.floor((Date.now() - serverStartTime) / 1000);
  res.json({
    status: 'running',
    uptime: uptime,
    connectedClients: connectedClients,
    updateInterval: UPDATE_INTERVAL,
    batteryPercent: telemetryData.battery.toFixed(1) + '%'
  });
});

// CORS headers - configurable via environment variable
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', CORS_ORIGIN);
  next();
});

// Helper function to clamp value within range
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Helper function to smoothly change value with max speed constraint
function smoothChange(currentValue, targetValue, maxSpeed, min, max) {
  const delta = targetValue - currentValue;
  const change = Math.sign(delta) * Math.min(Math.abs(delta), maxSpeed);
  return clamp(currentValue + change, min, max);
}

// Generate smooth random target within range
function getRandomTarget(min, max) {
  return min + Math.random() * (max - min);
}

// Targets for smooth transitions
let targets = {
  yaw: getRandomTarget(CONSTRAINTS.yaw.min, CONSTRAINTS.yaw.max),
  x: getRandomTarget(CONSTRAINTS.x.min, CONSTRAINTS.x.max),
  y: getRandomTarget(CONSTRAINTS.y.min, CONSTRAINTS.y.max),
  altitude: getRandomTarget(CONSTRAINTS.altitude.min, CONSTRAINTS.altitude.max)
};

// BONUS: Noise injection (5% chance of noisy data)
// Simulates sensor errors by occasionally injecting invalid values
function addNoise(value, constraint, enableNoise = false) {
  if (!enableNoise || Math.random() > 0.05) {
    return value;
  }

  // Add either speed noise or range noise
  if (Math.random() > 0.5) {
    // Speed noise: sudden jump
    const jump = constraint.maxSpeed * (10 + Math.random() * 20); // 10-30x max speed
    return value + (Math.random() > 0.5 ? jump : -jump);
  } else {
    // Range noise: value outside bounds
    const range = constraint.max - constraint.min;
    const overflow = range * 0.2; // 20% beyond bounds
    return Math.random() > 0.5
      ? constraint.max + Math.random() * overflow
      : constraint.min - Math.random() * overflow;
  }
}

// Validate and filter noisy data (BONUS requirement)
// Detects and corrects invalid sensor readings that violate constraints
function validateAndFilter(newValue, oldValue, constraint) {
  // Check if value is within acceptable range
  if (newValue < constraint.min || newValue > constraint.max) {
    console.warn(`WARNING: Filtered out-of-range value: ${newValue.toFixed(2)} (range: ${constraint.min} to ${constraint.max})`);
    return clamp(newValue, constraint.min, constraint.max);
  }

  // Check if speed is acceptable (change rate between updates)
  const change = Math.abs(newValue - oldValue);
  const maxChange = constraint.maxSpeed * 1.5; // Allow 50% tolerance for floating point

  if (change > maxChange) {
    console.warn(`WARNING: Filtered high-speed change: ${change.toFixed(4)} (max: ${constraint.maxSpeed})`);
    // Return value that respects max speed
    return smoothChange(oldValue, newValue, constraint.maxSpeed, constraint.min, constraint.max);
  }

  return newValue;
}

// Update telemetry data
function updateTelemetry() {
  // Store old values for validation (needed to check speed constraints)
  const oldData = { ...telemetryData };

  telemetryData.yaw = smoothChange(
    telemetryData.yaw,
    targets.yaw,
    CONSTRAINTS.yaw.maxSpeed,
    CONSTRAINTS.yaw.min,
    CONSTRAINTS.yaw.max,
    true // isAngular - enables yaw wrapping
  );

  telemetryData.x = smoothChange(
    telemetryData.x,
    targets.x,
    CONSTRAINTS.x.maxSpeed,
    CONSTRAINTS.x.min,
    CONSTRAINTS.x.max
  );

  telemetryData.y = smoothChange(
    telemetryData.y,
    targets.y,
    CONSTRAINTS.y.maxSpeed,
    CONSTRAINTS.y.min,
    CONSTRAINTS.y.max
  );

  telemetryData.altitude = smoothChange(
    telemetryData.altitude,
    targets.altitude,
    CONSTRAINTS.altitude.maxSpeed,
    CONSTRAINTS.altitude.min,
    CONSTRAINTS.altitude.max
  );

  // BONUS: Noise injection for testing the validation system
  // Set to true to inject random noisy data that violates constraints
  // The validateAndFilter() function below will catch and correct these
  const enableNoise = false; // Change to true to test noise handling
  if (enableNoise) {
    telemetryData.yaw = addNoise(telemetryData.yaw, CONSTRAINTS.yaw, true);
    telemetryData.x = addNoise(telemetryData.x, CONSTRAINTS.x, true);
    telemetryData.y = addNoise(telemetryData.y, CONSTRAINTS.y, true);
    telemetryData.altitude = addNoise(telemetryData.altitude, CONSTRAINTS.altitude, true);
  }

  // BONUS: Validate and filter noisy data
  telemetryData.yaw = validateAndFilter(telemetryData.yaw, oldData.yaw, CONSTRAINTS.yaw, true); // isAngular = true for yaw
  telemetryData.x = validateAndFilter(telemetryData.x, oldData.x, CONSTRAINTS.x);
  telemetryData.y = validateAndFilter(telemetryData.y, oldData.y, CONSTRAINTS.y);
  telemetryData.altitude = validateAndFilter(telemetryData.altitude, oldData.altitude, CONSTRAINTS.altitude);

  // Battery drains constantly at 5% per second
  telemetryData.battery -= BATTERY_DRAIN_RATE;

  // Ensure battery reaches exactly 0 (prevent floating-point precision issues)
  if (telemetryData.battery <= BATTERY_EMPTY_PERCENTAGE) {
    telemetryData.battery = BATTERY_EMPTY_PERCENTAGE;
  }

  // ZERO BATTERY BEHAVIOR: When battery reaches 0%, force emergency landing
  const batteryDepleted = telemetryData.battery <= BATTERY_EMPTY_PERCENTAGE;

  if (batteryDepleted) {
    // Battery is dead - clamp to 0%
    telemetryData.battery = BATTERY_EMPTY_PERCENTAGE;

    // Force altitude to decrease to 0 (emergency landing)
    // Override target to force landing at maximum descent rate
    targets.altitude = 0;

    // If already on the ground, stay there
    if (telemetryData.altitude <= 0.1) {
      telemetryData.altitude = 0;
      // Stop all movement when grounded with dead battery
      targets.x = telemetryData.x;
      targets.y = telemetryData.y;
      targets.yaw = telemetryData.yaw;
    }
  } else {
    // Normal operation: Pick new random targets when current target is reached
    const tolerance = 0.1;
    if (Math.abs(telemetryData.yaw - targets.yaw) < tolerance) {
      targets.yaw = getRandomTarget(CONSTRAINTS.yaw.min, CONSTRAINTS.yaw.max);
    }
    if (Math.abs(telemetryData.x - targets.x) < tolerance) {
      targets.x = getRandomTarget(CONSTRAINTS.x.min, CONSTRAINTS.x.max);
    }
    if (Math.abs(telemetryData.y - targets.y) < tolerance) {
      targets.y = getRandomTarget(CONSTRAINTS.y.min, CONSTRAINTS.y.max);
    }
    if (Math.abs(telemetryData.altitude - targets.altitude) < tolerance) {
      targets.altitude = getRandomTarget(CONSTRAINTS.altitude.min, CONSTRAINTS.altitude.max);
    }
  }

  // Update timestamp for latency calculation (BONUS)
  telemetryData.timestamp = Date.now();
}

// Broadcast telemetry to all connected clients
function broadcastTelemetry() {
  updateTelemetry();

  // Capture timestamp once right before broadcast
  const broadcastTime = Date.now();
  const message = JSON.stringify({
    yaw: parseFloat(telemetryData.yaw.toFixed(2)),
    x: parseFloat(telemetryData.x.toFixed(2)),
    y: parseFloat(telemetryData.y.toFixed(2)),
    altitude: parseFloat(telemetryData.altitude.toFixed(2)),
    battery: telemetryData.battery <= 0 ? 0 : parseFloat(telemetryData.battery.toFixed(2)),
    timestamp: broadcastTime
  });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// WebSocket connection handling
wss.on('connection', (ws, req) => {
  connectedClients++;
  const clientIp = req.socket.remoteAddress;
  console.log(`Client connected from ${clientIp} (Total: ${connectedClients})`);

  // Send initial data immediately with current timestamp
  ws.send(JSON.stringify({
    yaw: parseFloat(telemetryData.yaw.toFixed(2)),
    x: parseFloat(telemetryData.x.toFixed(2)),
    y: parseFloat(telemetryData.y.toFixed(2)),
    altitude: parseFloat(telemetryData.altitude.toFixed(2)),
    battery: telemetryData.battery <= 0 ? 0 : parseFloat(telemetryData.battery.toFixed(2)),
    timestamp: Date.now()
  }));

  // Handle incoming messages from client
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);

      // Handle ping command for latency measurement (RTT-based)
      if (data.type === 'ping') {
        // Echo back the client timestamp immediately for RTT calculation
        ws.send(JSON.stringify({
          type: 'pong',
          clientTimestamp: data.clientTimestamp,
          serverTimestamp: Date.now()
        }));
        return;
      }

      // Handle charge command
      if (data.command === 'charge') {
        console.log(`Charge command received from ${clientIp}`);
        telemetryData.battery = BATTERY_FULL_PERCENTAGE;
        console.log(`Battery charged to ${BATTERY_FULL_PERCENTAGE}%`);

        // Broadcast the updated battery state immediately
        broadcastTelemetry();
      }
    } catch (error) {
      console.error('Error processing client message:', error.message);
    }
  });

  ws.on('close', () => {
    connectedClients--;
    console.log(`Client disconnected from ${clientIp} (Total: ${connectedClients})`);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error.message);
  });
});

// Start telemetry updates
const telemetryInterval = setInterval(broadcastTelemetry, UPDATE_INTERVAL);

// Start server
server.listen(PORT, () => {
  console.log('\n===================================================');
  console.log('      DRONE TELEMETRY SYSTEM - STARTED');
  console.log('===================================================');
  console.log('Backend Server:');
  console.log(`  WebSocket:      ws://localhost:${PORT}`);
  console.log(`  Status API:     http://localhost:${PORT}/status`);
  console.log(`  Update Rate:    ${UPDATE_INTERVAL}ms (${1000 / UPDATE_INTERVAL}Hz)`);
  console.log('');
  console.log('Frontend Dashboard:');
  console.log('  URL:            http://localhost:5173');
  console.log('  (Vite dev server - starts separately)');
  console.log('===================================================');
  console.log('Waiting for clients to connect...\n');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\nShutting down server...');
  clearInterval(telemetryInterval);
  wss.clients.forEach((client) => {
    client.close();
  });
  server.close(() => {
    console.log('Server stopped');
    process.exit(0);
  });
});
