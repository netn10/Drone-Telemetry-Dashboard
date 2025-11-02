/**
 * Application constants and configuration
 */

// WebSocket Configuration
// Use environment variable or fall back to localhost for development
export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080';
export const RECONNECT_INTERVAL = parseInt(import.meta.env.VITE_RECONNECT_INTERVAL) || 3000;
export const UPDATE_INTERVAL = parseInt(import.meta.env.VITE_UPDATE_INTERVAL) || 10; // ms
export const UPDATE_RATE_HZ = 1000 / UPDATE_INTERVAL; // Calculate Hz from interval
export const PING_INTERVAL = parseInt(import.meta.env.VITE_PING_INTERVAL) || 1000; // Send ping every 1 second for latency measurement

// Telemetry Initial State
export const INITIAL_TELEMETRY = {
  yaw: 0,
  x: 0,
  y: 0,
  altitude: 0,
  battery: 100, // Full battery (100%)
  timestamp: Date.now()
};

// Connection Status
export const CONNECTION_STATUS = {
  CONNECTED: 'Connected',
  CONNECTING: 'Connecting...',
  DISCONNECTED: 'Disconnected',
  ERROR: 'Error'
};

// Map Configuration
export const MAP_CONFIG = {
  INITIAL_VIEWBOX: { x: 0, y: 0, width: 24, height: 24 },
  ZOOM_FACTOR: 1.1,
  ZOOM_STEP: 1.3,
  PATH_MAX_LENGTH: 400,
  FLIGHT_BOUNDARY: { minX: -7.5, maxX: 12, minY: -12, maxY: 9 }
};

// Latency Thresholds (ms)
export const LATENCY_THRESHOLDS = {
  GOOD: 50,
  WARNING: 120
};

// Battery Thresholds (Percentage)
export const BATTERY_FULL_PERCENTAGE = 100;
export const BATTERY_EMPTY_PERCENTAGE = 0;
export const BATTERY_THRESHOLDS = {
  GOOD: 67, // 67% (good battery health)
  WARNING: 33 // 33% (warning level)
};

// Colors
export const COLORS = {
  SUCCESS: '#4caf50',
  WARNING: '#ff9800',
  DANGER: '#f44336',
  INFO: '#2196f3',
  MUTED: '#9e9e9e',
  LATENCY_GOOD: '#22c55e',
  LATENCY_WARNING: '#f59e0b',
  LATENCY_DANGER: '#ef4444'
};

// EMA (Exponential Moving Average) Smoothing Factors
export const EMA_FACTORS = {
  LATENCY: { OLD: 0.8, NEW: 0.2 },
  UPDATE_RATE: { OLD: 0.9, NEW: 0.1 }
};

// Altitude Configuration
export const ALTITUDE_CONFIG = {
  MAX: 20,
  DISPLAY_UNIT: 'm'
};
