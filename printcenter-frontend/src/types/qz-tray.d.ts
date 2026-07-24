// qz-tray ships as plain JS with no bundled type declarations (confirmed
// against the installed package -- see node_modules/qz-tray). This is a
// minimal ambient typing covering only the surface this app actually
// calls; extend it if you use more of the QZ API. Full API reference:
// https://qz.io/api/
declare module "qz-tray" {
  interface QzConfigOptions {
    copies?: number;
    colorType?: "color" | "grayscale" | "blackwhite";
    duplex?: "duplex" | "duplexShort" | false;
    orientation?: "portrait" | "landscape" | null;
    density?: number;
    size?: { width: number; height: number };
    units?: "in" | "mm" | "cm";
    scaleContent?: boolean;
    margins?: number | { top: number; right: number; bottom: number; left: number };
    legacy?: boolean;
  }

  interface QzPrintData {
    type: "pixel" | "raw";
    format: "pdf" | "html" | "image" | "command" | "plain";
    flavor: "base64" | "plain" | "file" | "hex";
    data: string;
  }

  interface QzWebsocket {
    connect(options?: { retries?: number; delay?: number }): Promise<void>;
    disconnect(): Promise<void>;
    isActive(): boolean;
  }

  interface QzPrinters {
    find(query?: string): Promise<string[]>;
    getDefault(): Promise<string>;
  }

  interface QzConfigs {
    create(printer: string, options?: QzConfigOptions): unknown;
  }

  interface QzSecurity {
    setCertificatePromise(cb: (resolve: (cert: string) => void, reject: (e: unknown) => void) => void): void;
    setSignaturePromise(
      cb: (toSign: string) => (resolve: (sig: string) => void, reject: (e: unknown) => void) => void
    ): void;
  }

  const qz: {
    websocket: QzWebsocket;
    printers: QzPrinters;
    configs: QzConfigs;
    security: QzSecurity;
    print(config: unknown, data: QzPrintData[]): Promise<void>;
  };

  export default qz;
}
