/**
 * Custom hook for managing WebSocket connection and telemetry data
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { WS_URL, RECONNECT_INTERVAL, PING_INTERVAL, INITIAL_TELEMETRY, CONNECTION_STATUS, EMA_FACTORS } from '../constants';

/**
 * Hook for managing WebSocket connection and telemetry data
 * @returns {Object} WebSocket state and controls
 */
export const useWebSocket = () => {
  const [telemetry, setTelemetry] = useState(INITIAL_TELEMETRY);
  const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.DISCONNECTED);
  const [latency, setLatency] = useState(0);
  const [updateRateHz, setUpdateRateHz] = useState(0);
  const [reconnectCountdown, setReconnectCountdown] = useState(null);

  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectCountdownIntervalRef = useRef(null);
  const pingIntervalRef = useRef(null);
  const pathRef = useRef([]);
  const lastReceiveTsRef = useRef(null);
  const latencyEmaRef = useRef(0);
  const updateRateEmaRef = useRef(0);

  /**
   * Schedule a reconnection attempt
   */
  const scheduleReconnect = useCallback(() => {
    let countdown = Math.floor(RECONNECT_INTERVAL / 1000);
    setReconnectCountdown(countdown);

    // Update countdown every second
    reconnectCountdownIntervalRef.current = setInterval(() => {
      countdown -= 1;
      if (countdown > 0) {
        setReconnectCountdown(countdown);
      } else {
        clearInterval(reconnectCountdownIntervalRef.current);
        reconnectCountdownIntervalRef.current = null;
      }
    }, 1000);

    // Attempt reconnection
    reconnectTimeoutRef.current = setTimeout(() => {
      console.log('Attempting to reconnect...');
      connect();
    }, RECONNECT_INTERVAL);
  }, []);

  /**
   * Send a charge command to the server
   */
  const chargeBattery = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      console.log('Sending charge command to server...');
      wsRef.current.send(JSON.stringify({ command: 'charge' }));
    } else {
      console.warn('Cannot charge: WebSocket not connected');
    }
  }, []);

  /**
   * Connect to WebSocket server
   */
  const connect = useCallback(() => {
    // Clear any existing reconnect timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (reconnectCountdownIntervalRef.current) {
      clearInterval(reconnectCountdownIntervalRef.current);
      reconnectCountdownIntervalRef.current = null;
    }

    setReconnectCountdown(null);
    setConnectionStatus(CONNECTION_STATUS.CONNECTING);

    try {
      const ws = new WebSocket(WS_URL);

      ws.onopen = () => {
        console.log('Connected to telemetry server');
        setConnectionStatus(CONNECTION_STATUS.CONNECTED);

        // Start sending periodic pings for RTT-based latency measurement
        pingIntervalRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
              type: 'ping',
              clientTimestamp: Date.now()
            }));
          }
        }, PING_INTERVAL);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          // Validate received data structure
          if (typeof data !== 'object' || data === null) {
            console.error('Invalid data: not an object');
            return;
          }

          // Handle pong response for RTT-based latency measurement
          if (data.type === 'pong') {
            const receiveTime = Date.now();
            const sendTime = data.clientTimestamp;

            // Calculate RTT (Round-Trip Time)
            const rtt = receiveTime - sendTime;

            // One-way latency is approximately RTT/2
            // This method doesn't rely on clock synchronization between client and server
            const calculatedLatency = Math.max(0, rtt / 2);

            // Apply EMA smoothing to reduce jitter
            latencyEmaRef.current = latencyEmaRef.current
              ? latencyEmaRef.current * EMA_FACTORS.LATENCY.OLD + calculatedLatency * EMA_FACTORS.LATENCY.NEW
              : calculatedLatency;

            setLatency(Math.round(latencyEmaRef.current));
            return;
          }

          // Validate required fields and types for telemetry data
          const requiredFields = ['yaw', 'x', 'y', 'altitude', 'battery', 'timestamp'];
          for (const field of requiredFields) {
            if (typeof data[field] !== 'number' || isNaN(data[field])) {
              console.error(`Invalid data: ${field} must be a valid number`);
              return;
            }
          }

          // Validate value ranges (match server constraints)
          if (data.yaw < -180 || data.yaw > 180) {
            console.error(`Invalid yaw: ${data.yaw} (must be -180 to 180)`);
            return;
          }
          if (data.x < -10 || data.x > 15) {
            console.error(`Invalid x: ${data.x} (must be -10 to 15)`);
            return;
          }
          if (data.y < -15 || data.y > 12) {
            console.error(`Invalid y: ${data.y} (must be -15 to 12)`);
            return;
          }
          if (data.altitude < 0 || data.altitude > 25) {
            console.error(`Invalid altitude: ${data.altitude} (must be 0 to 25)`);
            return;
          }
          if (data.battery < 0 || data.battery > 100) {
            console.error(`Invalid battery percentage: ${data.battery} (must be 0 to 100%)`);
            return;
          }

          const receiveTime = Date.now();

          // Add to flight path
          pathRef.current.push({ x: data.x, y: data.y });

          // Keep only last 400 points
          if (pathRef.current.length > 400) {
            pathRef.current.shift();
          }

          // Calculate update rate with EMA (using ref)
          if (lastReceiveTsRef.current) {
            const dt = receiveTime - lastReceiveTsRef.current;
            const hz = dt > 0 ? 1000 / dt : 0;
            updateRateEmaRef.current = updateRateEmaRef.current
              ? updateRateEmaRef.current * EMA_FACTORS.UPDATE_RATE.OLD + hz * EMA_FACTORS.UPDATE_RATE.NEW
              : hz;
          }
          lastReceiveTsRef.current = receiveTime;

          // Update state immediately (no throttling for minimal latency)
          setTelemetry(data);
          setUpdateRateHz(updateRateEmaRef.current);
        } catch (error) {
          console.error('Error parsing telemetry data:', error);
        }
      };

      ws.onclose = () => {
        console.log('Disconnected from telemetry server');
        setConnectionStatus(CONNECTION_STATUS.DISCONNECTED);

        // Stop ping interval on disconnect
        if (pingIntervalRef.current) {
          clearInterval(pingIntervalRef.current);
          pingIntervalRef.current = null;
        }

        scheduleReconnect();
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus(CONNECTION_STATUS.ERROR);
      };

      wsRef.current = ws;
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      setConnectionStatus(CONNECTION_STATUS.ERROR);
      scheduleReconnect();
    }
  }, [scheduleReconnect]);

  // Initial connection on component mount
  useEffect(() => {
    connect();

    // Cleanup on unmount
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (reconnectCountdownIntervalRef.current) {
        clearInterval(reconnectCountdownIntervalRef.current);
      }
      if (pingIntervalRef.current) {
        clearInterval(pingIntervalRef.current);
      }
    };
  }, [connect]);

  return {
    telemetry,
    connectionStatus,
    latency,
    updateRateHz,
    reconnectCountdown,
    pathRef,
    connect,
    chargeBattery
  };
};
