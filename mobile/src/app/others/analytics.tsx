import { TouchableEx } from "@/components/CustomElements";
import GenericScreen from "@/components/layout/GenericScreen";
import { radius, spacing } from "@/configs/styles";
import { useLocalHistoryRanking } from "@/hooks/useLocalHistoryRanking";
import { useLogManager } from "@/hooks/useLogManager";
import { historyDuration } from "@/hooks/useHistoryStatistics";
import { routeToUser, routeToWorld } from "@/lib/route";
import type { HistoryAnalyticsPeriod } from "@/lib/funcs/historyAnalyticsRange";
import {
  useFocusEffect,
  useIsFocused,
  useTheme,
} from "@react-navigation/native";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";

const SYNC_INTERVAL = 5 * 60 * 1000;
const PERIODS: HistoryAnalyticsPeriod[] = ["week", "month", "year", "all"];

export default function Analytics() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const isFocused = useIsFocused();
  const { getLastSync, syncLogs } = useLogManager();
  const [revision, setRevision] = useState(0);
  const [period, setPeriod] = useState<HistoryAnalyticsPeriod>("month");
  const statistics = useLocalHistoryRanking(isFocused, revision, period);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const checkAndSync = async () => {
        try {
          const lastSync = await getLastSync();
          if (!lastSync || Date.now() - lastSync > SYNC_INTERVAL) {
            await syncLogs(false);
            if (active) setRevision((current) => current + 1);
          }
        } catch (error) {
          console.error("Automatic log sync failed:", error);
        }
      };
      void checkAndSync();
      const timer = setInterval(checkAndSync, SYNC_INTERVAL);
      return () => {
        active = false;
        clearInterval(timer);
      };
    }, [getLastSync, syncLogs]),
  );

  const data = statistics.data;
  return (
    <GenericScreen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          {t("pages.analytics.label")}
        </Text>
        <View style={styles.periods} accessibilityRole="radiogroup" accessibilityLabel={t("historyRecords.periodLabel")}>
          {PERIODS.map((option) => (
            <TouchableEx key={option} accessibilityRole="radio" accessibilityState={{ checked: period === option }}
              onPress={() => setPeriod(option)}
              style={[styles.periodButton, { backgroundColor: period === option ? theme.colors.primary : theme.colors.card, borderColor: theme.colors.border }]}>
              <Text style={{ color: period === option ? theme.colors.background : theme.colors.text }}>
                {t(`historyRecords.period_${option}`)}
              </Text>
            </TouchableEx>
          ))}
        </View>
        <Text style={[styles.note, { color: theme.colors.text }]}>
          {t("historyRecords.localRankingNotice")}
        </Text>
        {data?.lastSyncTime != null && (
          <Text style={[styles.note, { color: theme.colors.text }]}>
            {t("historyRecords.lastSynced", {
              date: new Date(data.lastSyncTime).toLocaleString(i18n.language),
            })}
          </Text>
        )}
        {!data || statistics.isError ? (
          <Text style={{ color: theme.colors.text }}>
            {statistics.isFetching
              ? t("historyRecords.loading")
              : t("common.message.failed_to_fetch", {
                  item: t("pages.analytics.label"),
                })}
          </Text>
        ) : (
          <>
            <View
              style={[
                styles.summary,
                {
                  backgroundColor: theme.colors.card,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={styles.metric}>
                <Text
                  style={[styles.metricValue, { color: theme.colors.text }]}
                >
                  {historyDuration(data.worlds.durationMs, t)}
                </Text>
                <Text
                  style={[styles.metricLabel, { color: theme.colors.text }]}
                >
                  {t("historyRecords.totalTime")}
                </Text>
              </View>
              <View style={styles.metric}>
                <Text
                  style={[styles.metricValue, { color: theme.colors.text }]}
                >
                  {data.worlds.visits}
                </Text>
                <Text
                  style={[styles.metricLabel, { color: theme.colors.text }]}
                >
                  {t("historyRecords.visitCount")}
                </Text>
              </View>
              <View style={styles.metric}>
                <Text
                  style={[styles.metricValue, { color: theme.colors.text }]}
                >
                  {data.worlds.worldCount}
                </Text>
                <Text
                  style={[styles.metricLabel, { color: theme.colors.text }]}
                >
                  {t("historyRecords.worldCount")}
                </Text>
              </View>
            </View>
            <Text style={[styles.heading, { color: theme.colors.text }]}>
              {t("historyRecords.peopleRanking")}
            </Text>
            {data.ranking.length === 0 ? (
              <Text style={[styles.note, { color: theme.colors.text }]}>
                {t("historyRecords.empty")}
              </Text>
            ) : (
              data.ranking.map((person, index) => (
                <TouchableEx
                  key={person.userId}
                  accessibilityRole="button"
                  onPress={() => routeToUser(person.userId)}
                  style={[
                    styles.row,
                    {
                      backgroundColor: theme.colors.card,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.rank, { color: theme.colors.primary }]}>
                    {index + 1}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.name, { color: theme.colors.text }]}
                  >
                    {person.name}
                  </Text>
                  <Text style={[styles.duration, { color: theme.colors.text }]}>
                    {historyDuration(person.durationMs, t)}
                  </Text>
                </TouchableEx>
              ))
            )}
            <Text style={[styles.heading, { color: theme.colors.text }]}>
              {t("historyRecords.worldRanking")}
            </Text>
            {data.worlds.ranking.length === 0 ? (
              <Text style={[styles.note, { color: theme.colors.text }]}>
                {t("historyRecords.empty")}
              </Text>
            ) : (
              data.worlds.ranking.map((world, index) => (
                <TouchableEx
                  key={world.worldId}
                  accessibilityRole="button"
                  onPress={() => routeToWorld(world.worldId)}
                  style={[
                    styles.row,
                    {
                      backgroundColor: theme.colors.card,
                      borderColor: theme.colors.border,
                    },
                  ]}
                >
                  <Text style={[styles.rank, { color: theme.colors.primary }]}>
                    {index + 1}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.name, { color: theme.colors.text }]}
                  >
                    {world.name}
                  </Text>
                  <Text style={[styles.duration, { color: theme.colors.text }]}>
                    {historyDuration(world.durationMs, t)}
                  </Text>
                </TouchableEx>
              ))
            )}
          </>
        )}
      </ScrollView>
    </GenericScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.medium,
    paddingBottom: spacing.large * 2,
    gap: spacing.small,
  },
  title: { fontSize: 22, fontWeight: "bold" },
  periods: { flexDirection: "row", flexWrap: "wrap", gap: spacing.small },
  periodButton: { minHeight: 44, minWidth: 64, paddingHorizontal: spacing.medium, justifyContent: "center", alignItems: "center", borderRadius: radius.small, borderWidth: StyleSheet.hairlineWidth },
  note: { fontSize: 12, opacity: 0.7 },
  summary: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.small,
    padding: spacing.medium,
    gap: spacing.medium,
    marginTop: spacing.small,
  },
  metric: { flexGrow: 1, minWidth: 80 },
  metricValue: { fontSize: 17, fontWeight: "bold" },
  metricLabel: { fontSize: 12, opacity: 0.7 },
  heading: { fontSize: 16, fontWeight: "bold", marginTop: spacing.large },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.medium,
    minHeight: 48,
    paddingHorizontal: spacing.medium,
    paddingVertical: spacing.small,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.small,
  },
  rank: { width: 24, textAlign: "center", fontWeight: "bold" },
  name: { flex: 1, flexShrink: 1 },
  duration: { fontSize: 12, fontWeight: "600" },
});
