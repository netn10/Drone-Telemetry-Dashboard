/**
 * Utility functions for the drone telemetry application
 */

import { BATTERY_THRESHOLDS, LATENCY_THRESHOLDS, COLORS, MAP_CONFIG, CONNECTION_STATUS } from './constants';

/**
 * Format a number to a fixed number of decimal places
 * @param {number} num - The number to format
 * @param {number} decimals - Number of decimal places (default: 2)
 * @returns {string} Formatted number string
 */
export const formatNumber = (num, decimals = 2) => {
  return typeof num === 'number' ? num.toFixed(decimals) : '0.00';
};

/**
 * Get color based on battery percentage
 * @param {number} percentage - Battery percentage (0-100)
 * @returns {string} Color code
 */
export const getBatteryColor = (percentage) => {
  if (percentage > BATTERY_THRESHOLDS.GOOD) return COLORS.SUCCESS;
  if (percentage > BATTERY_THRESHOLDS.WARNING) return COLORS.WARNING;
  return COLORS.DANGER;
};

/**
 * Get color based on connection status
 * @param {string} status - Connection status
 * @returns {string} Color code
 */
export const getStatusColor = (status) => {
  switch (status) {
    case CONNECTION_STATUS.CONNECTED:
      return COLORS.SUCCESS;
    case CONNECTION_STATUS.CONNECTING:
      return COLORS.INFO;
    case CONNECTION_STATUS.DISCONNECTED:
    case CONNECTION_STATUS.ERROR:
      return COLORS.DANGER;
    default:
      return COLORS.MUTED;
  }
};

/**
 * Get color based on latency value
 * @param {number} latency - Latency in milliseconds
 * @returns {string} Color code
 */
export const getLatencyColor = (latency) => {
  if (latency <= LATENCY_THRESHOLDS.GOOD) return COLORS.LATENCY_GOOD;
  if (latency <= LATENCY_THRESHOLDS.WARNING) return COLORS.LATENCY_WARNING;
  return COLORS.LATENCY_DANGER;
};

/**
 * Check if coordinates are outside flight boundary
 * @param {number} x - X coordinate
 * @param {number} y - Y coordinate
 * @returns {boolean} True if out of bounds
 */
export const isOutOfBounds = (x, y) => {
  const { minX, maxX, minY, maxY } = MAP_CONFIG.FLIGHT_BOUNDARY;
  return x < minX || x > maxX || y < minY || y > maxY;
};

/**
 * Convert path array to SVG polyline points string
 * @param {Array<{x: number, y: number}>} path - Array of coordinates
 * @returns {string} SVG points string
 */
export const pathToSvgPoints = (path) => {
  return path.map(p => `${p.x},${-p.y}`).join(' ');
};

/**
 * Calculate distance between two touch points
 * @param {Touch} touch1 - First touch point
 * @param {Touch} touch2 - Second touch point
 * @returns {number} Distance in pixels
 */
export const getTouchDistance = (touch1, touch2) => {
  const dx = touch1.clientX - touch2.clientX;
  const dy = touch1.clientY - touch2.clientY;
  return Math.sqrt(dx * dx + dy * dy);
};

/**
 * Calculate center point between two touches
 * @param {Touch} touch1 - First touch point
 * @param {Touch} touch2 - Second touch point
 * @returns {{x: number, y: number}} Center coordinates
 */
export const getTouchCenter = (touch1, touch2) => {
  return {
    x: (touch1.clientX + touch2.clientX) / 2,
    y: (touch1.clientY + touch2.clientY) / 2
  };
};

/**
 * Convert client coordinates to SVG coordinates
 * @param {SVGSVGElement} svgElement - The SVG element
 * @param {number} clientX - Client X coordinate
 * @param {number} clientY - Client Y coordinate
 * @returns {{x: number, y: number}} SVG coordinates
 */
export const clientToSvgCoords = (svgElement, clientX, clientY) => {
  const pt = svgElement.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const svgP = pt.matrixTransform(svgElement.getScreenCTM().inverse());
  return { x: svgP.x, y: svgP.y };
};

/**
 * Calculate new viewBox for zoom operation
 * @param {Object} currentViewBox - Current viewBox {x, y, width, height}
 * @param {number} zoomFactor - Factor to zoom by
 * @param {{x: number, y: number}} centerPoint - Point to center zoom on
 * @returns {Object} New viewBox {x, y, width, height}
 */
export const calculateZoomViewBox = (currentViewBox, zoomFactor, centerPoint) => {
  const newWidth = currentViewBox.width * zoomFactor;
  const newHeight = currentViewBox.height * zoomFactor;
  const newX = centerPoint.x - (centerPoint.x - currentViewBox.x) * zoomFactor;
  const newY = centerPoint.y - (centerPoint.y - currentViewBox.y) * zoomFactor;

  return {
    x: newX,
    y: newY,
    width: newWidth,
    height: newHeight
  };
};

/**
 * Determine grid intervals based on zoom level
 * @param {number} viewBoxWidth - Current viewBox width
 * @returns {{majorInterval: number, minorInterval: number}} Grid intervals
 */
export const calculateGridIntervals = (viewBoxWidth) => {
  if (viewBoxWidth > 100) {
    return { majorInterval: 20, minorInterval: 10 };
  } else if (viewBoxWidth > 50) {
    return { majorInterval: 10, minorInterval: 5 };
  } else if (viewBoxWidth > 20) {
    return { majorInterval: 5, minorInterval: 1 };
  } else if (viewBoxWidth > 10) {
    return { majorInterval: 2, minorInterval: 0.5 };
  } else {
    return { majorInterval: 1, minorInterval: 0.5 };
  }
};
