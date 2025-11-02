/**
 * Custom hook for managing touch gestures (pan and pinch-to-zoom)
 */

import { useState, useCallback, useEffect } from 'react';
import { MAP_CONFIG } from '../constants';
import { getTouchDistance, getTouchCenter, clientToSvgCoords, calculateZoomViewBox } from '../utils';

/**
 * Hook for managing touch gestures on the map
 * @param {React.RefObject} svgRef - Reference to SVG element
 * @param {Object} viewBox - Current viewBox state
 * @param {Function} setViewBox - Function to update viewBox
 * @returns {Object} Touch gesture handlers and state
 */
export const useTouchGestures = (svgRef, viewBox, setViewBox) => {
  const [lastTouchDistance, setLastTouchDistance] = useState(null);
  const [lastTouchCenter, setLastTouchCenter] = useState(null);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  /**
   * Handle touch start event
   */
  const handleTouchStart = useCallback((e) => {
    if (e.touches.length === 1) {
      // Single touch - prepare for panning
      const svg = svgRef.current;
      const coords = clientToSvgCoords(svg, e.touches[0].clientX, e.touches[0].clientY);
      setPanStart(coords);
      setIsPanning(true);
    } else if (e.touches.length === 2) {
      // Two touches - prepare for pinch zoom
      const distance = getTouchDistance(e.touches[0], e.touches[1]);
      const center = getTouchCenter(e.touches[0], e.touches[1]);
      setLastTouchDistance(distance);
      setLastTouchCenter(center);
      setIsPanning(false);
    }
  }, [svgRef, setIsPanning]);

  /**
   * Handle touch move event
   */
  const handleTouchMove = useCallback((e) => {
    e.preventDefault();

    if (e.touches.length === 1) {
      // Single touch - perform panning
      const svg = svgRef.current;
      const coords = clientToSvgCoords(svg, e.touches[0].clientX, e.touches[0].clientY);

      const dx = panStart.x - coords.x;
      const dy = panStart.y - coords.y;

      setViewBox(prev => ({
        ...prev,
        x: prev.x + dx,
        y: prev.y + dy
      }));
    } else if (e.touches.length === 2) {
      // Two touches - perform pinch zoom
      const distance = getTouchDistance(e.touches[0], e.touches[1]);
      const center = getTouchCenter(e.touches[0], e.touches[1]);

      if (lastTouchDistance !== null && lastTouchCenter !== null) {
        const svg = svgRef.current;
        const coords = clientToSvgCoords(svg, center.x, center.y);

        const zoomFactor = lastTouchDistance / distance;
        const newViewBox = calculateZoomViewBox(viewBox, zoomFactor, coords);
        setViewBox(newViewBox);
      }

      setLastTouchDistance(distance);
      setLastTouchCenter(center);
    }
  }, [svgRef, panStart, lastTouchDistance, lastTouchCenter, viewBox, setViewBox]);

  /**
   * Handle touch end event
   */
  const handleTouchEnd = useCallback((e) => {
    if (e.touches.length === 0) {
      // All touches ended
      setIsPanning(false);
      setLastTouchDistance(null);
      setLastTouchCenter(null);
    } else if (e.touches.length === 1) {
      // Transition from pinch to pan
      setLastTouchDistance(null);
      setLastTouchCenter(null);
      const svg = svgRef.current;
      const coords = clientToSvgCoords(svg, e.touches[0].clientX, e.touches[0].clientY);
      setPanStart(coords);
      setIsPanning(true);
    }
  }, [svgRef, setIsPanning]);

  /**
   * Attach touch event listeners with non-passive option
   * This allows preventDefault() to work properly
   */
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    // Add non-passive event listeners to allow preventDefault()
    svg.addEventListener('touchstart', handleTouchStart, { passive: false });
    svg.addEventListener('touchmove', handleTouchMove, { passive: false });
    svg.addEventListener('touchend', handleTouchEnd, { passive: false });

    return () => {
      svg.removeEventListener('touchstart', handleTouchStart);
      svg.removeEventListener('touchmove', handleTouchMove);
      svg.removeEventListener('touchend', handleTouchEnd);
    };
  }, [svgRef, handleTouchStart, handleTouchMove, handleTouchEnd]);

  return {
    isPanning
  };
};
