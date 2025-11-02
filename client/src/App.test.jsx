import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CONNECTION_STATUS } from './constants';

// Mock WebSocket globally
global.WebSocket = vi.fn(() => ({
  close: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn()
}));

// Mock the hooks with simple implementations
vi.mock('./hooks/useWebSocket', () => ({
  useWebSocket: () => ({
    telemetry: { x: 0, y: 0, altitude: 10, battery: 12.6, yaw: 0 },
    connectionStatus: CONNECTION_STATUS.CONNECTED,
    latency: 25,
    updateRateHz: 50,
    reconnectCountdown: null,
    pathRef: { current: [] },
    connect: vi.fn()
  })
}));

vi.mock('./hooks/useMapControls', () => ({
  useMapControls: () => ({
    viewBox: { x: 0, y: 0, width: 24, height: 24 },
    setViewBox: vi.fn(),
    svgRef: { current: null },
    handleMouseDown: vi.fn(),
    handleMouseMove: vi.fn(),
    handleMouseUp: vi.fn(),
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    resetView: vi.fn()
  })
}));

vi.mock('./hooks/useTouchGestures', () => ({
  useTouchGestures: () => ({
    handleTouchStart: vi.fn(),
    handleTouchMove: vi.fn(),
    handleTouchEnd: vi.fn()
  })
}));

// Mock the components with simple test-friendly versions
vi.mock('./components/Header', () => ({
  Header: ({ connectionStatus, latency, battery }) => (
    <div data-testid="header">
      Status: {connectionStatus}, Latency: {latency}ms, Battery: {battery}%
    </div>
  )
}));

vi.mock('./components/DisconnectedMessage', () => ({
  DisconnectedMessage: ({ reconnectCountdown, onRetry }) => (
    <div data-testid="disconnected-message">
      <h2>Connection Lost</h2>
      {reconnectCountdown && <p>Reconnecting in {reconnectCountdown}s</p>}
      <button onClick={onRetry}>Retry Now</button>
    </div>
  )
}));

vi.mock('./components/TelemetryCard', () => ({
  PositionCard: ({ x, y, altitude }) => (
    <div data-testid="position-card">X: {x}, Y: {y}, Alt: {altitude}</div>
  ),
  OrientationCard: ({ yaw }) => (
    <div data-testid="orientation-card">Yaw: {yaw}°</div>
  ),
  BatteryCard: ({ battery }) => (
    <div data-testid="battery-card">
      {battery}V
    </div>
  ),
  NetworkCard: ({ latency, connectionStatus }) => (
    <div data-testid="network-card">{latency}ms - {connectionStatus}</div>
  )
}));

vi.mock('./components/MapVisualization', () => ({
  MapVisualization: () => <div data-testid="map-visualization">Map</div>
}));

vi.mock('./components/Footer', () => ({
  Footer: () => <div data-testid="footer">Footer</div>
}));

describe('App Component', () => {
  test('renders main app structure when connected', async () => {
    const App = (await import('./App')).default;
    render(<App />);

    expect(screen.getByTestId('header')).toBeInTheDocument();
    expect(screen.getByTestId('footer')).toBeInTheDocument();
    expect(screen.getByTestId('position-card')).toBeInTheDocument();
    expect(screen.getByTestId('orientation-card')).toBeInTheDocument();
    expect(screen.getByTestId('battery-card')).toBeInTheDocument();
    expect(screen.getByTestId('network-card')).toBeInTheDocument();
    expect(screen.getByTestId('map-visualization')).toBeInTheDocument();
  });

  test('displays telemetry data correctly', async () => {
    const App = (await import('./App')).default;
    render(<App />);

    expect(screen.getByText('X: 0, Y: 0, Alt: 10')).toBeInTheDocument();
    expect(screen.getByText('Yaw: 0°')).toBeInTheDocument();
    expect(screen.getByText('12.6V')).toBeInTheDocument();
    expect(screen.getByText('25ms - Connected')).toBeInTheDocument();
  });
});
