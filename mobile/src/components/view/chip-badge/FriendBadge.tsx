import { useFriendBadges } from "@/contexts/FriendBadgeContext";
import { useTranslation } from "react-i18next";
import { resolveFriendBadgeColor } from "@/lib/funcs/friendBadge";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import IconSymbol from "../icon-components/IconView";

export default function FriendBadge({
  userId,
  isFriend,
  overlay = false,
  style,
}: {
  userId?: string;
  isFriend?: boolean;
  overlay?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { currentUserId, friendIds, colors, defaultColor } = useFriendBadges();
  const { t } = useTranslation();
  if (
    !userId ||
    userId === currentUserId ||
    (!isFriend && !friendIds.has(userId))
  )
    return null;
  return (
    <View
      accessible
      accessibilityLabel={t("pages.friends.label")}
      pointerEvents="none"
      style={[styles.badge, overlay && styles.overlay, style]}
    >
      <IconSymbol
        name="people"
        size={13}
        color={resolveFriendBadgeColor(userId, colors, defaultColor)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    zIndex: 2,
    transform: [{ translateX: -9 }, { translateY: -9 }],
  },
});
