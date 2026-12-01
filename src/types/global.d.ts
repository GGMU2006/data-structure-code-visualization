export {};

export interface AppInfo {
  version: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  pythonReady: boolean;
  packaged: boolean;
}

export interface CodeverseApi {
  platform: string;
  minimize(): void;
  toggleMaximize(): void;
  close(): void;
  isMaximized(): Promise<boolean>;
  onMaximizedChange(callback: (maximized: boolean) => void): () => void;
  openExternal(url: string): Promise<void>;
  appInfo(): Promise<AppInfo>;
}

declare global {
  interface Window {
    codeverse?: CodeverseApi;
  }
}
