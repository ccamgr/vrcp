import DetailItemContainer from "@/components/features/DetailItemContainer";
import { TouchableEx } from "@/components/CustomElements";
import CachedImage from "@/components/CachedImage";
import { fontSize, radius, spacing } from "@/configs/styles";
import { useWorld } from "@/hooks/vrc/useWorld";
import {
  historyDuration,
  useHistoryStatistics,
  type WorldRecord,
} from "@/hooks/useHistoryStatistics";
import { routeToWorld } from "@/lib/route";
import { useTheme } from "@react-navigation/native";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";

export default function HistoryRecord({
  userId,
  worldId,
}: {
  userId?: string;
  worldId?: string;
}) {
  const query = useHistoryStatistics();
  const theme = useTheme();
  const { t } = useTranslation();
  const user = query.data?.users.find((record) => record.userId === userId);
  const world = query.data?.worlds.find((record) => record.worldId === worldId);
  return (
    <DetailItemContainer title={t("historyRecords.title")}>
      <View style={{ padding: 12, gap: 6 }}>
        {!query.data || query.isError ? (
          <Text style={{ color: theme.colors.text }}>
            {query.isFetching
              ? t("historyRecords.loading")
              : t("historyRecords.connectDesktop")}
          </Text>
        ) : userId ? (
          user ? (
            <>
              <Text style={{ color: theme.colors.text }}>
                {t("historyRecords.lastTogether", {
                  date: format(new Date(user.lastSeen), t("common.dateFormats.dateTime")),
                })}
              </Text>
              <Text style={{ color: theme.colors.text }}>
                {t("historyRecords.together", {
                  duration: historyDuration(user.durationMs, t),
                  count: user.visits,
                })}
              </Text>
              <Text style={{ color: theme.colors.text }}>
                {t("historyRecords.recentWorlds")}
              </Text>
              <View style={styles.worlds}>
                {user.worlds.slice(0, 9).map((item) => (
                  <RecentWorld key={item.worldId} world={item} />
                ))}
              </View>
            </>
          ) : (
            <Text style={{ color: theme.colors.text }}>
              {t("historyRecords.empty")}
            </Text>
          )
        ) : world ? (
          <Text style={{ color: theme.colors.text }}>
            {t("historyRecords.worldVisits", {
              count: world.visits,
              duration: historyDuration(world.durationMs, t),
            })}
          </Text>
        ) : (
          <Text style={{ color: theme.colors.text }}>
            {t("historyRecords.empty")}
          </Text>
        )}
      </View>
    </DetailItemContainer>
  );
}

function RecentWorld({ world }: { world: WorldRecord }) {
  const theme = useTheme();
  const { data } = useWorld(world.worldId);
  const imageUrl = data?.thumbnailImageUrl || data?.imageUrl;

  return (
    <TouchableEx
      accessibilityRole="button"
      accessibilityLabel={world.name}
      onPress={() => routeToWorld(world.worldId)}
      style={styles.world}
    >
      {imageUrl ? (
        <CachedImage
          src={imageUrl}
          style={[styles.worldImage, { backgroundColor: theme.colors.border }]}
          accessible={false}
        />
      ) : (
        <View
          style={[styles.worldImage, { backgroundColor: theme.colors.border }]}
        />
      )}
      <Text
        numberOfLines={2}
        style={[styles.worldName, { color: theme.colors.text }]}
      >
        {world.name}
      </Text>
    </TouchableEx>
  );
}

const worldImageHeight = spacing.small * 2 + fontSize.medium * 3;
const styles = StyleSheet.create({
  worlds: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.small,
  },
  world: {
    width: (worldImageHeight * 16) / 9,
    maxWidth: "100%",
  },
  worldImage: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radius.mini,
  },
  worldName: {
    fontSize: fontSize.small,
    marginTop: spacing.mini,
  },
});
