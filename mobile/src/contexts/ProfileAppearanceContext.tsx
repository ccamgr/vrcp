import { PublicProfile } from "@/generated/vrcapi";
import { useSetting } from "@/contexts/SettingContext";
import { getProfileAppearance, ProfileAppearance } from "@/lib/profileTheme";
import { LinearGradient } from "expo-linear-gradient";
import { createContext, useContext, useMemo } from "react";
import { StyleSheet, View } from "react-native";

const Context = createContext<ProfileAppearance | undefined>(undefined);
export const useProfileAppearance = () => useContext(Context);

export function ProfileAppearanceScope({
  profile,
  children,
}: {
  profile?: PublicProfile;
  children: React.ReactNode;
}) {
  const { settings } = useSetting();
  const appearance = useMemo(
    () => getProfileAppearance(profile, settings.uiOptions_showProfileTheme),
    [profile, settings.uiOptions_showProfileTheme],
  );
  return (
    <Context.Provider value={appearance}>
      <View style={styles.container}>
        {appearance?.gradient && (
          <LinearGradient
            colors={appearance.gradient}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          />
        )}
        {children}
      </View>
    </Context.Provider>
  );
}

const styles = StyleSheet.create({ container: { flex: 1 } });
