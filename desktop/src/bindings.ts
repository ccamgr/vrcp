import { commands as tauriCommands, events as tauriEvents } from "./generated/bindings";
import { mockCommands, mockEvents } from "../src-tauri/mock/bindings";

export type * from "./generated/bindings";

const isTauriRuntime =
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const usingMockData = import.meta.env.DEV && !isTauriRuntime;
export const commands: typeof tauriCommands = usingMockData ? mockCommands : tauriCommands;
export const events: typeof tauriEvents = usingMockData ? mockEvents : tauriEvents;
