/**
 * Map visualization component
 */

import { memo, useMemo } from 'react';
import { MAP_CONFIG } from '../constants';
import { calculateGridIntervals, formatNumber } from '../utils';

/**
 * Zoom controls component
 */
const ZoomControls = memo(({ viewBox, onZoomIn, onZoomOut, onReset }) => {
  const zoomLevel = (MAP_CONFIG.INITIAL_VIEWBOX.width / viewBox.width).toFixed(1);

  return (
    <div className="zoom-indicator" role="group" aria-label="Map zoom controls">
      <span className="zoom-label" aria-label="Current zoom level">Zoom:</span>
      <span className="zoom-value" aria-live="polite">{zoomLevel}x</span>
      <div className="zoom-controls">
        <button
          className="zoom-btn"
          onClick={onZoomIn}
          title="Zoom In"
          aria-label="Zoom in on map"
        >
          +
        </button>
        <button
          className="zoom-btn"
          onClick={onReset}
          title="Reset View"
          aria-label="Reset map view to default"
        >
          ⌂
        </button>
        <button
          className="zoom-btn"
          onClick={onZoomOut}
          title="Zoom Out"
          aria-label="Zoom out on map"
        >
          −
        </button>
      </div>
    </div>
  );
});

/**
 * Grid and axes component
 */
const GridAndAxes = memo(({ viewBox }) => {
  // Memoize expensive calculations
  const gridData = useMemo(() => {
    const { majorInterval, minorInterval } = calculateGridIntervals(viewBox.width);
    const minX = Math.floor((viewBox.x - viewBox.width / 2) / minorInterval) * minorInterval;
    const maxX = Math.ceil((viewBox.x + viewBox.width / 2) / minorInterval) * minorInterval;
    const minY = Math.floor((viewBox.y - viewBox.height / 2) / minorInterval) * minorInterval;
    const maxY = Math.ceil((viewBox.y + viewBox.height / 2) / minorInterval) * minorInterval;
    const fontSize = Math.max(0.4, Math.min(1, viewBox.width / 35));
    const tickSize = Math.max(0.15, Math.min(0.4, viewBox.width / 80));

    return { majorInterval, minorInterval, minX, maxX, minY, maxY, fontSize, tickSize };
  }, [viewBox.x, viewBox.y, viewBox.width, viewBox.height]);

  const { majorInterval, minorInterval, minX, maxX, minY, maxY, fontSize, tickSize } = gridData;

  return (
    <>
      {/* Grid pattern */}
      <defs>
        <pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M 1 0 L 0 0 0 1" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.05" />
        </pattern>
      </defs>

      {/* Infinite grid */}
      <rect
        x={viewBox.x - viewBox.width * 2}
        y={viewBox.y - viewBox.height * 2}
        width={viewBox.width * 5}
        height={viewBox.height * 5}
        fill="url(#grid)"
      />

      {/* Main axes */}
      <line
        x1={viewBox.x - viewBox.width * 2}
        y1="0"
        x2={viewBox.x + viewBox.width * 3}
        y2="0"
        stroke="rgba(255,255,255,0.3)"
        strokeWidth="0.1"
      />
      <line
        x1="0"
        y1={viewBox.y - viewBox.height * 2}
        x2="0"
        y2={viewBox.y + viewBox.height * 3}
        stroke="rgba(255,255,255,0.3)"
        strokeWidth="0.1"
      />

      {/* Major grid lines */}
      {Array.from({ length: Math.floor((maxX - minX) / majorInterval) + 1 }, (_, i) => {
        const x = Math.round((minX + i * majorInterval) / majorInterval) * majorInterval;
        return (
          <line
            key={`grid-x-${x}`}
            x1={x}
            y1={viewBox.y - viewBox.height}
            x2={x}
            y2={viewBox.y + viewBox.height}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.05"
          />
        );
      })}
      {Array.from({ length: Math.floor((maxY - minY) / majorInterval) + 1 }, (_, i) => {
        const y = Math.round((minY + i * majorInterval) / majorInterval) * majorInterval;
        return (
          <line
            key={`grid-y-${y}`}
            x1={viewBox.x - viewBox.width}
            y1={y}
            x2={viewBox.x + viewBox.width}
            y2={y}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.05"
          />
        );
      })}

      {/* X-axis ticks and labels */}
      {Array.from({ length: Math.floor((maxX - minX) / minorInterval) + 1 }, (_, i) => {
        const x = minX + i * minorInterval;
        const roundedX = Math.round(x / minorInterval) * minorInterval;
        const isMajor = Math.abs(roundedX % majorInterval) < 0.01;
        const showLabel = isMajor || (viewBox.width < 15 && Math.abs(roundedX % 1) < 0.01);

        return (
          <g key={`x-${roundedX}`}>
            <line
              x1={roundedX}
              y1={-tickSize}
              x2={roundedX}
              y2={tickSize}
              stroke={isMajor ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.4)'}
              strokeWidth={isMajor ? '0.12' : '0.08'}
            />
            {showLabel && (
              <text
                x={roundedX}
                y={tickSize + fontSize * 1.2}
                fill="white"
                fontSize={fontSize}
                textAnchor="middle"
                opacity={isMajor ? 1 : 0.7}
              >
                {Math.abs(roundedX) < 0.01 ? '0' : roundedX % 1 === 0 ? roundedX : roundedX.toFixed(1)}
              </text>
            )}
          </g>
        );
      })}

      {/* Y-axis ticks and labels */}
      {Array.from({ length: Math.floor((maxY - minY) / minorInterval) + 1 }, (_, i) => {
        const y = minY + i * minorInterval;
        const roundedY = Math.round(y / minorInterval) * minorInterval;
        const isMajor = Math.abs(roundedY % majorInterval) < 0.01;
        const showLabel = isMajor || (viewBox.width < 15 && Math.abs(roundedY % 1) < 0.01);

        return (
          <g key={`y-${roundedY}`}>
            <line
              x1={-tickSize}
              y1={roundedY}
              x2={tickSize}
              y2={roundedY}
              stroke={isMajor ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.4)'}
              strokeWidth={isMajor ? '0.12' : '0.08'}
            />
            {showLabel && (
              <text
                x={-(tickSize + fontSize * 0.5)}
                y={roundedY + fontSize * 0.35}
                fill="white"
                fontSize={fontSize}
                textAnchor="end"
                opacity={isMajor ? 1 : 0.7}
              >
                {Math.abs(roundedY) < 0.01 ? '0' : roundedY % 1 === 0 ? -roundedY : (-roundedY).toFixed(1)}
              </text>
            )}
          </g>
        );
      })}
    </>
  );
});

/**
 * Flight boundary component
 */
const FlightBoundary = memo(() => {
  const { minX, maxX, minY, maxY } = MAP_CONFIG.FLIGHT_BOUNDARY;
  const width = maxX - minX;
  const height = maxY - minY;

  return (
    <rect
      x={minX}
      y={minY}
      width={width}
      height={height}
      fill="none"
      stroke="rgba(255,193,7,0.5)"
      strokeWidth="0.2"
      strokeDasharray="0.5,0.5"
    />
  );
});

/**
 * Drone icon component
 */
const DroneIcon = memo(({ x, y, yaw, viewBoxWidth }) => {
  const scale = useMemo(() => Math.max(0.6, Math.min(1.2, viewBoxWidth / 40)), [viewBoxWidth]);
  const dotRadius = useMemo(() => Math.max(0.1, viewBoxWidth / 120), [viewBoxWidth]);

  return (
    <g transform={`translate(${x}, ${-y})`}>
      <g transform={`rotate(${yaw}) scale(${scale})`}>
        <circle cx="0" cy="0" r="0.5" fill="#2196f3" stroke="#1976d2" strokeWidth="0.1" />
        <line x1="0" y1="0" x2="0" y2="-1.5" stroke="#2196f3" strokeWidth="0.25" strokeLinecap="round" />
        <polygon points="0,-2 -0.4,-1.4 0.4,-1.4" fill="#2196f3" stroke="#1976d2" strokeWidth="0.08" />
      </g>
      <circle cx="0" cy="0" r={dotRadius} fill="#000000" />
    </g>
  );
}, (prev, next) => {
  // Custom comparison: only re-render if position or orientation changes significantly
  return Math.abs(prev.x - next.x) < 0.01 &&
    Math.abs(prev.y - next.y) < 0.01 &&
    Math.abs(prev.yaw - next.yaw) < 0.5 &&
    prev.viewBoxWidth === next.viewBoxWidth;
});

/**
 * Altitude indicator component
 */
const AltitudeIndicator = memo(({ altitude }) => {
  const fillHeight = (altitude / 20) * 100;

  return (
    <div className="altitude-indicator">
      <span className="label">Altitude:</span>
      <div className="altitude-bar">
        <div
          className="altitude-fill"
          style={{ height: `${fillHeight}%` }}
        />
      </div>
      <span className="value">{formatNumber(altitude)} m</span>
    </div>
  );
});

/**
 * Main map visualization component
 */
export const MapVisualization = memo(({
  viewBox,
  svgRef,
  telemetry,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onZoomIn,
  onZoomOut,
  onReset
}) => {
  return (
    <div className="visualization">
      <h3>Top-Down View</h3>

      <ZoomControls
        viewBox={viewBox}
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
        onReset={onReset}
      />

      <div className="map-container">
        <svg
          ref={svgRef}
          viewBox={`${viewBox.x - viewBox.width / 2} ${viewBox.y - viewBox.height / 2} ${viewBox.width} ${viewBox.height}`}
          className="map"
          role="img"
          aria-label={`Drone position map showing drone at coordinates X: ${telemetry.x.toFixed(1)}, Y: ${telemetry.y.toFixed(1)}`}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          <GridAndAxes viewBox={viewBox} />
          <FlightBoundary />
          <DroneIcon
            x={telemetry.x}
            y={telemetry.y}
            yaw={telemetry.yaw}
            viewBoxWidth={viewBox.width}
          />
        </svg>

        <AltitudeIndicator altitude={telemetry.altitude} />
      </div>
    </div>
  );
});
