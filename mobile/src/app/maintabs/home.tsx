import GenericScreen from "@/components/layout/GenericScreen";
import CardViewInstance from "@/components/view/item-CardView/CardViewInstance";
import UserOrGroupChip from "@/components/view/chip-badge/UserOrGroupChip";
import { TouchableEx } from "@/components/CustomElements";
import ListViewPipelineMessage from "@/components/view/item-ListView/ListViewPipelineMessage";
import LoadingIndicator from "@/components/view/LoadingIndicator";
import { spacing } from "@/configs/styles";
import { useVRChat } from "@/contexts/VRChatContext";
import SeeMoreContainer from "@/components/features/home/SeeMoreContainer";
import { calcFriendsLocations } from "@/lib/funcs/calcFriendLocations";
import {
  routeToCalendar,
  routeToEvent,
  routeToFeeds,
  routeToFriendLocations,
  routeToInstance,
  routeToUser,
  routeToWorld,
} from "@/lib/route";
import { getCurrentUserLocation, InstanceLike } from "@/lib/vrchat";
import { PipelineMessage } from "@/generated/vrcpipline/type";
import { useLocale, useTheme } from "@react-navigation/native";
import { memo, useCallback, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Setting, useSetting } from "@/contexts/SettingContext";
import {
  CalendarEvent,
  LimitedUserFriend,
} from "@/generated/vrcapi";
import { useToast } from "@/contexts/ToastContext";
import { extractErrMsg } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import ListViewEvent from "@/components/view/item-ListView/ListViewEvent";
import ReleaseNote from "@/components/features/home/ReleaseNote";
import { useTranslation } from "react-i18next";
import { isSameDay } from "date-fns";
import { usePipeline } from "@/contexts/PipelineContext";
import { useCurrentUser } from "@/hooks/vrc/useCurrentUser";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { useFavorites } from "@/hooks/vrc/useFavorites";
import { useFriends } from "@/hooks/vrc/useFriends";
import { filterFriendLocations } from "@/lib/funcs/filterFriendLocations";

export default function Home() {
  const theme = useTheme();
  const { settings } = useSetting();
  const {
    uiOptions_homeTabTopVariant: homeTabTopVariant,
    uiOptions_homeTabBottomVariant: homeTabBottomVariant,
    uiOptions_homeTabSeparatePos: homeTabSeparatePos,
  } = settings;

  if (homeTabSeparatePos <= 0 || homeTabSeparatePos >= 100) {
    const singleVariant =
      homeTabSeparatePos >= 100 ? homeTabTopVariant : homeTabBottomVariant;
    return (
      <GenericScreen>
        {singleVariant === "feeds" ? (
          <FeedArea />
        ) : singleVariant === "friend-locations" ? (
          <FriendLocationArea />
        ) : singleVariant === "events" ? (
          <EventsArea />
        ) : null}

        <ReleaseNote />
      </GenericScreen>
    );
  }

  return (
    <GenericScreen>
      {homeTabTopVariant === "feeds" ? (
        <FeedArea style={{ maxHeight: `${homeTabSeparatePos}%` }} />
      ) : homeTabTopVariant === "friend-locations" ? (
        <FriendLocationArea style={{ maxHeight: `${homeTabSeparatePos}%` }} />
      ) : homeTabTopVariant === "events" ? (
        <EventsArea style={{ maxHeight: `${homeTabSeparatePos}%` }} />
      ) : null}

      {homeTabBottomVariant === "feeds" ? (
        <FeedArea style={{ maxHeight: `${100 - homeTabSeparatePos}%` }} />
      ) : homeTabBottomVariant === "friend-locations" ? (
        <FriendLocationArea
          style={{ maxHeight: `${100 - homeTabSeparatePos}%` }}
        />
      ) : homeTabBottomVariant === "events" ? (
        <EventsArea style={{ maxHeight: `${100 - homeTabSeparatePos}%` }} />
      ) : null}

      <ReleaseNote />
    </GenericScreen>
  );
}

const FeedArea = memo(function FeedArea({ style }: { style?: any }) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { messages } = usePipeline();

  const renderItem = useCallback(
    ({ item }: { item: PipelineMessage }) => (
      <ListViewPipelineMessage message={item} style={styles.feed} />
    ),
    [],
  );
  const emptyComponent = useCallback(
    () => (
      <View style={{ alignItems: "center", marginTop: spacing.large }}>
        <Text style={{ color: theme.colors.text }}>
          {t("pages.home.no_feeds")}
        </Text>
      </View>
    ),
    [theme.colors.text, t],
  );
  return (
    <SeeMoreContainer
      title={t("pages.home.feeds_area")}
      onPress={() => routeToFeeds()}
      style={style}
    >
      <FlatList
        data={messages}
        keyExtractor={(item) => `${item.timestamp}-${item.type}`}
        renderItem={renderItem}
        ListEmptyComponent={emptyComponent}
        numColumns={1}
      />
    </SeeMoreContainer>
  );
});

const FriendLocationArea = memo(function FriendLocationArea({
  style,
}: {
  style?: any;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { settings } = useSetting();
  const {
    data: friends,
    refetch: refetchFriends,
    isLoading: isLoadingFriends,
  } = useFriends();
  const {
    data: favorites,
    refetch: refetchFavorites,
    isLoading: isLoadingFavorites,
  } = useFavorites();
  const {
    data: currentUser,
    refetch: refetchCurrentUser,
    isLoading: isLoadingCurrentUser,
  } = useCurrentUser();
  const refresh = useCallback(
    () =>
      Promise.all([refetchFriends(), refetchFavorites(), refetchCurrentUser()]),
    [refetchFavorites, refetchFriends, refetchCurrentUser],
  );
  const { isRefreshing, onRefresh } = usePullToRefresh(refresh);
  const currentLocation = getCurrentUserLocation(currentUser);
  const isLoading =
    isLoadingFriends || isLoadingFavorites || isLoadingCurrentUser;

  const { instances, unlocatableFriends } = useMemo(() => {
    const filteredFriends = filterFriendLocations(
      friends ?? [],
      favorites ?? [],
      settings.uiOptions_homeFriendLocationFilter,
    );
    const result = calcFriendsLocations(filteredFriends, true, currentLocation);
    const favoriteIds = new Set(
      (favorites ?? [])
        .filter((favorite) => favorite.type === "friend")
        .map((favorite) => favorite.favoriteId),
    );
    return {
      instances: result.instances,
      unlocatableFriends: settings.uiOptions_homeFriendLocationFilter.showUnlocatableFriends === false
        ? []
        : result.unlocatableFriends.filter(
            (friend) => favoriteIds.has(friend.id) && friend.status !== "offline",
          ),
    };
  }, [
    currentLocation,
    favorites,
    friends,
    settings.uiOptions_homeFriendLocationFilter,
  ]);

  type FriendLocationRow =
    | { type: "instances"; items: InstanceLike[]; key: string }
    | { type: "header"; key: string }
    | { type: "friends"; items: LimitedUserFriend[]; key: string };
  const rows = useMemo<FriendLocationRow[]>(() => {
    const result: FriendLocationRow[] = [];
    for (let i = 0; i < instances.length; i += 2) {
      const items = instances.slice(i, i + 2);
      result.push({
        type: "instances",
        items,
        key: `instances-${items.map((item) => item.id).join(",")}`,
      });
    }
    if (unlocatableFriends.length) {
      result.push({ type: "header", key: "private-header" });
    }
    for (let i = 0; i < unlocatableFriends.length; i += 3) {
      const items = unlocatableFriends.slice(i, i + 3);
      result.push({
        type: "friends",
        items,
        key: `friends-${items.map((item) => item.id).join(",")}`,
      });
    }
    return result;
  }, [instances, unlocatableFriends]);
  const renderItem = useCallback(
    ({ item }: { item: FriendLocationRow }) => {
      if (item.type === "header") {
        return (
          <View
            style={[
              styles.sectionHeader,
              { borderBottomColor: theme.colors.border },
            ]}
          >
            <Text style={{ fontWeight: "bold", color: theme.colors.text }}>
              {t("pages.friendlocations.sectionLabel_private")}
            </Text>
          </View>
        );
      }
      if (item.type === "instances") {
        return (
          <View style={styles.friendChips}>
            {item.items.map((instance) => (
              <CardViewInstance
                key={instance.id}
                instance={instance}
                currentUser={currentUser}
                currentLocation={currentLocation}
                style={styles.cardView}
                onPress={() => routeToInstance(instance.worldId, instance.instanceId)}
              />
            ))}
          </View>
        );
      }
      return (
        <View style={styles.friendChips}>
          {item.items.map((friend) => (
            <TouchableEx
              key={friend.id}
              style={styles.friendChip}
              onPress={() => routeToUser(friend.id)}
            >
              <UserOrGroupChip data={friend} />
            </TouchableEx>
          ))}
        </View>
      );
    },
    [currentUser, currentLocation, theme.colors.border, theme.colors.text, t],
  );
  const emptyComponent = useCallback(
    () => (
      <View style={{ alignItems: "center", marginTop: spacing.large }}>
        <Text style={{ color: theme.colors.text }}>
          {t("pages.home.no_friendlocations")}
        </Text>
      </View>
    ),
    [theme.colors.text, t],
  );
  return (
    <SeeMoreContainer
      title={t("pages.home.friendlocations_area")}
      onPress={() => routeToFriendLocations()}
      style={style}
    >
      {isLoading && <LoadingIndicator absolute />}
      {isRefreshing && <LoadingIndicator absolute overlayOnly />}
      <FlatList
        data={rows}
        keyExtractor={(item) => item.key}
        renderItem={renderItem}
        ListEmptyComponent={emptyComponent}
        onRefresh={onRefresh}
        refreshing={isRefreshing}
      />
    </SeeMoreContainer>
  );
});

const EventsArea = memo(function EventsArea({ style }: { style?: any }) {
  const auth = useAuth();
  const { t } = useTranslation();
  const theme = useTheme();
  const vrc = useVRChat();
  const { showToast } = useToast();
  const month = new Date();
  const monthKey = `${month.getFullYear()}-${month.getMonth() + 1}`;
  const { data: events, error, isLoading, refetch } = useQuery({
    queryKey: ["vrc", auth.user?.id ?? "", "home-events", monthKey],
    enabled: !!auth.user?.id,
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: false,
    queryFn: async () => {
      const date = new Date();
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
      const result: CalendarEvent[] = [];
      const n = 60;
      for (let offset = 0; ; offset += n) {
        const response = await vrc.calendarApi.getCalendarEvents({ date: date.toISOString(), n, offset });
        const page = response.data.results ?? [];
        result.push(...page);
        if (
          !response.data.hasNext ||
          page.length === 0 ||
          (response.data.totalCount != null && offset + page.length >= response.data.totalCount)
        ) break;
      }
      return result;
    },
  });
  const todayEvents = useMemo(() => (events ?? []).filter((event) =>
    isSameDay(new Date(event.startsAt ?? ""), new Date()),
  ), [events]);
  const handleRefreshError = useCallback((error: unknown) => {
    showToast("error", "Error fetching calendar events", extractErrMsg(error));
  }, [showToast]);
  const { isRefreshing, onRefresh } = usePullToRefresh(refetch);
  useEffect(() => {
    if (error) handleRefreshError(error);
  }, [error, handleRefreshError]);

  const renderItem = useCallback(({ item }: { item: CalendarEvent }) => {
    return (
      <ListViewEvent
        style={styles.listview}
        event={item}
        onPress={() => item.ownerId && routeToEvent(item.ownerId, item.id)}
      />
    );
  }, []);

  const emptyComponent = useCallback(
    () => (
      <View style={{ alignItems: "center", marginTop: spacing.large }}>
        <Text style={{ color: theme.colors.text }}>
          {t("pages.home.no_events")}
        </Text>
      </View>
    ),
    [theme.colors.text, t],
  );

  return (
    <SeeMoreContainer
      title={t("pages.home.events_area")}
      onPress={() => routeToCalendar()}
      style={style}
    >
      {isLoading && <LoadingIndicator absolute />}
      {isRefreshing && <LoadingIndicator absolute overlayOnly />}
      <FlatList
        data={todayEvents}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={emptyComponent}
        numColumns={1}
        onRefresh={onRefresh}
        refreshing={isRefreshing}
      />
    </SeeMoreContainer>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.mini,
    // borderStyle:"dotted", borderColor:"red",borderWidth:1
  },
  feed: {
    width: "100%",
  },
  listview: {
    width: "100%",
  },
  cardView: {
    width: "50%",
  },
  sectionHeader: {
    paddingTop: spacing.medium,
    marginBottom: spacing.small,
    borderBottomWidth: 1,
  },
  friendChips: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  friendChip: {
    width: "33.333%",
  },
});
