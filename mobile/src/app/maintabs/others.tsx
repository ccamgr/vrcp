import GenericScreen from "@/components/layout/GenericScreen";
import { createMaterialTopTabNavigator } from "@react-navigation/material-top-tabs";
import { useTheme } from "@react-navigation/native";
import { Text } from "@react-navigation/elements";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import Feeds from "../others/feeds";
import EventCalendar from "../others/calendar";
import Notifications from "../others/notifications";
import Analytics from "../others/analytics";
import History from "../others/history";

const MaterialTab = createMaterialTopTabNavigator();

export default function Others() {
  const theme = useTheme();
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [labelWidths, setLabelWidths] = useState<Record<string, number>>({});
  const labels = [
    t("pages.others.tabLabel_notifications"),
    t("pages.others.tabLabel_events"),
    t("pages.others.tabLabel_feeds"),
    t("pages.others.tabLabel_history"),
    t("pages.others.tabLabel_analytics"),
  ];
  const measured = labels.every((label) => labelWidths[label] !== undefined);
  const scrollTabs =
    !width ||
    !measured ||
    Math.max(...labels.map((label) => labelWidths[label])) + 4 >
      width / labels.length;

  return (
    <GenericScreen>
      <View
        style={styles.container}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        <View
          style={styles.measurements}
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {labels.map((label) => (
            <Text
              key={label}
              style={styles.measurementLabel}
              onLayout={(event) => {
                const labelWidth = event.nativeEvent.layout.width;
                setLabelWidths((current) =>
                  current[label] === labelWidth
                    ? current
                    : { ...current, [label]: labelWidth },
                );
              }}
            >
              {label}
            </Text>
          ))}
        </View>
        <MaterialTab.Navigator
          screenOptions={{
            lazy: true,
            tabBarStyle: { backgroundColor: theme.colors.background },
            tabBarIndicatorStyle: { backgroundColor: theme.colors.primary },
            tabBarScrollEnabled: scrollTabs,
            tabBarItemStyle: scrollTabs ? styles.scrollTab : styles.fixedTab,
            tabBarLabelStyle: styles.tabLabel,
          }}
        >
          <MaterialTab.Screen
            name="notifications"
            options={{ tabBarLabel: t("pages.others.tabLabel_notifications") }}
            component={Notifications} //
          />
          <MaterialTab.Screen
            name="events"
            options={{ tabBarLabel: t("pages.others.tabLabel_events") }}
            component={EventCalendar} //
          />
          <MaterialTab.Screen
            name="feeds"
            options={{ tabBarLabel: t("pages.others.tabLabel_feeds") }}
            component={Feeds} //
          />
          <MaterialTab.Screen
            name="history"
            options={{ tabBarLabel: t("pages.others.tabLabel_history") }}
            component={History}
          />
          <MaterialTab.Screen
            name="analytics"
            options={{ tabBarLabel: t("pages.others.tabLabel_analytics") }}
            component={Analytics} //
          />
        </MaterialTab.Navigator>
      </View>
    </GenericScreen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  measurements: {
    position: "absolute",
    left: -10000,
    width: 10000,
    alignItems: "flex-start",
    opacity: 0,
  },
  measurementLabel: { fontSize: 14 },
  scrollTab: { width: "auto", minWidth: 48, paddingHorizontal: 8 },
  fixedTab: { paddingHorizontal: 2 },
  tabLabel: { marginHorizontal: 0 },
});
