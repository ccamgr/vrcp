import { TouchableEx } from "@/components/CustomElements";
import HistoryListView from "@/components/features/analytics/HistoryListView";
import HistoryTimeline from "@/components/features/analytics/HistoryTimeline";
import HistoryCalendar from "@/components/features/analytics/HistoryCalendar";
import GenericScreen from "@/components/layout/GenericScreen";
import { spacing } from "@/configs/styles";
import { useSetting } from "@/contexts/SettingContext";
import { useLogManager } from "@/hooks/useLogManager";
import { formatDate } from "@/lib/date";
import { WorldSession } from "@/lib/funcs/analizeSessions";
import { useFocusEffect, useTheme } from "@react-navigation/native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { historyDuration } from "@/hooks/useHistoryStatistics";
import { useLocalHistoryRanking } from "@/hooks/useLocalHistoryRanking";
import { routeToUser } from "@/lib/route";

const SYNC_INTERVAL = 5 * 60 * 1000;

export default function Analytics() {
  const theme = useTheme();
  const { t, i18n } = useTranslation();
  const { settings } = useSetting();

  const [targetDate, setTargetDate] = useState<string>(
    formatDate(new Date().getTime()),
  );
  const [sessions, setSessions] = useState<WorldSession[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"list" | "timeline" | "calendar" | "ranking">("list");
  const [listOrder, setListOrder] = useState<"asc" | "desc">("desc");
  const [syncRevision, setSyncRevision] = useState(0);
  const statistics = useLocalHistoryRanking(viewMode === "ranking", syncRevision);

  const listSessions = useMemo(
    () =>
      [...sessions].sort((left, right) =>
        listOrder === "desc"
          ? right.startTime - left.startTime
          : left.startTime - right.startTime,
      ),
    [listOrder, sessions],
  );

  const { getLocalSessions, getLastSync, syncLogs, isSyncing } = useLogManager();

  const fetchLogs = useCallback(
    async (silent: boolean = false) => {
      if (!silent) setLoading(true);
      try {
        const [year, month, day] = targetDate.split("-").map(Number);
        const startOfDay = new Date(year, month - 1, day, 0, 0, 0).getTime();
        const endOfDay = new Date(
          year,
          month - 1,
          day,
          23,
          59,
          59,
          999,
        ).getTime();

        const localSessions = await getLocalSessions(startOfDay, endOfDay);
        setSessions(localSessions);
      } catch (error) {
        console.error("Failed to load local sessions:", error);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [targetDate, getLocalSessions],
  );

  useEffect(() => {
    fetchLogs(false);
  }, [fetchLogs]);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      let intervalId: number;

      const checkAndSync = async () => {
        const todayStr = formatDate(new Date().getTime());
        if (targetDate === todayStr) {
          const lastSyncTime = await getLastSync();
          const now = Date.now();
          if (!lastSyncTime || now - lastSyncTime > SYNC_INTERVAL) {
            try {
              await syncLogs(false);
              if (isMounted) {
                await fetchLogs(true);
                setSyncRevision((revision) => revision + 1);
              }
            } catch (error) {
              console.error("Automatic log sync failed:", error);
            }
          }
        }
      };

      checkAndSync();

      intervalId = setInterval(() => {
        checkAndSync();
      }, SYNC_INTERVAL);

      return () => {
        isMounted = false;
        clearInterval(intervalId);
      };
    }, [targetDate, fetchLogs, getLastSync, syncLogs]),
  );

  const handleDateChange = (offset: number) => {
    const [year, month, day] = targetDate.split("-").map(Number);
    const d = new Date(year, month - 1, day);
    d.setDate(d.getDate() + offset);
    setTargetDate(formatDate(d.getTime()));
  };

  return (
    <GenericScreen>
      <View
        style={[styles.container, { backgroundColor: theme.colors.background }]}
      >
        {/* --- Header Control --- */}
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
              History
            </Text>
            {viewMode === "list" && (
              <TouchableEx
                style={styles.orderButton}
                onPress={() =>
                  setListOrder((current) =>
                    current === "desc" ? "asc" : "desc",
                  )
                }
              >
                <Text style={styles.orderButtonText}>
                  {listOrder === "desc" ? "↓ Newest" : "↑ Oldest"}
                </Text>
              </TouchableEx>
            )}
          </View>

          <View style={styles.controlsRow}>
            {/* Mode Switcher */}
            <View style={styles.modeSwitch}>
              <TouchableEx
                style={[
                  styles.modeBtn,
                  viewMode === "list" && styles.modeBtnActive,
                ]}
                onPress={() => setViewMode("list")}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    viewMode === "list" && styles.modeBtnTextActive,
                  ]}
                >
                  List
                </Text>
              </TouchableEx>
              <TouchableEx
                style={[
                  styles.modeBtn,
                  viewMode === "timeline" && styles.modeBtnActive,
                ]}
                onPress={() => setViewMode("timeline")}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    viewMode === "timeline" && styles.modeBtnTextActive,
                  ]}
                >
                  Timeline
                </Text>
              </TouchableEx>
              <TouchableEx
                style={[styles.modeBtn, viewMode === "calendar" && styles.modeBtnActive]}
                onPress={() => setViewMode("calendar")}
              >
                <Text style={[styles.modeBtnText, viewMode === "calendar" && styles.modeBtnTextActive]}>Calendar</Text>
              </TouchableEx>
              <TouchableEx style={[styles.modeBtn, viewMode === "ranking" && styles.modeBtnActive]} onPress={() => setViewMode("ranking")}>
                <Text style={[styles.modeBtnText, viewMode === "ranking" && styles.modeBtnTextActive]}>{t("historyRecords.ranking")}</Text>
              </TouchableEx>
            </View>

          </View>

          {viewMode !== "calendar" && viewMode !== "ranking" && <View style={styles.dateRow}>
            {/* Date Controls */}
            <View style={styles.dateControl}>
              <TouchableEx
                onPress={() => handleDateChange(-1)}
                style={styles.dateBtn}
              >
                <Text style={styles.dateBtnText}>{"<"}</Text>
              </TouchableEx>
              <Text style={[styles.dateText, { color: theme.colors.text }]}>
                {targetDate}
              </Text>
              <TouchableEx
                onPress={() => handleDateChange(1)}
                style={styles.dateBtn}
              >
                <Text style={styles.dateBtnText}>{">"}</Text>
              </TouchableEx>
            </View>
          </View>}
        </View>

        {/* --- Main Content --- */}
        <View style={styles.contentArea}>
          {viewMode === "ranking" ? (
            <ScrollView contentContainerStyle={{ padding: spacing.medium, gap: 12 }}>
              <Text style={{ color: theme.colors.text, fontWeight: "bold" }}>{t("historyRecords.rankingTitle")}</Text>
              <Text style={{ color: theme.colors.text, opacity: 0.7 }}>{t("historyRecords.localRankingNotice")}</Text>
              {statistics.data?.lastSyncTime && <Text style={{ color: theme.colors.text, opacity: 0.7 }}>{t("historyRecords.lastSynced", { date: new Date(statistics.data.lastSyncTime).toLocaleString(i18n.language) })}</Text>}
              {!statistics.data || statistics.isError ? <Text style={{ color: theme.colors.text }}>{statistics.isFetching ? t("historyRecords.loading") : t("common.message.failed_to_fetch", { item: t("historyRecords.ranking") })}</Text>
                : statistics.data.ranking.length === 0 ? <Text style={{ color: theme.colors.text }}>{t("historyRecords.empty")}</Text>
                : statistics.data.ranking.slice(0, 10).map((person, index) => <TouchableEx key={person.userId} accessibilityRole="button" style={{ minHeight: 44, justifyContent: "center" }} onPress={() => routeToUser(person.userId)}><Text style={{ color: theme.colors.text }}>{index + 1}. {person.name} · {historyDuration(person.durationMs, t)}</Text></TouchableEx>)}
            </ScrollView>
          ) : viewMode === "calendar" ? (
            <HistoryCalendar targetDate={targetDate} getLocalSessions={getLocalSessions} syncRevision={syncRevision} />
          ) : loading ? (
            <View style={styles.centerContainer}>
              <Text style={{ color: theme.colors.text }}>Loading logs...</Text>
            </View>
          ) : sessions.length === 0 ? (
            <View style={styles.centerContainer}>
              <Text style={[styles.noDataText, { color: theme.colors.text }]}>
                No activity recorded on this day.
              </Text>
            </View>
          ) : viewMode === "list" ? (
            <HistoryListView
              sessions={listSessions}
              targetDate={targetDate}
            />
          ) : viewMode === "timeline" ? (
            // タイムラインモード
            <HistoryTimeline sessions={sessions} targetDate={targetDate} />
          ) : null}
        </View>
      </View>
    </GenericScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: spacing.medium,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(128,128,128,0.2)",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.small,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
  },
  orderButton: {
    marginLeft: "auto",
    borderRadius: 6,
    backgroundColor: "rgba(0,0,0,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  orderButtonText: {
    color: "#cbd5e1",
    fontSize: 12,
    fontWeight: "600",
  },
  controlsRow: {
    flexDirection: "row",
  },
  modeSwitch: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 8,
    padding: 2,
  },
  modeBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  modeBtnActive: {
    backgroundColor: "#3b82f6", // blue-500
  },
  modeBtnText: {
    fontSize: 12,
    color: "#94a3b8",
  },
  modeBtnTextActive: {
    color: "white",
    fontWeight: "bold",
  },
  dateControl: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
    borderRadius: 8,
    padding: 2,
  },
  dateRow: {
    alignItems: "flex-end",
    marginTop: spacing.small,
  },
  dateBtn: {
    padding: 6,
  },
  dateBtnText: {
    color: "#cbd5e1",
    fontSize: 16,
    fontWeight: "bold",
  },
  dateText: {
    paddingHorizontal: 8,
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
  contentArea: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  noDataText: {
    fontSize: 16,
    opacity: 0.7,
  },
});
