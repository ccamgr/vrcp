import { darkTheme, lightTheme } from "@/configs/theme";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AppMenuProvider } from "@/contexts/AppMenuContext";
import { SettingProvider, useSetting } from "@/contexts/SettingContext";
import { VRChatProvider } from "@/contexts/VRChatContext";
import { ThemeProvider, useTheme } from "@react-navigation/native";
import { Stack, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useEffect, useMemo } from "react";
import { ToastProvider } from "@/contexts/ToastContext";
import * as SplashScreen from "expo-splash-screen";

import GlobalDrawer from "@/components/layout/GlobalDrawer";
import { registerBackgroundTaskAsync } from "@/tasks";

import { db } from "@/db";
import migrations from "@/db/migration/migrations";
import { useMigrations } from "drizzle-orm/expo-sqlite/migrator";

// tanstack
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { persistOptions, queryClient } from "@/lib/queryClient";

import "@/i18n"; // i18n 初期化
import { PipelineProvider } from "@/contexts/PipelineContext";
import { routeToHome, routeToIndex } from "@/lib/route";
import { resolveColorScheme } from "@/lib/colorScheme";
import { FriendBadgeProvider } from "@/contexts/FriendBadgeContext";

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

function RootLayout() {
  const auth = useAuth();
  const theme = useTheme();
  const pathname = usePathname();
  // Run migrations
  const { success, error } = useMigrations(db, migrations);
  const isReady = !auth.isLoading && success;
  const isAuthScreen = pathname === "/";
  const isRedirectingToHome = isReady && !!auth.user && isAuthScreen;
  const isRedirectingToLogin = isReady && !auth.user && !isAuthScreen;

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    if (success) {
      console.log("Local database migrations completed.");
    }
  }, [success]);

  useEffect(() => {
    if (error) {
      console.error("Failed to initialize the local database", error);
    }
  }, [error]);

  useEffect(() => {
    if (!success) return;
    registerBackgroundTaskAsync();
  }, [success]);

  useEffect(() => {
    // Wait until initialization is complete
    if (!isReady) return;

    // Check if the user is currently on the login screen (index)
    if (auth.user && isAuthScreen) {
      // Logged in but on the login screen -> Redirect to maintabs
      routeToHome();
    } else if (!auth.user && !isAuthScreen) {
      // Not logged in but trying to access inside the app -> Redirect to login
      routeToIndex();
    }
  }, [auth.user, isAuthScreen, isReady]);

  if (error) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <Text>Unable to initialize the local database.</Text>
        <Text selectable>{error.message}</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack
        initialRouteName="index"
        screenOptions={{ headerShown: false, gestureEnabled: true }}
      >
        <Stack.Screen name="maintabs" options={{ headerShown: false }} />
        <Stack.Screen name="details" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ headerShown: false }} />
        <Stack.Screen name="others" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
      </Stack>
      {(!isReady || isRedirectingToHome || isRedirectingToLogin) && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size={48} color={theme.colors.primary} />
        </View>
      )}
      {/* <ConfirmAtFirstDialog /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
  },
});

function AppTheme({ children }: { children: React.ReactNode }) {
  const cs = useColorScheme();
  const { settings } = useSetting();
  const dark = resolveColorScheme(settings.uiOptions_colorSchema, cs) === "dark";
  const theme = useMemo(() => (dark ? darkTheme : lightTheme), [dark]);
  return <ThemeProvider value={theme}>{children}<StatusBar style={dark ? "light" : "dark"} /></ThemeProvider>;
}

export default function Root() {
  return (
    <SettingProvider>
      <VRChatProvider>
        <AuthProvider>
          <PersistQueryClientProvider
            client={queryClient}
            persistOptions={persistOptions}
          >
            <FriendBadgeProvider>
              <PipelineProvider>
                <SafeAreaProvider>
                  {/* <SafeAreaView style={{ flex: 1 }} edges={["left", "right"]}> */}
                  <GestureHandlerRootView style={{ flex: 1 }}>
                    <AppTheme>
                      <AppMenuProvider>
                        <ToastProvider>
                          <GlobalDrawer>
                            <RootLayout />
                          </GlobalDrawer>
                        </ToastProvider>
                      </AppMenuProvider>
                    </AppTheme>
                  </GestureHandlerRootView>
                  {/* </SafeAreaView> */}
                </SafeAreaProvider>
              </PipelineProvider>
            </FriendBadgeProvider>
          </PersistQueryClientProvider>
        </AuthProvider>
      </VRChatProvider>
    </SettingProvider>
  );
}
