import { spacing } from "@/configs/styles";
import { PlayerInterval, WorldSession } from "@/lib/funcs/analizeSessions";
import { useTheme } from "@react-navigation/native";
import { StyleSheet, Text, View, Modal, ActivityIndicator } from "react-native";
import { ScrollView } from "react-native-gesture-handler";
import { useState } from "react";
import { TouchableEx, ButtonEx } from "@/components/CustomElements";
import { useSelfInvite } from "@/hooks/useSelfInvite";
import IconSymbol from "@/components/view/icon-components/IconView";
import { useAuth } from "@/contexts/AuthContext";
import { sessionParticipants } from "@/lib/funcs/sessionParticipants";
import { useTranslation } from "react-i18next";
import FriendBadge from "@/components/view/chip-badge/FriendBadge";

export default function HistoryListView({
  sessions,
  targetDate,
  inlineDetails = false,
}: {
  sessions: WorldSession[];
  targetDate: string;
  inlineDetails?: boolean;
}) {
  const theme = useTheme();

  // モーダル用のステート
  const [selectedSession, setSelectedSession] = useState<WorldSession | null>(
    null,
  );

  return (
    <View style={styles.listViewContainer}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {sessions.map((session, idx) => (
          <SessionCard
            key={session.sourceId ?? `${session.location}-${session.startTime}-${idx}`}
            session={session}
            theme={theme}
            onLongPressWorld={() => setSelectedSession(session)}
          />
        ))}
      </ScrollView>

      {/* インスタンス詳細・招待モーダル */}
      <SessionDetailModal
        session={selectedSession}
        visible={!!selectedSession}
        onClose={() => setSelectedSession(null)}
        theme={theme}
        inline={inlineDetails}
      />
    </View>
  );
}

function SessionCard({
  session,
  theme,
  onLongPressWorld,
}: {
  session: WorldSession;
  theme: any;
  onLongPressWorld: () => void;
}) {
  const { user } = useAuth();
  const { t } = useTranslation();
  const [collapsed, setCollapsed] = useState(false);
  const { self, others } = sessionParticipants(session.players, user?.id);
  const formatTime = (ts: number) =>
    new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const durationMin = Math.floor(session.durationMs / 1000 / 60);

  // locationからインスタンスIDの数字・識別子部分を抽出 (例: "wrld_xxxx:12345~hidden..." -> "12345")
  const instanceIdPart =
    session.location && session.location.includes(":")
      ? session.location.split(":")[1].split("~")[0]
      : null;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.card,
          borderColor: theme.colors.border,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <TouchableEx
            onLongPress={onLongPressWorld}
            delayLongPress={300} // 少し早めに長押し判定
            style={styles.worldNameContainer}
          >
            <Text
              style={[styles.cardWorldName, { color: theme.colors.primary }]}
              numberOfLines={2}
            >
              {session.worldName}
            </Text>
            <IconSymbol
              name="information-outline"
              size={14}
              color={theme.colors.primary}
              style={styles.infoIcon}
            />
          </TouchableEx>
          <View style={styles.cardMetaRow}>
            <Text style={styles.cardMetaText}>
              {formatTime(session.startTime)} - {formatTime(session.endTime)}
            </Text>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{durationMin} min</Text>
            </View>
            {/* インスタンスIDのバッジを追加 */}
            {instanceIdPart && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>#{instanceIdPart}</Text>
              </View>
            )}
          </View>
        </View>
        <View style={styles.cardActions}>
          <Text style={styles.cardMetaText}>{others.length} met</Text>
          <TouchableEx
            accessibilityRole="button"
            accessibilityLabel={t(collapsed ? "historyRecords.expandSession" : "historyRecords.collapseSession", { world: session.worldName })}
            accessibilityState={{ expanded: !collapsed }}
            onPress={() => setCollapsed((current) => !current)}
            style={styles.collapseButton}
          >
            <IconSymbol name={collapsed ? "chevron-down" : "chevron-up"} size={22} color={theme.colors.text} />
          </TouchableEx>
        </View>
      </View>

      {/* Timeline Area */}
      {!collapsed && <View style={styles.cardBody}>
        {self && (
          <PlayerTimelineRow
            player={self}
            sessionStart={session.startTime}
            sessionDuration={session.durationMs}
            theme={theme}
            isSelf
          />
        )}

        {/* Other Players */}
        {others.length > 0 ? (
          <View style={self ? styles.othersContainer : undefined}>
            <Text style={styles.othersLabel}>Met Players</Text>
            {others.map((player, index) => (
              <PlayerTimelineRow
                key={player.userId || `${player.name}-${index}`}
                player={player}
                sessionStart={session.startTime}
                sessionDuration={session.durationMs}
                theme={theme}
              />
            ))}
          </View>
        ) : (
          <Text style={styles.emptyText}>No other players detected.</Text>
        )}
      </View>}
    </View>
  );
}

function PlayerTimelineRow({
  player,
  sessionStart,
  sessionDuration,
  theme,
  isSelf = false,
}: {
  player: PlayerInterval;
  sessionStart: number;
  sessionDuration: number;
  theme: any;
  isSelf?: boolean;
}) {
  const pDurationMin = Math.floor(player.totalDurationMs / 1000 / 60);

  return (
    <View style={styles.playerRow}>
      <View style={styles.playerInfoRow}>
        {!isSelf && <FriendBadge userId={player.userId} />}
        <Text
          style={[styles.playerName, { color: isSelf ? theme.colors.primary : theme.colors.text }]}
          numberOfLines={1}
        >
          {player.name}
        </Text>
        <Text style={styles.playerDuration}>
          {pDurationMin > 0 ? `${pDurationMin}m` : "<1m"}
        </Text>
      </View>

      <View style={styles.timelineTrack}>
        {player.intervals.map((interval: any, i: number) => {
          const startPercent = Math.min(
            100,
            Math.max(0, ((interval.start - sessionStart) / Math.max(1, sessionDuration)) * 100),
          );
          const endPercent = Math.max(
            0,
            Math.min(100, ((interval.end - sessionStart) / Math.max(1, sessionDuration)) * 100),
          );
          const widthPercent = Math.max(0, endPercent - startPercent);

          return (
            <View
              key={i}
              style={[
                styles.timelineFill,
                {
                  left: `${startPercent}%`,
                  width: `${widthPercent}%`,
                  backgroundColor: isSelf ? theme.colors.primary : "#22c55e",
                  opacity: 0.7,
                  position: "absolute",
                },
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

// ----------------------------------------------------------------------
// インスタンス詳細 ＆ 自分を招待用モーダルコンポーネント
// ----------------------------------------------------------------------
function SessionDetailModal({
  session,
  visible,
  onClose,
  theme,
  inline = false,
}: {
  session: WorldSession | null;
  visible: boolean;
  onClose: () => void;
  theme: any;
  inline?: boolean;
}) {
  const { inviteMyself, isInviting } = useSelfInvite();

  if (!session) return null;

  // location から worldId と instanceId を分離 (例: wrld_xxxx:12345~hidden...)
  const locationParts = session.location.split(":");
  const worldId = locationParts[0];
  const instanceId = locationParts.slice(1).join(":"); // 残りの部分を再結合
  const isValidLocation = worldId.startsWith("wrld_") && instanceId;

  const handleInvite = async () => {
    if (isValidLocation) {
      await inviteMyself(worldId, instanceId);
      // 招待完了後、自動で閉じるかはお好みで（今回は開いたままにして結果をToastで確認させる）
    }
  };

  const content = (
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContent,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
            Instance Details
          </Text>

          <View style={styles.modalInfoBox}>
            <Text
              style={[
                styles.modalLabel,
                { color: theme.colors.text, opacity: 0.7 },
              ]}
            >
              World Name
            </Text>
            <Text
              style={[styles.modalValue, { color: theme.colors.text }]}
              selectable
            >
              {session.worldName}
            </Text>

            <Text
              style={[
                styles.modalLabel,
                { color: theme.colors.text, opacity: 0.7, marginTop: 12 },
              ]}
            >
              Location ID
            </Text>
            <Text
              style={[
                styles.modalValue,
                { color: theme.colors.text, fontSize: 11 },
              ]}
              selectable
            >
              {session.location || "Private / Offline"}
            </Text>
          </View>

          <View style={styles.modalActions}>
            <ButtonEx
              onPress={onClose}
              style={[
                styles.modalButton,
                { backgroundColor: theme.colors.border },
              ]}
            >
              {" "}
              Close{" "}
            </ButtonEx>
            {isValidLocation ? (
              <TouchableEx
                style={[styles.modalButton, styles.inviteButton]}
                onPress={handleInvite}
                disabled={isInviting}
              >
                {isInviting ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <IconSymbol name="email-fast" size={18} color="#fff" />
                    <Text style={styles.inviteButtonText}>Invite Myself</Text>
                  </>
                )}
              </TouchableEx>
            ) : (
              <View style={[styles.modalButton, styles.disabledButton]}>
                <Text style={styles.disabledButtonText}>Cannot Invite</Text>
              </View>
            )}
          </View>
        </View>
      </View>
  );

  if (inline) {
    return visible ? <View style={StyleSheet.absoluteFill}>{content}</View> : null;
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      {content}
    </Modal>
  );
}

const styles = StyleSheet.create({
  listViewContainer: {
    flex: 1,
    padding: spacing.medium,
    gap: spacing.medium,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: spacing.medium,
    overflow: "hidden",
  },
  cardHeader: {
    padding: spacing.medium,
    backgroundColor: "rgba(128,128,128,0.1)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(128,128,128,0.1)",
  },
  worldNameContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoIcon: {
    opacity: 0.6,
  },
  cardWorldName: {
    fontSize: 16,
    fontWeight: "bold",
    flexShrink: 1, // アイコンと並べた時にテキストがはみ出さないように
  },
  cardMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    gap: 8,
  },
  cardMetaText: {
    fontSize: 12,
    color: "#94a3b8",
  },
  cardActions: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: spacing.small,
  },
  collapseButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  badge: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 10,
    color: "#cbd5e1",
  },
  cardBody: {
    padding: spacing.medium,
  },
  playerRow: {
    marginBottom: 8,
  },
  playerInfoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  playerName: {
    fontSize: 12,
    flex: 1,
  },
  playerDuration: {
    fontSize: 10,
    color: "#64748b",
  },
  timelineTrack: {
    height: 6,
    backgroundColor: "rgba(128,128,128,0.2)",
    borderRadius: 3,
    position: "relative",
    overflow: "hidden",
  },
  timelineFill: {
    height: "100%",
    borderRadius: 3,
  },
  othersContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(128,128,128,0.1)",
  },
  othersLabel: {
    fontSize: 10,
    color: "#64748b",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 12,
    color: "#64748b",
    fontStyle: "italic",
  },

  // --- Modal Styles ---
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalContent: {
    width: "100%",
    maxWidth: 400,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 16,
    textAlign: "center",
  },
  modalInfoBox: {
    backgroundColor: "rgba(128,128,128,0.1)",
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 4,
  },
  modalValue: {
    fontSize: 14,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    minWidth: 80,
    alignItems: "center",
    justifyContent: "center",
  },
  inviteButton: {
    backgroundColor: "#007AFF", // 青系のアクセントカラー
    flexDirection: "row",
    gap: 6,
  },
  inviteButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
  disabledButton: {
    backgroundColor: "rgba(128,128,128,0.3)",
  },
  disabledButtonText: {
    color: "rgba(255,255,255,0.5)",
    fontWeight: "bold",
    fontSize: 14,
  },
});
