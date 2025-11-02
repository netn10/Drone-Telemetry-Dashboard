/**
 * Custom hook for managing map pan and zoom controls
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { MAP_CONFIG } from '../constants';
import { clientToSvgCoords, calculateZoomViewBox } from '../utils';

/**
 * Hook for managing map pan and zoom controls
 * @returns {Object} Map control state and handlers
 */
export const useMapControls = () => {
  const [viewBox, setViewBox] = useState(MAP_CONFIG.INITIAL_VIEWBOX);
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const svgRef = useRef(null);

  /**
   * Handle mouse down event - start panning
   */
  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return; // Only left mouse button
    setIsPanning(true);
    const svg = svgRef.current;
    const coords = clientToSvgCoords(svg, e.clientX, e.clientY);
    setPanStart(coords);
  }, []);

  /**
   * Handle mouse move event - perform panning
   */
  const handleMouseMove = useCallback((e) => {
    if (!isPanning) return;
    const svg = svgRef.current;
    const coords = clientToSvgCoords(svg, e.clientX, e.clientY);

    const dx = panStart.x - coords.x;
    const dy = panStart.y - coords.y;

    setViewBox(prev => ({
      ...prev,
      x: prev.x + dx,
      y: prev.y + dy
    }));
  }, [isPanning, panStart]);

  /**
   * Handle mouse up event - stop panning
   */
  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  /**
   * Handle wheel event - perform zoom
   */
  const handleWheel = useCallback((e) => {
    const svg = svgRef.current;
    const coords = clientToSvgCoords(svg, e.clientX, e.clientY);
    const zoomFactor = e.deltaY > 0 ? MAP_CONFIG.ZOOM_FACTOR : 1 / MAP_CONFIG.ZOOM_FACTOR;
    const newViewBox = calculateZoomViewBox(viewBox, zoomFactor, coords);
    setViewBox(newViewBox);
  }, [viewBox]);

  /**
   * Zoom in programmatically
   */
  const zoomIn = useCallback(() => {
    setViewBox(prev => ({
      ...prev,
      width: prev.width / MAP_CONFIG.ZOOM_STEP,
      height: prev.height / MAP_CONFIG.ZOOM_STEP
    }));
  }, []);

  /**
   * Zoom out programmatically
   */
  const zoomOut = useCallback(() => {
    setViewBox(prev => ({
      ...prev,
      width: prev.width * MAP_CONFIG.ZOOM_STEP,
      height: prev.height * MAP_CONFIG.ZOOM_STEP
    }));
  }, []);

  /**
   * Reset view to initial state
   */
  const resetView = useCallback(() => {
    setViewBox(MAP_CONFIG.INITIAL_VIEWBOX);
  }, []);

  // Add wheel event listener with passive: false to allow preventDefault
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const wheelHandler = (e) => {
      e.preventDefault();
      handleWheel(e);
    };

    svg.addEventListener('wheel', wheelHandler, { passive: false });

    return () => {
      svg.removeEventListener('wheel', wheelHandler);
    };
  }, [handleWheel]);

  return {
    viewBox,
    setViewBox,
    svgRef,
    isPanning,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    zoomIn,
    zoomOut,
    resetView
  };
};
