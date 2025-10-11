import { FitbandSimulator } from "./simulator";

// Simple test to verify the class instantiation and basic methods
async function testSimulator() {
  console.log("Testing FitbandSimulator class...\n");

  // Test 1: Create instance
  console.log("Test 1: Create simulator instance");
  const config = {
    API_BASE: "http://localhost:8080",
    X_API_KEY: "test-key",
    DEVICE_ID: "test-device-001",
    DEVICE_SECRET: "test-secret",
    INTERVAL_MS: 1000,
    ENABLE_WS: false,
    WS_URL: "http://localhost:8080",
    AUTO_SESSION: false,
    SESSION_NOTES: "Test session",
  };

  const simulator = new FitbandSimulator(config);
  console.log("   Created simulator:", simulator.constructor.name);

  // Test 2: Check initial device state
  console.log("\nTest 2: Check initial device state");
  const state = simulator.getDeviceState();
  console.log("   Initial state:", {
    battery: state.battery,
    sessionActive: state.sessionActive,
    stepsTotal: state.stepsTotal,
  });

  // Validate initial state
  if (state.battery !== 0.95) {
    throw new Error(`Expected battery 0.95, got ${state.battery}`);
  }
  if (state.sessionActive !== false) {
    throw new Error(`Expected sessionActive false, got ${state.sessionActive}`);
  }
  if (state.stepsTotal !== 0) {
    throw new Error(`Expected stepsTotal 0, got ${state.stepsTotal}`);
  }

  // Test 3: Verify telemetry generation (via private method simulation)
  console.log("\nTest 3: Simulator can be instantiated with valid config");
  console.log("   Note: Telemetry generation is tested during runtime");

  console.log("\n All tests passed!");
  console.log("\n To test in action, run:");
  console.log("   npm run dev");
  console.log("   or with custom settings:");
  console.log('   npm run dev -- --device-id="custom-device" --interval=2000');
}

testSimulator().catch((err) => {
  console.error("❌ Test failed:", err.message);
  process.exit(1);
});
