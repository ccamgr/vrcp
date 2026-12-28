import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { VRCHAT_NOTIFICATION_TASK_NAME } from "./notificationsTask";
import { DESKTOP_LOG_SYNC_TASK_NAME } from "./desktopLogSyncTask";

const TASK_NAMES = [VRCHAT_NOTIFICATION_TASK_NAME, DESKTOP_LOG_SYNC_TASK_NAME];
const WORKER_INTERVAL_MINUTES = 15;
let registrationInFlight: Promise<void> | undefined;

export async function registerBackgroundTaskAsync() {
  if (registrationInFlight) return registrationInFlight;

  const registration = (async () => {
    try {
      const registered = await Promise.all(
        TASK_NAMES.map((name) => TaskManager.isTaskRegisteredAsync(name)),
      );
      const options = await Promise.all(
        TASK_NAMES.map((name, index) => registered[index]
          ? TaskManager.getTaskOptionsAsync<BackgroundTask.BackgroundTaskOptions>(name)
          : null),
      );
      if (options.every((option) => option?.minimumInterval === WORKER_INTERVAL_MINUTES)) return;

      for (const [index, name] of TASK_NAMES.entries()) {
        if (registered[index]) await BackgroundTask.unregisterTaskAsync(name);
      }
      for (const name of TASK_NAMES) {
        await BackgroundTask.registerTaskAsync(name, { minimumInterval: WORKER_INTERVAL_MINUTES });
      }
    } catch (error) {
      console.error("Failed to register background tasks", error);
    }
  })();
  registrationInFlight = registration;
  try {
    await registration;
  } finally {
    if (registrationInFlight === registration) registrationInFlight = undefined;
  }
}

export async function unregisterBackgroundTaskAsync() {
  try {
    if (registrationInFlight) await registrationInFlight;
    for (const name of TASK_NAMES) {
      if (await TaskManager.isTaskRegisteredAsync(name)) {
        await BackgroundTask.unregisterTaskAsync(name);
      }
    }
  } catch (error) {
    console.error("Failed to unregister background tasks", error);
  }
}
