import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import * as Notifications from 'expo-notifications';
import StorageWrapper from '@/lib/wrappers/storageWrapper';
import * as SecureStore from "expo-secure-store";
import { AuthenticationApi, Configuration, Notification, NotificationsApi, UsersApi, OrderOption, SortOption } from '@/generated/vrcapi';
import { isAxiosError } from 'axios';
import { getUserAgent } from '@/lib/utils';
import { extractNotificationContent } from '@/lib/funcs/extractNotificationContent';
import { hasVrcIdPrefix, isCurrentAccount, isRequiresTwoFactorAuth } from '@/lib/vrcapiModels';
import { BACKGROUND_REAUTH_BLOCKED_USER_ID, withAuthMutationLock } from '@/lib/backgroundAuth';
import { selectBackgroundNotifications } from '@/lib/backgroundNotifications';

export const VRCHAT_NOTIFICATION_TASK_NAME = 'BACKGROUND_VRCHAT_NOTIFICATION_TASK';
const LAST_CHECKED_KEY = 'BACKGROUND_VRCHAT_NOTIFICATION_TASK_LAST_CHECKED';

TaskManager.defineTask(VRCHAT_NOTIFICATION_TASK_NAME, async () => withAuthMutationLock(async () => {
  const now = new Date();
  console.log(`[Background Task] Executed at: ${now.toISOString()}`);

  try {
    const [authCookie, tfaCookie, username, password, accountId] = await Promise.all([
      SecureStore.getItemAsync("auth_authCookie"),
      SecureStore.getItemAsync("auth_2faCookie"),
      SecureStore.getItemAsync("auth_secret_username"),
      SecureStore.getItemAsync("auth_secret_password"),
      StorageWrapper.getItemAsync("auth_user_id"),
    ]);

    const createConfig = (auth: string | null, tfa: string | null) => {
      const cookies = [auth && `auth=${auth}`, tfa && `twoFactorAuth=${tfa}`].filter(Boolean);
      return new Configuration({
        baseOptions: {
          timeout: 15000,
          headers: {
            "User-Agent": getUserAgent(),
            ...(cookies.length ? { Cookie: cookies.join("; ") } : {}),
          },
        },
      });
    };
    const fetchNotifications = (config: Configuration) =>
      new NotificationsApi(config).getNotifications({
        type: "all",
        after: "five_days_ago",
        n: 20,
        offset: 0,
      }, {
        params: { sort: SortOption.CreatedAt, order: OrderOption.Descending },
      });

    let conf = createConfig(authCookie, tfaCookie);
    let responses;
    try {
      if (!authCookie) throw new Error("No saved auth cookie");
      responses = await fetchNotifications(conf);
    } catch (error) {
      const authenticationFailed = !authCookie ||
        (isAxiosError(error) && (error.response?.status === 401 || error.response?.status === 403));
      if (!authenticationFailed || !username || !password || !accountId) throw error;
      if (await StorageWrapper.getItemAsync(BACKGROUND_REAUTH_BLOCKED_USER_ID) === accountId) {
        return BackgroundTask.BackgroundTaskResult.Success;
      }

      const loginConfig = new Configuration({
        username,
        password,
        baseOptions: {
          timeout: 15000,
          headers: {
            "User-Agent": getUserAgent(),
            ...(tfaCookie ? { Cookie: `twoFactorAuth=${tfaCookie}` } : {}),
          },
        },
      });
      const login = await new AuthenticationApi(loginConfig).getCurrentUser();
      if (isRequiresTwoFactorAuth(login.data)) {
        if (await StorageWrapper.getItemAsync("auth_user_id") === accountId &&
            await SecureStore.getItemAsync("auth_authCookie") === authCookie) {
          await StorageWrapper.setItemAsync(BACKGROUND_REAUTH_BLOCKED_USER_ID, accountId);
        }
        return BackgroundTask.BackgroundTaskResult.Success;
      }
      if (!isCurrentAccount(login.data) || login.data.id !== accountId) {
        throw new Error("Background reauthentication requires user action");
      }
      const setCookie = login.headers?.["set-cookie"];
      const cookieHeaders = Array.isArray(setCookie) ? setCookie.join("; ") : String(setCookie ?? "");
      const newAuthCookie = cookieHeaders.match(/(?:^|[,;]\s*)auth=([^;]+)/)?.[1];
      const newTfaCookie = cookieHeaders.match(/(?:^|[,;]\s*)twoFactorAuth=([^;]+)/)?.[1] ?? tfaCookie;
      if (!newAuthCookie) throw new Error("Background reauthentication returned no auth cookie");
      if (await StorageWrapper.getItemAsync("auth_user_id") !== accountId ||
          await SecureStore.getItemAsync("auth_authCookie") !== authCookie) {
        throw new Error("Authentication changed during background reauthentication");
      }
      await SecureStore.setItemAsync("auth_authCookie", newAuthCookie);
      if (newTfaCookie && newTfaCookie !== tfaCookie) {
        await SecureStore.setItemAsync("auth_2faCookie", newTfaCookie);
      }
      await StorageWrapper.removeItemAsync(BACKGROUND_REAUTH_BLOCKED_USER_ID);
      conf = createConfig(newAuthCookie, newTfaCookie);
      responses = await fetchNotifications(conf);
    }
    const usersApi = new UsersApi(conf);

    const lastNotified = await StorageWrapper.getItemAsync(LAST_CHECKED_KEY);
    const notifications: Notification[] = responses.data;
    const { notifications: newNotifications, latest } =
      selectBackgroundNotifications(notifications, lastNotified);
    if (latest && latest !== lastNotified) {
      await StorageWrapper.setItemAsync(LAST_CHECKED_KEY, latest);
    }

    if (newNotifications.length > 0) {
      // Simple memory cache to avoid fetching the same user multiple times in one task run
      const fetchedUsers: Record<string, string> = {};

      await Promise.all(newNotifications.map(async (notif) => {
        let senderNameStr = "";

        // Fetch displayName using senderUserId
        if (hasVrcIdPrefix(notif.senderUserId, "usr_")) {
          try {
            if (fetchedUsers[notif.senderUserId]) {
              senderNameStr = `${fetchedUsers[notif.senderUserId]}: `;
            } else {
              const userRes = await usersApi.getUser({ userId: notif.senderUserId });
              const displayName = userRes.data.displayName;
              fetchedUsers[notif.senderUserId] = displayName;
              senderNameStr = `${displayName}: `;
            }
          } catch {
            console.warn("Failed to fetch notification sender info");
            senderNameStr = "Unknown User: ";
          }
        }

        const { title, contents } = extractNotificationContent(notif);
        const bodyText = senderNameStr + contents.join("\n");

        await Notifications.scheduleNotificationAsync({
          content: {
            title: title || "VRChat",
            body: bodyText,
            data: {
              type: "vrc_notification",
              notificationId: notif.id || "",
              notificationsender: notif.senderUserId || "",
              notificationType: notif.type || "",
            },
          },
          trigger: null,
        });
      }));

      return BackgroundTask.BackgroundTaskResult.Success;
    } else {
      console.log(`[Background Task] No new notifications.`);
      return BackgroundTask.BackgroundTaskResult.Success;
    }
  } catch (error) {
    if (isAxiosError(error)) {
      console.error("[Background Task] Request failed", { status: error.response?.status });
    } else {
      console.error("[Background Task] Failed");
    }
    return BackgroundTask.BackgroundTaskResult.Success;
  }
}));
