import DetailItemContainer from "@/components/features/DetailItemContainer";
import { TouchableEx } from "@/components/CustomElements";
import {
  historyDuration,
  useHistoryStatistics,
} from "@/hooks/useHistoryStatistics";
import { routeToWorld } from "@/lib/route";
import { useTheme } from "@react-navigation/native";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export default function HistoryRecord({
  userId,
  worldId,
}: {
  userId?: string;
  worldId?: string;
}) {
  const query = useHistoryStatistics();
  const theme = useTheme();
  const { t, i18n } = useTranslation();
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
                  date: new Date(user.lastSeen).toLocaleString(i18n.language),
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
              {user.worlds.map((item) => (
                <TouchableEx
                  key={item.worldId}
                  accessibilityRole="button"
                  style={{ minHeight: 44, justifyContent: "center" }}
                  onPress={() => routeToWorld(item.worldId)}
                >
                  <Text style={{ color: theme.colors.primary }}>
                    {item.name}
                  </Text>
                </TouchableEx>
              ))}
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
