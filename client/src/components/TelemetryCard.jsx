/**
 * Telemetry card components
 */

import { memo } from 'react';
import { formatNumber, getBatteryColor, getStatusColor } from '../utils';

/**
 * Data row component for displaying label-value pairs
 */
const DataRow = memo(({ label, value }) => (
  <div className="data-row">
    <span className="label">{label}</span>
    <span className="value">{value}</span>
  </div>
));

/**
 * Generic telemetry card component
 */
export const TelemetryCard = memo(({ title, children }) => (
  <div className="telemetry-card" role="region" aria-label={`${title} telemetry data`}>
    <h3>{title}</h3>
    {children}
  </div>
));

/**
 * Position data card
 */
export const PositionCard = memo(({ x, y, altitude }) => (
  <TelemetryCard title="Position">
    <DataRow label="X:" value={`${formatNumber(x)} m`} />
    <DataRow label="Y:" value={`${formatNumber(y)} m`} />
    <DataRow label="Altitude:" value={`${formatNumber(altitude)} m`} />
  </TelemetryCard>
), (prev, next) => {
  // Only re-render if values change by more than 0.01
  return Math.abs(prev.x - next.x) < 0.01 &&
    Math.abs(prev.y - next.y) < 0.01 &&
    Math.abs(prev.altitude - next.altitude) < 0.01;
});

/**
 * Compass component for orientation display
 */
const Compass = memo(({ yaw }) => (
  <div className="compass" role="img" aria-label={`Compass showing yaw angle of ${yaw.toFixed(1)} degrees`}>
    <div
      className="compass-needle"
      style={{ transform: `rotate(${yaw}deg)` }}
      aria-hidden="true"
    />
  </div>
));

/**
 * Orientation data card
 */
export const OrientationCard = memo(({ yaw }) => (
  <TelemetryCard title="Orientation">
    <DataRow label="Yaw:" value={`${formatNumber(yaw)}°`} />
    <Compass yaw={yaw} />
  </TelemetryCard>
), (prev, next) => {
  // Only re-render if yaw changes significantly
  return Math.abs(prev.yaw - next.yaw) < 0.5;
});

/**
 * Battery display card
 */
export const BatteryCard = memo(({ battery, onCharge }) => {
  const color = getBatteryColor(battery);
  // If battery is less than 1%, display as 0%
  const displayBattery = battery < 1 ? 0 : battery;
  const batteryPercent = formatNumber(displayBattery, 1);
  const isDepleted = battery <= 0;

  return (
    <TelemetryCard title="Battery">
      <div className="battery-display">
        <div className="battery-percentage" style={{ color }} aria-live="polite">
          {batteryPercent}%
        </div>
        <div className="battery-bar" role="progressbar" aria-valuenow={battery} aria-valuemin="0" aria-valuemax="100" aria-label={`Battery: ${batteryPercent} percent`}>
          <div
            className="battery-fill"
            style={{
              width: `${Math.max(0, Math.min(100, battery))}%`,
              backgroundColor: color
            }}
            aria-hidden="true"
          />
        </div>
        {onCharge && (
          <button
            className="charge-button"
            onClick={onCharge}
            aria-label="Charge battery to 100%"
          >
            Charge Battery
          </button>
        )}
      </div>
    </TelemetryCard>
  );
}, (prev, next) => {
  // Only re-render if battery percentage changes by more than 0.5%
  return Math.abs(prev.battery - next.battery) < 0.5;
});

/**
 * Network statistics card
 */
export const NetworkCard = memo(({ latency, connectionStatus }) => {
  // Color code latency: green < 20ms, yellow < 50ms, orange < 100ms, red >= 100ms
  const getLatencyColor = (lat) => {
    if (lat < 20) return '#10b981'; // green
    if (lat < 50) return '#f59e0b'; // yellow/orange
    if (lat < 100) return '#f97316'; // orange
    return '#ef4444'; // red
  };

  return (
    <TelemetryCard title="Network">
      <DataRow
        label="Latency:"
        value={
          <span style={{ color: getLatencyColor(latency) }}>
            {latency} ms
          </span>
        }
      />
      <DataRow
        label="Status:"
        value={
          <span style={{ color: getStatusColor(connectionStatus) }}>
            {connectionStatus}
          </span>
        }
      />
    </TelemetryCard>
  );
}, (prev, next) => {
  // Only re-render if latency or status changes
  return prev.latency === next.latency &&
    prev.connectionStatus === next.connectionStatus;
});
