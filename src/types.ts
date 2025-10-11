export type TelemetryIn = {
  deviceId: string;
  timestamp: string;
  messageId: string;
  metrics: {
    heartRate: number;
    stepsDelta: number;
    caloriesDelta: number;
    battery: number;
  };
  motion?: { ax?: number; ay?: number; az?: number };
};

export type DeviceState = {
  battery: number;
  sessionActive: boolean;
  stepsTotal: number;
};

export enum Commands {
  StartSession = "startSession",
  StopSession = "stopSession",
  Vibrate = "vibrate",
}

export type Command = {
  name: Commands;
  payload?: any;
};
