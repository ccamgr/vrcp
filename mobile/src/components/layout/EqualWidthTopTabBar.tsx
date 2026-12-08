import { Text } from "@react-navigation/elements";
import {
  MaterialTopTabBar,
  type MaterialTopTabBarProps,
} from "@react-navigation/material-top-tabs";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

export default function EqualWidthTopTabBar(props: MaterialTopTabBarProps) {
  const [width, setWidth] = useState(0);
  const tabWidth = width / props.state.routes.length;
  const descriptors = Object.fromEntries(
    props.state.routes.map((route) => {
      const descriptor = props.descriptors[route.key];
      const label = descriptor.options.tabBarLabel;
      const labelText =
        typeof label === "string"
          ? label
          : (descriptor.options.title ?? route.name);
      return [
        route.key,
        {
          ...descriptor,
          options: {
            ...descriptor.options,
            tabBarScrollEnabled: false,
            tabBarItemStyle: [styles.tab, width > 0 && { width: tabWidth }],
            tabBarAccessibilityLabel:
              descriptor.options.tabBarAccessibilityLabel ?? labelText,
            tabBarLabel:
              typeof label === "function"
                ? label
                : ({ color }: { color: string }) => (
                    <Text
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      allowFontScaling={
                        descriptor.options.tabBarAllowFontScaling
                      }
                      style={[
                        styles.label,
                        { color },
                        width > 0 && { width: Math.max(0, tabWidth - 8) },
                      ]}
                    >
                      {labelText}
                    </Text>
                  ),
          },
        },
      ];
    }),
  ) as MaterialTopTabBarProps["descriptors"];

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <MaterialTopTabBar {...props} descriptors={descriptors} />
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { paddingHorizontal: 4 },
  label: { fontSize: 14, textAlign: "center" },
});
