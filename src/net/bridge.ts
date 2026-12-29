/** What the desktop app offers the page (desktop/preload.cjs). Absent in a browser. */
export interface LanEvent { t: 'open' | 'text' | 'close'; id: number; text?: string }
export interface Bridge {
  desktop: true; platform: string; version: string;
  lan: {
    /** Starts listening. The key is checked before the page hears about anyone. */
    start(key: number): Promise<{ port: number; addresses: { name: string; address: string }[] } | { error: string }>;
    stop(): Promise<void>;
    send(id: number, text: string): void;
    drop(id: number): void;
    on(f: (e: LanEvent) => void): void;
  };
  files: { read(name: string): Promise<string | null>; write(name: string, text: string): Promise<boolean>; remove(name: string): Promise<void> };
  fullscreen(on?: boolean): Promise<boolean>;
  /** Keep the screen from sleeping while a room is being played. */
  awake(on: boolean): void;
  quit(): void;
}
export const bridge = (): Bridge | undefined => (globalThis as any).halfamap;
