// Telemetry constraints
// NOTE: For testing, these use 10ms interval. In production, scale by actual interval.
// Speed formula: (speed_per_second / 1000) * interval_ms
const UPDATE_INTERVAL_MS = 10; // Default for tests

// Battery percentage configuration
const BATTERY_FULL_PERCENTAGE = 100; // 100%
const BATTERY_EMPTY_PERCENTAGE = 0; // 0%
const BATTERY_DRAIN_RATE = (5 / 1000) * UPDATE_INTERVAL_MS; // 5% per second

const CONSTRAINTS = {
  yaw: { min: -180, max: 180, maxSpeed: (1 / 1000) * UPDATE_INTERVAL_MS }, // 1 deg/s
  x: { min: -7.5, max: 12, maxSpeed: (1 / 1000) * UPDATE_INTERVAL_MS }, // 1 m/s
  y: { min: -12, max: 9, maxSpeed: (1 / 1000) * UPDATE_INTERVAL_MS }, // 1 m/s
  altitude: { min: 0, max: 20, maxSpeed: (0.8 / 1000) * UPDATE_INTERVAL_MS }, // 0.8 m/s
  battery: { min: BATTERY_EMPTY_PERCENTAGE, max: BATTERY_FULL_PERCENTAGE } // Battery percentage range
};

// Helper function to clamp value within range
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Helper function to wrap yaw angle to [-180, 180] range
function wrapYaw(yaw) {
  // Normalize to [-180, 180]
  while (yaw > 180) yaw -= 360;
  while (yaw < -180) yaw += 360;
  return yaw;
}

// Helper function to smoothly change value with max speed constraint
function smoothChange(currentValue, targetValue, maxSpeed, min, max, isAngular = false) {
  let delta = targetValue - currentValue;

  // For angular values (yaw), take the shortest path
  if (isAngular) {
    // Normalize delta to [-180, 180]
    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;
  }

  const change = Math.sign(delta) * Math.min(Math.abs(delta), maxSpeed);
  const newValue = currentValue + change;

  return isAngular ? wrapYaw(newValue) : clamp(newValue, min, max);
}

// Generate smooth random target within range
function getRandomTarget(min, max) {
  return min + Math.random() * (max - min);
}

// Add noise to value (for testing)
function addNoise(value, constraint, enableNoise = false) {
  if (!enableNoise || Math.random() > 0.05) {
    return value;
  }

  // Add either speed noise or range noise
  if (Math.random() > 0.5) {
    // Speed noise: sudden jump
    const jump = constraint.maxSpeed * (10 + Math.random() * 20);
    return value + (Math.random() > 0.5 ? jump : -jump);
  } else {
    // Range noise: value outside bounds
    const range = constraint.max - constraint.min;
    const overflow = range * 0.2;
    return Math.random() > 0.5
      ? constraint.max + Math.random() * overflow
      : constraint.min - Math.random() * overflow;
  }
}

// Validate and filter noisy data
function validateAndFilter(newValue, oldValue, constraint, isAngular = false) {
  // Check if value is within acceptable range
  if (newValue < constraint.min || newValue > constraint.max) {
    console.warn(`WARNING: Filtered out-of-range value: ${newValue.toFixed(2)} (range: ${constraint.min} to ${constraint.max})`);
    return clamp(newValue, constraint.min, constraint.max);
  }

  // Check if speed is acceptable
  let change = Math.abs(newValue - oldValue);

  // For angular values (yaw), consider wrapping - take the shorter angular distance
  if (isAngular) {
    const directChange = Math.abs(newValue - oldValue);
    const wrappedChange = 360 - directChange;
    change = Math.min(directChange, wrappedChange);
  }

  const maxChange = constraint.maxSpeed * 1.5;

  if (change > maxChange) {
    console.warn(`WARNING: Filtered high-speed change: ${change.toFixed(4)} (max: ${constraint.maxSpeed})`);
    return smoothChange(oldValue, newValue, constraint.maxSpeed, constraint.min, constraint.max, isAngular);
  }

  return newValue;
}

// Create initial telemetry state
function createInitialTelemetry() {
  return {
    yaw: 0,
    x: 0,
    y: 0,
    altitude: 10,
    battery: BATTERY_FULL_PERCENTAGE, // Start at full battery (100%)
    timestamp: Date.now()
  };
}

// Create initial targets
function createInitialTargets() {
  return {
    yaw: getRandomTarget(CONSTRAINTS.yaw.min, CONSTRAINTS.yaw.max),
    x: getRandomTarget(CONSTRAINTS.x.min, CONSTRAINTS.x.max),
    y: getRandomTarget(CONSTRAINTS.y.min, CONSTRAINTS.y.max),
    altitude: getRandomTarget(CONSTRAINTS.altitude.min, CONSTRAINTS.altitude.max)
  };
}

// Update telemetry data
function updateTelemetry(telemetryData, targets, enableNoise = false) {
  const oldData = { ...telemetryData };

  // Update each parameter smoothly toward its target
  // Yaw uses angular wrapping for proper rotation
  telemetryData.yaw = smoothChange(
    telemetryData.yaw,
    targets.yaw,
    CONSTRAINTS.yaw.maxSpeed,
    CONSTRAINTS.yaw.min,
    CONSTRAINTS.yaw.max,
    true // isAngular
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

  // Add noise if enabled
  if (enableNoise) {
    telemetryData.yaw = addNoise(telemetryData.yaw, CONSTRAINTS.yaw, true);
    telemetryData.x = addNoise(telemetryData.x, CONSTRAINTS.x, true);
    telemetryData.y = addNoise(telemetryData.y, CONSTRAINTS.y, true);
    telemetryData.altitude = addNoise(telemetryData.altitude, CONSTRAINTS.altitude, true);
  }

  // Validate and filter noisy data
  telemetryData.yaw = validateAndFilter(telemetryData.yaw, oldData.yaw, CONSTRAINTS.yaw, true); // isAngular = true for yaw
  telemetryData.x = validateAndFilter(telemetryData.x, oldData.x, CONSTRAINTS.x);
  telemetryData.y = validateAndFilter(telemetryData.y, oldData.y, CONSTRAINTS.y);
  telemetryData.altitude = validateAndFilter(telemetryData.altitude, oldData.altitude, CONSTRAINTS.altitude);

  // Battery drains constantly at 5% per second
  telemetryData.battery -= BATTERY_DRAIN_RATE;

  // If battery is less than 1%, immediately set it to 0
  if (telemetryData.battery < 1) {
    telemetryData.battery = BATTERY_EMPTY_PERCENTAGE;
  }

  // ZERO BATTERY BEHAVIOR: When battery reaches 0%, force emergency landing
  const batteryDepleted = telemetryData.battery <= BATTERY_EMPTY_PERCENTAGE;

  if (batteryDepleted) {
    // Battery is dead - clamp to 0%
    telemetryData.battery = BATTERY_EMPTY_PERCENTAGE;

    // Force altitude to decrease to 0 (emergency landing)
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
    // Normal operation: Change targets when close enough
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

  // Update timestamp
  telemetryData.timestamp = Date.now();

  return telemetryData;
}

// Format telemetry for transmission
function formatTelemetry(telemetryData) {
  return {
    yaw: parseFloat(telemetryData.yaw.toFixed(2)),
    x: parseFloat(telemetryData.x.toFixed(2)),
    y: parseFloat(telemetryData.y.toFixed(2)),
    altitude: parseFloat(telemetryData.altitude.toFixed(2)),
    battery: parseFloat(telemetryData.battery.toFixed(2)),
    timestamp: telemetryData.timestamp
  };
}

module.exports = {
  CONSTRAINTS,
  BATTERY_DRAIN_RATE,
  clamp,
  wrapYaw,
  smoothChange,
  getRandomTarget,
  addNoise,
  validateAndFilter,
  createInitialTelemetry,
  createInitialTargets,
  updateTelemetry,
  formatTelemetry
};
