declare module "node-irsdk" {
  import { EventEmitter } from "events";

  interface InitOptions {
    fps?: number;
    sessionInfoUpdateInterval?: number;
  }

  interface TelemetryData {
    timestamp: Date;
    values: Record<string, any>;
  }

  interface SessionInfoData {
    timestamp: Date;
    data: {
      WeekendInfo?: any;
      DriverInfo?: any;
      SessionInfo?: any;
      [key: string]: any;
    };
  }

  class JsIrSdk extends EventEmitter {
    on(event: "Connected", listener: () => void): this;
    on(event: "Disconnected", listener: () => void): this;
    on(event: "Telemetry", listener: (data: TelemetryData) => void): this;
    on(event: "SessionInfo", listener: (data: SessionInfoData) => void): this;
    on(event: string, listener: (...args: any[]) => void): this;
  }

  function init(options?: InitOptions): void;
  function getInstance(): JsIrSdk;

  export { init, getInstance, JsIrSdk };
}
