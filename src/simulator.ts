import { randomUUID } from "crypto";
import { io as ioClient, Socket } from "socket.io-client";
import { hmacSha256Hex } from "./hmac";
import { TelemetryIn, DeviceState, Command, Commands } from "./types";

export interface SimulatorConfig {
  API_BASE: string;
  X_API_KEY: string;
  DEVICE_ID: string;
  DEVICE_SECRET: string;
  INTERVAL_MS: number;
  ENABLE_WS: boolean;
  WS_URL: string;
  AUTO_SESSION: boolean;
  SESSION_NOTES: string;
}

export class FitbandSimulator {
  private config: SimulatorConfig;
  private deviceState: DeviceState;
  private socket?: Socket;
  private timer?: NodeJS.Timeout;

  constructor(config: SimulatorConfig) {
    this.config = config;
    this.deviceState = {
      battery: 0.95,
      sessionActive: false,
      stepsTotal: 0,
    };
  }

  private randomNormal(mu: number, sigma: number): number {
    const u = 1 - Math.random();
    const v = 1 - Math.random();
    return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  private genTelemetry(): TelemetryIn {
    const active = Math.random() < 0.5;
    const stepsDelta = active ? Math.max(0, Math.round(this.randomNormal(3, 2))) : 0;
    this.deviceState.stepsTotal += stepsDelta;
    this.deviceState.battery = Math.max(
      0.05,
      this.deviceState.battery - (Math.random() * 0.0008 + 0.0002)
    );

    const heartRateBase = active ? 110 : 70;
    const heartRate = Math.max(
      60,
      Math.min(180, Math.round(heartRateBase + this.randomNormal(0, 10)))
    );

    return {
      deviceId: this.config.DEVICE_ID,
      timestamp: new Date().toISOString(),
      messageId: randomUUID(),
      metrics: {
        heartRate,
        stepsDelta,
        caloriesDelta: +(stepsDelta * 0.04).toFixed(3),
        battery: +this.deviceState.battery.toFixed(3),
      },
      motion: {
        ax: +this.randomNormal(0, 0.05).toFixed(3),
        ay: +this.randomNormal(0, 0.06).toFixed(3),
        az: +this.randomNormal(0, 0.05).toFixed(3),
      },
    };
  }

  private async httpPost(path: string, bodyObj: any): Promise<any> {
    const body = JSON.stringify(bodyObj);

    const headers: Record<string, string> = {
      "content-type": "application/json",
      "x-device-id": this.config.DEVICE_ID,
      "x-api-key": this.config.X_API_KEY,
      "x-sign": hmacSha256Hex(body, this.config.DEVICE_SECRET),
    };

    const res = await fetch(`${this.config.API_BASE}${path}`, {
      method: "POST",
      headers,
      body,
    });

    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`POST ${path} -> ${res.status} ${txt}`);
    }

    return res.json();
  }

  private async ingestOnce(): Promise<void> {
    const point = this.genTelemetry();
    try {
      if (this.config.ENABLE_WS && this.socket?.connected) {
        this.socket.emit("telemetry", point);
        console.log(
          `[WS] [${point.timestamp}] HR=${point.metrics.heartRate} steps+${point.metrics.stepsDelta} batt=${point.metrics.battery}`
        );
      } else {
        await this.httpPost("/ingest", point);
        console.log(
          `[HTTP] [${point.timestamp}] HR=${point.metrics.heartRate} steps+${point.metrics.stepsDelta} batt=${point.metrics.battery}`
        );
      }
    } catch (e: any) {
      console.error("ingest error:", e.message);
    }
  }

  private setupSocket(): void {
    if (!this.config.ENABLE_WS) return;

    this.socket = ioClient(this.config.WS_URL, { path: "/ws" });

    this.socket.on("connect", () => {
      console.log("WS connected -> join", this.config.DEVICE_ID);
      this.socket!.emit("join", this.config.DEVICE_ID);
    });

    this.socket.on("command", (cmd: Command) => {
      console.log("📡 command:", cmd);
      if (cmd?.name === Commands.StartSession) this.deviceState.sessionActive = true;
      if (cmd?.name === Commands.StopSession) this.deviceState.sessionActive = false;
      if (cmd?.name === Commands.Vibrate)
        console.log("vibrate", cmd?.payload?.durationMs ?? 500, "ms");
    });

    this.socket.on("disconnect", () => {
      console.log("WS disconnected");
    });
  }

  // Session management
  private async ensureSession(): Promise<void> {
    if (!this.config.AUTO_SESSION) return;

    try {
      await this.httpPost(`/devices/${this.config.DEVICE_ID}/sessions/start`, {
        notes: this.config.SESSION_NOTES,
      });
      this.deviceState.sessionActive = true;
      console.log("Auto-session started");
    } catch (e: any) {
      console.warn("Auto-session start failed:", e.message);
    }
  }

  private async stopSession(): Promise<void> {
    if (!this.config.AUTO_SESSION) return;

    try {
      await this.httpPost(`/devices/${this.config.DEVICE_ID}/sessions/stop`, {});
      this.deviceState.sessionActive = false;
      console.log("Auto-session stopped");
    } catch (e: any) {
      console.warn("Auto-session stop failed:", e.message);
    }
  }

  async start(): Promise<void> {
    console.log("Mock fitband simulator starting with config:", this.config);
    this.setupSocket();
    await this.ensureSession();

    this.timer = setInterval(() => this.ingestOnce(), this.config.INTERVAL_MS);

    const cleanup = async () => {
      if (this.timer) clearInterval(this.timer);
      if (this.socket) this.socket.disconnect();
      await this.stopSession();
      process.exit(0);
    };

    process.on("SIGINT", cleanup);
    process.on("SIGTERM", cleanup);
  }

  getDeviceState(): DeviceState {
    return { ...this.deviceState };
  }
}

