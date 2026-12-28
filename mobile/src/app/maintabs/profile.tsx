import GenericScreen from "@/components/layout/GenericScreen";
import { ProfileAppearanceScope } from "@/contexts/ProfileAppearanceContext";
import DetailItemContainer from "@/components/features/DetailItemContainer";
import BadgeChip from "@/components/view/chip-badge/BadgeChip";
import LinkChip from "@/components/view/chip-badge/LinkChip";
import CardViewUserDetail from "@/components/view/item-CardView/detail/CardViewUserDetail";
import LoadingIndicator from "@/components/view/LoadingIndicator";
import { fontSize, radius, spacing } from "@/configs/styles";
import { useTheme } from "@react-navigation/native";
import React, { useCallback, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import ImagePreview from "@/components/view/ImagePreview";
import { getCurrentUserLocation, getInstanceType, getUserIconUrl, getUserProfilePicUrl, parseLocationString } from "@/lib/vrchat";
import { useVRChat } from "@/contexts/VRChatContext";
import { useQuery } from "@tanstack/react-query";
import CachedImage from "@/components/CachedImage";
import { toUserPresentation } from "@/lib/vrcapiModels";
import ChangeStatusModal from "@/components/modals/ChangeStatusModal";
import { MenuItem } from "@/components/layout/type";
import ChangeBioModal from "@/components/modals/ChangeBioModal";
import ChangeBioLinksModal from "@/components/modals/ChangeBioLinksModal";
import JsonDataModal from "@/components/modals/JsonDataModal";
import {
  routeToAvatar,
  routeToFavorites,
  routeToAvatars,
  routeToGroups,
  routeToInstance,
  routeToPrints,
  routeToWorlds,
} from "@/lib/route";
import { useTranslation } from "react-i18next";
import { useSideMenu } from "@/contexts/AppMenuContext";
import { useSetting } from "@/contexts/SettingContext";
import { useCurrentUser } from "@/hooks/vrc/useCurrentUser";
import { usePublicProfile } from "@/hooks/vrc/usePublicProfile";
import { usePullToRefresh } from "@/hooks/usePullToRefresh";
import { TouchableEx } from "@/components/CustomElements";

export default function Profile() {
  const { t } = useTranslation();
  const theme = useTheme();
  const enableJsonViewer = useSetting().settings.otherOptions_enableJsonViewer;
  const vrc = useVRChat();
  const { data: currentUser, refetch } = useCurrentUser();
  const location = parseLocationString(getCurrentUserLocation(currentUser));
  const worldId = location.parsedLocation?.worldId;
  const instanceId = location.parsedLocation?.instanceId;
  const instance = useQuery({
    queryKey: ["profileLocation", currentUser?.id, worldId, instanceId],
    queryFn: async () => (await vrc.instancesApi.getInstance({ worldId: worldId!, instanceId: instanceId! })).data,
    enabled: !!worldId && !!instanceId,
  });
  const { refetch: refetchInstance } = instance;
  const {
    data: publicProfile,
    isError: isPublicProfileError,
    refetch: refetchPublicProfile,
  } = usePublicProfile(currentUser?.id, true);
  const [preview, setPreview] = useState({ imageUrl: "", open: false });
  const [openJson, setOpenJson] = useState(false);
  const [openChangeStatus, setOpenChangeStatus] = useState(false);
  const [openChangeBio, setOpenChangeBio] = useState(false);
  const [openChangeBioLinks, setOpenChangeBioLinks] = useState(false);
  const profileUser = useMemo(
    () =>
      currentUser ? toUserPresentation(currentUser, publicProfile) : undefined,
    [currentUser, publicProfile],
  );
  const refreshProfile = useCallback(
    () => Promise.all([refetch(), refetchPublicProfile(), ...(worldId && instanceId ? [refetchInstance()] : [])]),
    [refetch, refetchPublicProfile, worldId, instanceId, refetchInstance],
  );
  const { isRefreshing, onRefresh } = usePullToRefresh(refreshProfile);

  const menuItems: MenuItem[] = useMemo(
    () => [
      {
        icon: "playlist-edit",
        title: t("pages.profile.menuLabel_edit_bio"),
        onPress: () => setOpenChangeBio(true),
      },
      {
        icon: "circle-edit-outline",
        // icon: "clipboard-edit-outline",
        title: t("pages.profile.menuLabel_edit_bio_links"),
        onPress: () => setOpenChangeBioLinks(true),
      },
      {
        icon: "human-edit",
        title: t("pages.profile.menuLabel_change_status"),
        onPress: () => setOpenChangeStatus(true),
      },
      {
        type: "divider",
      },
      {
        icon: "human",
        title: t("pages.profile.menuLabel_route_avatars"),
        onPress: () => routeToAvatars(),
      },
      {
        icon: "forest",
        title: t("pages.profile.menuLabel_route_worlds"),
        onPress: () => routeToWorlds(),
      },
      {
        icon: "diversity-3",
        title: t("pages.profile.menuLabel_route_groups"),
        onPress: () => routeToGroups(),
      },
      {
        icon: "panorama",
        title: t("pages.profile.menuLabel_route_prints"),
        onPress: () => routeToPrints(),
      },
      {
        type: "divider",
      },
      {
        icon: "star",
        title: t("pages.profile.menuLabel_route_favorites"),
        onPress: () => routeToFavorites(),
      },
      {
        icon: "hanger",
        title: t("pages.profile.menuLabel_route_current_avatar"),
        disabled: !currentUser?.currentAvatar,
        onPress: () =>
          currentUser?.currentAvatar &&
          routeToAvatar(currentUser.currentAvatar),
      },
      {
        type: "divider",
        hidden: !enableJsonViewer,
      },
      {
        icon: "code-json",
        title: t("pages.profile.menuLabel_json"),
        onPress: () => setOpenJson(true),
        hidden: !enableJsonViewer,
      },
    ],
    [t, currentUser, enableJsonViewer],
  );

  useSideMenu(menuItems);

  return (
    <ProfileAppearanceScope profile={publicProfile}>
    <GenericScreen>
      {currentUser && profileUser ? (
        <View style={{ height: "100%" }}>
          {isRefreshing && <LoadingIndicator absolute overlayOnly />}
          <CardViewUserDetail
            user={profileUser}
            style={[styles.cardView]}
            onPress={() =>
              currentUser &&
              setPreview({
                imageUrl: getUserProfilePicUrl(profileUser, true),
                open: true,
              })
            }
            onPressIcon={() =>
              currentUser &&
              setPreview({
                imageUrl: getUserIconUrl(profileUser, true),
                open: true,
              })
            }
          />

          <ScrollView
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={onRefresh}
              />
            }
          >
            {worldId && instanceId && !instance.isError && (instance.isLoading || instance.data) && (
              <DetailItemContainer title={t("pages.detail_user.sectionLabel_location")}>
                {instance.isLoading ? (
                  <LoadingIndicator size={30} />
                ) : instance.data ? (
                  <TouchableEx style={styles.location} onPress={() => routeToInstance(worldId, instanceId)}>
                    {instance.data.world?.thumbnailImageUrl && (
                      <CachedImage style={styles.locationImage} src={instance.data.world.thumbnailImageUrl} />
                    )}
                    <View style={styles.detailItemContent}>
                      <Text numberOfLines={1} style={{ color: theme.colors.text }}>{instance.data.world?.name}</Text>
                      <Text numberOfLines={1} style={{ color: theme.colors.text }}>
                        {`${getInstanceType(instance.data.type, instance.data.groupAccessType, instance.data.accessType, instance.data.canRequestInvite)} #${instance.data.name}${instance.data.displayName ? ` (${instance.data.displayName})` : ""}`}
                      </Text>
                      <Text style={{ color: theme.colors.text }}>{`${instance.data.userCount}/${instance.data.capacity}`}</Text>
                    </View>
                  </TouchableEx>
                ) : null}
              </DetailItemContainer>
            )}

            <DetailItemContainer title={t("pages.profile.sectionLabel_bio")}>
              <View style={styles.detailItemContent}>
                {isPublicProfileError ? (
                  <TouchableEx onPress={() => void refetchPublicProfile()}>
                    <Text style={{ color: theme.colors.subText }}>
                      {t("pages.profile.profile_load_error")}
                    </Text>
                  </TouchableEx>
                ) : (
                  <Text style={{ color: theme.colors.text }}>
                    {publicProfile?.bio ?? ""}
                  </Text>
                )}
              </View>
            </DetailItemContainer>

            <DetailItemContainer
              title={t("pages.profile.sectionLabel_bio_links")}
            >
              <View style={styles.detailItemContent}>
                {(publicProfile?.bioLinks ?? []).map((link, index) => (
                  <LinkChip key={index} url={link} />
                ))}
              </View>
            </DetailItemContainer>

            <DetailItemContainer title={t("pages.profile.sectionLabel_badges")}>
              <View style={[styles.detailItemContent, styles.horizontal]}>
                {publicProfile?.badges?.map((badge) => (
                  <BadgeChip key={badge.badgeId} badge={badge} />
                ))}
              </View>
            </DetailItemContainer>

            <DetailItemContainer title={t("pages.profile.sectionLabel_info")}>
              <View style={styles.detailItemContent}>
                {currentUser.last_activity && (
                  <Text style={{ color: theme.colors.text }}>
                    {`${t("pages.profile.section_info_last_activity", { date: new Date(currentUser.last_activity) })}`}
                  </Text>
                )}
                <Text style={{ color: theme.colors.text }}>
                  {`${t("pages.profile.section_info_joined", { date: new Date(currentUser.date_joined) })}`}
                </Text>
              </View>
            </DetailItemContainer>
          </ScrollView>
        </View>
      ) : (
        <LoadingIndicator absolute />
      )}

      {/* dialog and modals */}
      <JsonDataModal open={openJson} setOpen={setOpenJson} data={currentUser} />
      <ImagePreview
        imageUrls={[preview.imageUrl]}
        open={preview.open}
        onClose={() => setPreview({ imageUrl: "", open: false })}
      />
      <ChangeStatusModal
        open={openChangeStatus}
        setOpen={setOpenChangeStatus}
      />
      <ChangeBioModal open={openChangeBio} setOpen={setOpenChangeBio} />
      <ChangeBioLinksModal
        open={openChangeBioLinks}
        setOpen={setOpenChangeBioLinks}
      />
    </GenericScreen>
    </ProfileAppearanceScope>
  );
}

const styles = StyleSheet.create({
  cardView: {
    position: "relative",
    paddingVertical: spacing.medium,
    // pointerEvents: "none", // override TouchableOpacity events
  },
  badgeContainer: {
    position: "absolute",
    width: "100%",
    top: spacing.medium,
    bottom: spacing.medium,
    borderRadius: radius.small,
    padding: spacing.medium,
  },
  badge: {
    padding: spacing.small,
    width: "20%",
    aspectRatio: 1,
  },

  detailItemContent: {
    flex: 1,
    // borderStyle:"dotted", borderColor:"red",borderWidth:1
  },
  location: { flexDirection: "row", alignItems: "center", width: "100%" },
  locationImage: { marginRight: spacing.small, height: spacing.small * 2 + fontSize.medium * 3, aspectRatio: 16 / 9 },
  horizontal: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
});
