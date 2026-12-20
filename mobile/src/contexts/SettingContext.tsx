import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { vrcColors } from "@/configs/vrchat";
import { FriendLocationFilter } from "@/lib/funcs/filterFriendLocations";
import StorageWrapper from "@/lib/wrappers/storageWrapper";
import { createSettingsWriter } from "@/lib/settingsWriter";

type HomeTabVariant = "friend-locations" | "feeds" | "events";

export interface Setting {
  // ui
  uiOptions_homeTabTopVariant: HomeTabVariant;
  uiOptions_homeTabBottomVariant: HomeTabVariant;
  uiOptions_homeTabSeparatePos: number;
  uiOptions_cardViewColumns: number;
  uiOptions_colorSchema: "light" | "dark" | "system";
  uiOptions_showProfileTheme: boolean;
  uiOptions_friendBadgeColor: string;
  uiOptions_favoriteFriendGroupColors: Record<string, string>;
  uiOptions_homeFriendLocationFilter: FriendLocationFilter;
  uiOptions_friendLocationsFilter: FriendLocationFilter;
  // notifications
  notificationOptions_usePushNotification: boolean;
  notificationOptions_allowedNotificationTypes: string[];
  // pipeline
  pipelineOptions_keepMsgNum: number;
  pipelineOptions_enableOnBackground: boolean;
  // other
  otherOptions_desktopAppURL: string | null;
  otherOptions_sendDebugLogs: boolean;
  otherOptions_enableJsonViewer: boolean;
}

export type SettingKey = keyof Setting;

const defaultSettings: Setting = {
  uiOptions_homeTabTopVariant: "events",
  uiOptions_homeTabBottomVariant: "friend-locations",
  uiOptions_homeTabSeparatePos: 30,
  uiOptions_cardViewColumns: 2,
  uiOptions_colorSchema: "system",
  uiOptions_showProfileTheme: false,
  uiOptions_friendBadgeColor: vrcColors.friend.slice(0, 7),
  uiOptions_favoriteFriendGroupColors: {},
  uiOptions_homeFriendLocationFilter: {
    enabledFavoriteGroups: {},
    includeNonFavorite: false,
    showUnlocatableFriends: true,
  },
  uiOptions_friendLocationsFilter: {
    enabledFavoriteGroups: {},
    includeNonFavorite: true,
    showUnlocatableFriends: true,
  },
  notificationOptions_usePushNotification: false,
  notificationOptions_allowedNotificationTypes: [],
  pipelineOptions_keepMsgNum: 100,
  pipelineOptions_enableOnBackground: false,
  otherOptions_desktopAppURL: null,
  otherOptions_sendDebugLogs: false,
  otherOptions_enableJsonViewer: false,
};

interface SettingContextType {
  settings: Setting;
  defaultSettings: Setting;
  saveSettings: (
    newSettings: Partial<Setting> | ((previous: Setting) => Partial<Setting>),
  ) => Promise<void>;
  loadSettings: () => Promise<Setting>;
  isLoaded: boolean;
}

const Context = createContext<SettingContextType | undefined>(undefined);
export const useSetting = () => {
  const context = useContext(Context);
  if (!context)
    throw new Error("useSetting must be used within a SettingProvider");
  return context;
};

export const SettingProvider: React.FC<{ children?: React.ReactNode }> = ({
  children,
}) => {
  const [settings, setSettings] = useState<Setting>(defaultSettings);
  const [isLoaded, setIsLoaded] = useState(false);
  const writer = useRef(
    createSettingsWriter<Setting>(defaultSettings, async (changes) => {
      const entries = Object.entries(changes).map(
        ([key, value]) => [key, JSON.stringify(value)] as [string, string],
      );
      await StorageWrapper.multiSet(entries);
    }),
  ).current;

  useEffect(() => {
    loadSettings().then((loadedSettings) => {
      writer.replace(loadedSettings);
      setSettings(loadedSettings);
      setIsLoaded(true);
    });
  }, []);

  const saveSettings = async (
    newSettings: Partial<Setting> | ((previous: Setting) => Partial<Setting>),
  ) => {
    const { value, persisted } = writer.update(newSettings);
    setSettings(value);
    await persisted;
  };

  const loadSettings = async (): Promise<Setting> => {
    const storedSettings = await StorageWrapper.multiGet(
      Object.keys(defaultSettings),
    );
    const newSettings = { ...defaultSettings };

    storedSettings.forEach(([key, value]) => {
      if (value !== null && key in defaultSettings) {
        const typedKey = key as SettingKey;
        try {
          // Cast type to fix TS error safely
          (newSettings as any)[typedKey] = JSON.parse(value);
        } catch (e) {
          console.error(`Failed to parse setting for ${key}`);
        }
      }
    });
    return newSettings;
  };

  return (
    <Context.Provider
      value={{
        settings,
        defaultSettings,
        saveSettings,
        loadSettings,
        isLoaded,
      }}
    >
      {/* Wait for settings to load before rendering children to prevent UI flash */}
      {isLoaded ? children : null}
    </Context.Provider>
  );
};
