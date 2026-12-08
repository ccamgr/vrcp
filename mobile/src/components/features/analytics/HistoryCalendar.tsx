import { TouchableEx } from "@/components/CustomElements";
import { WorldSession } from "@/lib/funcs/analizeSessions";
import { useTheme } from "@react-navigation/native";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Modal, ScrollView, StyleSheet, Text, View } from "react-native";
import HistoryListView from "./HistoryListView";
import { useAuth } from "@/contexts/AuthContext";
import { sessionParticipants } from "@/lib/funcs/sessionParticipants";

type Props = {
  targetDate: string;
  getLocalSessions: (start: number, end: number) => Promise<WorldSession[]>;
  syncRevision: number;
};

export default function HistoryCalendar({ targetDate, getLocalSessions, syncRevision }: Props) {
  const theme = useTheme();
  const { user } = useAuth();
  const [initialYear, initialMonth] = targetDate.split("-").map(Number);
  const [month, setMonth] = useState(() => new Date(initialYear, initialMonth - 1, 1));
  const [sessions, setSessions] = useState<WorldSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const start = new Date(month.getFullYear(), month.getMonth(), 1).getTime();
    const end = new Date(month.getFullYear(), month.getMonth() + 1, 1).getTime();
    setLoading(true);
    getLocalSessions(start, end - 1).then((items) => {
      if (!cancelled) setSessions(items);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [month, getLocalSessions, syncRevision]);

  const days = useMemo(() => {
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    const count = new Date(year, monthIndex + 1, 0).getDate();
    const cells: ({ day: number; sessions: WorldSession[] } | null)[] = Array(firstWeekday).fill(null);
    for (let day = 1; day <= count; day++) {
      const start = new Date(year, monthIndex, day).getTime();
      const end = new Date(year, monthIndex, day + 1).getTime();
      const duration = (session: WorldSession) => Math.max(0, Math.min(end, session.endTime) - Math.max(start, session.startTime));
      const items = sessions.filter((session) => session.startTime < end && (session.endTime > start || (session.startTime === session.endTime && session.startTime >= start)))
        .sort((a, b) => duration(b) - duration(a) || a.startTime - b.startTime);
      cells.push({ day, sessions: items });
    }
    while (cells.length % 7) cells.push(null);
    return cells;
  }, [month, sessions]);

  const selected = days.find((cell) => cell?.day === selectedDay);
  const selectedDate = selectedDay === null ? "" : `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;

  return (
    <View style={styles.container}>
      <View style={styles.navigation}>
        <TouchableEx accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={styles.navButton}><Text style={{ color: theme.colors.text }}>‹</Text></TouchableEx>
        <Text style={[styles.month, { color: theme.colors.text }]}>{month.getFullYear()} / {String(month.getMonth() + 1).padStart(2, "0")}</Text>
        <TouchableEx accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={styles.navButton}><Text style={{ color: theme.colors.text }}>›</Text></TouchableEx>
      </View>
      {loading ? <ActivityIndicator style={styles.loading} color={theme.colors.primary} /> : (
        <ScrollView>
          <View style={styles.grid}>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <Text key={day} style={[styles.weekday, { color: theme.colors.text }]}>{day}</Text>)}
            {days.map((cell, index) => cell ? (
              <TouchableEx key={cell.day} accessibilityRole="button" accessibilityLabel={`${month.getFullYear()}-${month.getMonth() + 1}-${cell.day}, ${cell.sessions.length} sessions`} onPress={() => setSelectedDay(cell.day)} style={[styles.cell, { borderColor: theme.colors.border, backgroundColor: theme.colors.card }]}>
                <Text style={[styles.day, { color: theme.colors.text }]}>{cell.day}</Text>
                {cell.sessions.slice(0, 4).map((session, i) => <Text key={`${session.location}-${session.startTime}-${i}`} numberOfLines={1} style={[styles.event, { color: theme.colors.primary }]}>{session.worldName}</Text>)}
                {cell.sessions.length > 4 && <Text style={[styles.more, { color: theme.colors.text }]}>+{cell.sessions.length - 4}</Text>}
              </TouchableEx>
            ) : <View key={`empty-${index}`} style={styles.cellEmpty} />)}
          </View>
          <Text style={[styles.listHeading, { color: theme.colors.text }]}>This month</Text>
          {days.filter((cell) => cell && cell.sessions.length > 0).map((cell) => cell && (
            <View key={`list-${cell.day}`} style={styles.daySection}>
              <Text style={[styles.sectionDate, { color: theme.colors.text }]}>{month.getMonth() + 1} / {cell.day}</Text>
              {cell.sessions.map((session, index) => (
                <TouchableEx key={`${session.location}-${session.startTime}-${index}`} accessibilityRole="button" onPress={() => setSelectedDay(cell.day)} style={[styles.listItem, { backgroundColor: theme.colors.card, borderColor: theme.colors.border }]}>
                  <Text numberOfLines={1} style={[styles.listTitle, { color: theme.colors.text }]}>{session.worldName}</Text>
                  <Text style={[styles.listMeta, { color: theme.colors.text }]}>{new Date(session.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} – {new Date(session.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · {sessionParticipants(session.players, user?.id).others.length} met</Text>
                </TouchableEx>
              ))}
            </View>
          ))}
          {!days.some((cell) => cell && cell.sessions.length > 0) && <Text style={[styles.empty, { color: theme.colors.text }]}>No activity recorded this month.</Text>}
        </ScrollView>
      )}
      <Modal visible={selectedDay !== null} transparent animationType="slide" onRequestClose={() => setSelectedDay(null)}>
        <View style={styles.overlay}>
          <TouchableEx accessibilityRole="button" accessibilityLabel="Close history" onPress={() => setSelectedDay(null)} style={styles.backdrop} />
          <View style={[styles.sheet, { backgroundColor: theme.colors.background }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: theme.colors.text }]}>{selectedDate}</Text>
              <TouchableEx accessibilityRole="button" onPress={() => setSelectedDay(null)}><Text style={{ color: theme.colors.primary }}>Close</Text></TouchableEx>
            </View>
            {selected?.sessions.length ? <HistoryListView sessions={[...selected.sessions].sort((a, b) => b.startTime - a.startTime)} targetDate={selectedDate} inlineDetails /> : <Text style={[styles.empty, { color: theme.colors.text }]}>No activity recorded on this day.</Text>}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navigation: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24, padding: 12 },
  navButton: { padding: 10 },
  month: { fontSize: 17, fontWeight: "bold" },
  loading: { marginTop: 30 },
  grid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 4, paddingBottom: 16 },
  weekday: { width: "14.2857%", textAlign: "center", fontSize: 11, paddingVertical: 6, opacity: 0.7 },
  cell: { width: "14.2857%", minHeight: 105, borderWidth: StyleSheet.hairlineWidth, padding: 3 },
  cellEmpty: { width: "14.2857%", minHeight: 105 },
  day: { fontSize: 12, fontWeight: "bold", marginBottom: 3 },
  event: { fontSize: 9, marginBottom: 2 },
  more: { fontSize: 9, opacity: 0.7 },
  listHeading: { fontSize: 17, fontWeight: "bold", marginHorizontal: 16, marginTop: 4, marginBottom: 8 },
  daySection: { paddingHorizontal: 16, marginBottom: 14 },
  sectionDate: { fontSize: 14, fontWeight: "bold", marginBottom: 6 },
  listItem: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 8, padding: 10, marginBottom: 6 },
  listTitle: { fontSize: 14, fontWeight: "600" },
  listMeta: { fontSize: 11, opacity: 0.7, marginTop: 3 },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  backdrop: { flex: 1 },
  sheet: { height: "80%", borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: "hidden" },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 16 },
  sheetTitle: { fontSize: 18, fontWeight: "bold" },
  empty: { textAlign: "center", marginTop: 40, opacity: 0.7 },
});
