/// <reference types="vite/client" />
import type { LocalForgeApi } from '../electron/preload';

declare global {
  interface Window {
    localforge: LocalForgeApi;
  }
}
