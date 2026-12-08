import DetailItemContainer from "@/components/features/DetailItemContainer";
import { TouchableEx } from "@/components/CustomElements";
import {
  historyDuration,
  useHistoryStatistics,
} from "@/hooks/useHistoryStatistics";
import { routeToWorld } from "@/lib/route";
import { useTheme } from "@react-navigation/native";
import { Text, View } from "react-native";

export default function HistoryRecord({
  userId,
  worldId,
}: {
  userId?: string;
  worldId?: string;
}) {
  const query = useHistoryStatistics();
  const theme = useTheme();
  const user = query.data?.users.find((record) => record.userId === userId);
  const world = query.data?.worlds.find((record) => record.worldId === worldId);
  return (
    <DetailItemContainer title="VRCP records">
      <View style={{ padding: 12, gap: 6 }}>
        {!query.data || query.isError ? (
          <Text style={{ color: theme.colors.text }}>
            {query.isFetching
              ? "Loading records…"
              : "Connect to VRCP Desktop to view records."}
          </Text>
        ) : userId ? (
          user ? (
            <>
              <Text style={{ color: theme.colors.text }}>
                Last together: {new Date(user.lastSeen).toLocaleString()}
              </Text>
              <Text style={{ color: theme.colors.text }}>
                Together: {historyDuration(user.durationMs)} · {user.visits}{" "}
                visits
              </Text>
              <Text style={{ color: theme.colors.text }}>Recent worlds</Text>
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
            <Text style={{ color: theme.colors.text }}>No records.</Text>
          )
        ) : world ? (
          <Text style={{ color: theme.colors.text }}>
            {world.visits} visits · {historyDuration(world.durationMs)}
          </Text>
        ) : (
          <Text style={{ color: theme.colors.text }}>No records.</Text>
        )}
      </View>
    </DetailItemContainer>
  );
}
