/**
 * Header component with status badges
 */

import { getStatusColor, getLatencyColor, getBatteryColor, formatNumber } from '../utils';

/**
 * Status badge component
 */
const StatusBadge = ({ dotColor, label, value, valueColor }) => (
  <div className="badge" role="status" aria-live="polite">
    <span
      className="dot"
      style={{ backgroundColor: dotColor }}
      aria-hidden="true"
    />
    <span className="label">{label}</span>
    <span className="value" style={{ color: valueColor }}>
      {value}
    </span>
  </div>
);

/**
 * Header component displaying title and status information
 */
export const Header = ({ connectionStatus, latency, battery }) => {
  // If battery is less than 1%, display as 0%
  const displayBattery = battery < 1 ? 0 : battery;

  return (
    <header className="header" role="banner">
      <h1>Drone Telemetry Dashboard</h1>
      <div className="toolbar" role="group" aria-label="Status indicators">
        <StatusBadge
          dotColor={getStatusColor(connectionStatus)}
          label="Connection"
          value={connectionStatus}
          valueColor={getStatusColor(connectionStatus)}
        />
        <StatusBadge
          dotColor={getLatencyColor(latency)}
          label="Latency"
          value={`${latency} ms`}
          valueColor={getLatencyColor(latency)}
        />
        <StatusBadge
          dotColor={getBatteryColor(battery)}
          label="Battery"
          value={`${formatNumber(displayBattery, 1)}%`}
          valueColor={getBatteryColor(battery)}
        />
      </div>
    </header>
  );
};
