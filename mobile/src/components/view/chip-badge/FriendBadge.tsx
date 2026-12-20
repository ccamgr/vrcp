import { useFriendBadges } from "@/contexts/FriendBadgeContext";
import { useTranslation } from "react-i18next";
import { resolveFriendBadgeColor } from "@/lib/funcs/friendBadge";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import IconSymbol from "../icon-components/IconView";

export default function FriendBadge({
  userId,
  isFriend,
  overlay = false,
  size = 13,
  style,
}: {
  userId?: string;
  isFriend?: boolean;
  overlay?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { currentUserId, friendIds, colors, defaultColor } = useFriendBadges();
  const { t } = useTranslation();
  const badgeSize = size + 5;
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
      style={[
        styles.badge,
        { width: badgeSize, height: badgeSize },
        overlay && [
          styles.overlay,
          {
            transform: [
              { translateX: -badgeSize / 2 },
              { translateY: badgeSize / 2 },
            ],
          },
        ],
        style,
      ]}
    >
      <IconSymbol
        name="people"
        size={size}
        color={resolveFriendBadgeColor(userId, colors, defaultColor)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    zIndex: 2,
  },
});
