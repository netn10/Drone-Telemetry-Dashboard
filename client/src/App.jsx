/**
 * Main application component for the Drone Telemetry Dashboard
 *
 * This component orchestrates the entire dashboard, managing WebSocket connections,
 * telemetry data display, and interactive map visualization.
 */

import { useState, useMemo } from 'react';
import './App.css';

// Hooks
import { useWebSocket } from './hooks/useWebSocket';
import { useMapControls } from './hooks/useMapControls';
import { useTouchGestures } from './hooks/useTouchGestures';

// Components
import { Header } from './components/Header';
import { DisconnectedMessage } from './components/DisconnectedMessage';
import { PositionCard, OrientationCard, BatteryCard, NetworkCard } from './components/TelemetryCard';
import { MapVisualization } from './components/MapVisualization';
import { Footer } from './components/Footer';

// Constants
import { CONNECTION_STATUS } from './constants';

/**
 * Main application component
 */
function App() {
  // WebSocket connection and telemetry data
  const {
    telemetry,
    connectionStatus,
    latency,
    updateRateHz,
    reconnectCountdown,
    pathRef,
    connect,
    chargeBattery
  } = useWebSocket();

  // Map pan and zoom controls
  const {
    viewBox,
    setViewBox,
    svgRef,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    zoomIn,
    zoomOut,
    resetView
  } = useMapControls();

  // Touch gesture handlers (attaches listeners internally)
  useTouchGestures(svgRef, viewBox, setViewBox);

  // Check if disconnected
  const isDisconnected =
    connectionStatus === CONNECTION_STATUS.DISCONNECTED ||
    connectionStatus === CONNECTION_STATUS.ERROR;

  // Memoize telemetry object to prevent unnecessary re-renders
  const displayTelemetry = useMemo(() => ({
    x: telemetry.x,
    y: telemetry.y,
    altitude: telemetry.altitude,
    battery: telemetry.battery,
    yaw: telemetry.yaw
  }), [telemetry.x, telemetry.y, telemetry.altitude, telemetry.battery, telemetry.yaw]);

  return (
    <div className="app">
      <div className="container">
        {/* Header with status badges */}
        <Header
          connectionStatus={connectionStatus}
          latency={latency}
          battery={telemetry.battery}
        />

        {/* Show disconnected message or main content */}
        {isDisconnected ? (
          <DisconnectedMessage
            reconnectCountdown={reconnectCountdown}
            onRetry={connect}
          />
        ) : (
          <div className="main-content">
            {/* Telemetry data cards */}
            <div className="telemetry-grid">
              <PositionCard
                x={displayTelemetry.x}
                y={displayTelemetry.y}
                altitude={displayTelemetry.altitude}
              />
              <OrientationCard yaw={telemetry.yaw} />
              <BatteryCard
                battery={displayTelemetry.battery}
                onCharge={chargeBattery}
              />
              <NetworkCard
                latency={latency}
                connectionStatus={connectionStatus}
              />
            </div>

            {/* Map visualization */}
            <MapVisualization
              viewBox={viewBox}
              svgRef={svgRef}
              telemetry={displayTelemetry}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onZoomIn={zoomIn}
              onZoomOut={zoomOut}
              onReset={resetView}
            />
          </div>
        )}

        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
}

export default App;
