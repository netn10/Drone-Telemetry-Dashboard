const {
  CONSTRAINTS,
  BATTERY_DRAIN_RATE,
  clamp,
  smoothChange,
  validateAndFilter,
  createInitialTelemetry,
  updateTelemetry,
  formatTelemetry
} = require('./telemetry');

// Suppress console.warn for expected validation warnings during tests
beforeAll(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterAll(() => {
  console.warn.mockRestore();
});

describe('Telemetry Module', () => {
  describe('Core Functions', () => {
    test('clamp should constrain values to range', () => {
      expect(clamp(-10, 0, 10)).toBe(0);
      expect(clamp(15, 0, 10)).toBe(10);
      expect(clamp(5, 0, 10)).toBe(5);
    });

    test('smoothChange should move toward target at controlled speed', () => {
      expect(smoothChange(0, 10, 1, 0, 20)).toBe(1);
      expect(smoothChange(9.5, 10, 1, 0, 20)).toBe(10); // Should reach target when close
    });

    test('validateAndFilter should enforce constraints and speed limits', () => {
      const constraint = CONSTRAINTS.altitude;
      expect(validateAndFilter(25, 10, constraint)).toBe(constraint.max);
      expect(validateAndFilter(-5, 10, constraint)).toBe(constraint.min);
    });
  });

  describe('Telemetry Lifecycle', () => {
    test('should create initial telemetry with correct defaults', () => {
      const telemetry = createInitialTelemetry();

      expect(telemetry.yaw).toBe(0);
      expect(telemetry.x).toBe(0);
      expect(telemetry.y).toBe(0);
      expect(telemetry.altitude).toBe(10);
      expect(telemetry.battery).toBe(100); // Full battery (100%)
      expect(telemetry.timestamp).toBeCloseTo(Date.now(), -2);
    });

    test('should update telemetry values toward targets', () => {
      const telemetry = createInitialTelemetry();
      const targets = { yaw: 45, x: 5, y: -3, altitude: 15 };

      updateTelemetry(telemetry, targets, false);

      expect(telemetry.yaw).toBeGreaterThan(0);
      expect(telemetry.x).toBeGreaterThan(0);
      expect(telemetry.y).toBeLessThan(0);
      expect(telemetry.altitude).toBeGreaterThan(10);
    });

    test('should drain battery percentage over time and stay at 0% when depleted', () => {
      const telemetry = createInitialTelemetry();
      const targets = { yaw: 0, x: 0, y: 0, altitude: 10 };

      const initialPercentage = telemetry.battery;
      updateTelemetry(telemetry, targets, false);
      expect(telemetry.battery).toBeCloseTo(initialPercentage - BATTERY_DRAIN_RATE, 4);

      // Test battery stays at 0% when depleted
      telemetry.battery = 0;
      updateTelemetry(telemetry, targets, false);
      expect(telemetry.battery).toBe(0);
    });

    test('should format telemetry data correctly', () => {
      const telemetry = {
        yaw: 45.12345,
        x: 3.456789,
        y: -2.987654,
        altitude: 15.111111,
        battery: 87.654321,
        timestamp: 1234567890
      };

      const formatted = formatTelemetry(telemetry);

      expect(formatted.yaw).toBe(45.12);
      expect(formatted.x).toBe(3.46);
      expect(formatted.y).toBe(-2.99);
      expect(formatted.altitude).toBe(15.11);
      expect(formatted.battery).toBe(87.65);
    });
  });

  describe('Realistic Scenarios', () => {
    test('should maintain constraints during extended flight simulation', () => {
      const telemetry = createInitialTelemetry();
      const targets = { yaw: 90, x: 8, y: 8, altitude: 18 };

      // Simulate 50 updates (realistic flight duration)
      for (let i = 0; i < 50; i++) {
        updateTelemetry(telemetry, targets, false);

        expect(telemetry.yaw).toBeGreaterThanOrEqual(CONSTRAINTS.yaw.min);
        expect(telemetry.yaw).toBeLessThanOrEqual(CONSTRAINTS.yaw.max);
        expect(telemetry.x).toBeGreaterThanOrEqual(CONSTRAINTS.x.min);
        expect(telemetry.x).toBeLessThanOrEqual(CONSTRAINTS.x.max);
        expect(telemetry.y).toBeGreaterThanOrEqual(CONSTRAINTS.y.min);
        expect(telemetry.y).toBeLessThanOrEqual(CONSTRAINTS.y.max);
        expect(telemetry.altitude).toBeGreaterThanOrEqual(CONSTRAINTS.altitude.min);
        expect(telemetry.altitude).toBeLessThanOrEqual(CONSTRAINTS.altitude.max);
        expect(telemetry.battery).toBeGreaterThanOrEqual(CONSTRAINTS.battery.min);
        expect(telemetry.battery).toBeLessThanOrEqual(CONSTRAINTS.battery.max);
      }

      expect(telemetry.battery).toBeLessThan(100); // Battery percentage should have drained
    });

    test('should handle noise without breaking constraints', () => {
      const telemetry = createInitialTelemetry();
      const targets = { yaw: 45, x: 5, y: 5, altitude: 15 };

      // Test with noise enabled
      for (let i = 0; i < 20; i++) {
        updateTelemetry(telemetry, targets, true);

        expect(telemetry.yaw).toBeGreaterThanOrEqual(CONSTRAINTS.yaw.min);
        expect(telemetry.yaw).toBeLessThanOrEqual(CONSTRAINTS.yaw.max);
        expect(telemetry.altitude).toBeGreaterThanOrEqual(CONSTRAINTS.altitude.min);
        expect(telemetry.altitude).toBeLessThanOrEqual(CONSTRAINTS.altitude.max);
      }
    });
  });
});
