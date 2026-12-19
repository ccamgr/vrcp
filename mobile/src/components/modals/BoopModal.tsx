import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTheme } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { TouchableEx } from "@/components/CustomElements";
import GenericModal from "@/components/layout/GenericModal";
import CachedImage from "@/components/CachedImage";
import { radius, spacing } from "@/configs/styles";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useVRChat } from "@/contexts/VRChatContext";
import { DEFAULT_BOOP_EMOJIS } from "@/lib/boopEmojis";
import { getBoopResponseError } from "@/lib/boopResponse";
import { getEmojiSpritesheetColumns } from "@/lib/emojiSpritesheet";
import { vrcQueryKeys } from "@/lib/queryClient";
import { extractErrMsg } from "@/lib/utils";

type EmojiFile = {
  id: string;
  name?: string;
  frames?: number;
  tags?: string[];
  versions?: {
    status?: string;
    deleted?: boolean;
    version?: number;
    file?: { url?: string };
  }[];
};
type CustomEmoji = {
  id: string;
  name: string;
  url: string;
  version: number;
  frames?: number;
  animated: boolean;
};
type Selection = { emojiId?: string; emojiVersion?: number };

export default function BoopModal({
  open,
  onClose,
  userId,
  hasVrcPlus,
}: {
  open: boolean;
  onClose: () => void;
  userId: string;
  hasVrcPlus: boolean;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useAuth();
  const { filesApi, friendsApi } = useVRChat();
  const { showToast } = useToast();
  const [tab, setTab] = useState<"default" | "custom">("default");
  const [selection, setSelection] = useState<Selection>({});
  const [sending, setSending] = useState(false);
  const sendingRef = useRef(false);
  const custom = useQuery({
    queryKey: vrcQueryKeys.boopEmojis(user?.id ?? ""),
    enabled: open && tab === "custom" && hasVrcPlus && !!user?.id,
    staleTime: 7 * 24 * 60 * 60 * 1000,
    gcTime: 7 * 24 * 60 * 60 * 1000,
    meta: { persist: true },
    queryFn: async () => {
      const fetchTag = async (tag: string) => {
        const files: EmojiFile[] = [];
        const n = 100;
        for (let offset = 0; ; offset += n) {
          const page = (await filesApi.getFiles({ tag, n, offset }))
            .data as EmojiFile[];
          files.push(...page);
          if (page.length < n) break;
        }
        return files;
      };
      const groups = await Promise.all([
        fetchTag("emoji"),
        fetchTag("emojianimated"),
      ]);
      const unique = new Map<string, CustomEmoji>();
      for (const [groupIndex, files] of groups.entries()) {
        for (const file of files) {
          const version = [...(file.versions ?? [])]
            .reverse()
            .find((v) => v.status === "complete" && !v.deleted && v.file?.url);
          if (file.id && version?.file?.url && version.version != null)
            unique.set(file.id, {
              id: file.id,
              name: file.name || "",
              url: version.file.url,
              version: version.version,
              frames: file.frames,
              animated:
                groupIndex === 1 || !!file.tags?.includes("emojianimated"),
            });
        }
      }
      return [...unique.values()];
    },
  });
  const close = () => {
    if (sendingRef.current) return;
    setSelection({});
    setTab("default");
    onClose();
  };
  const send = async () => {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    try {
      const response = await friendsApi.boop({
        userId,
        boopRequest: selection,
      });
      const responseError = getBoopResponseError(response.data);
      if (responseError) throw new Error(responseError);
      showToast("success", t("features.boop.success"));
      setSelection({});
      setTab("default");
      onClose();
    } catch (error) {
      setSelection({});
      setTab("default");
      onClose();
      showToast("error", t("features.boop.failed"), extractErrMsg(error));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };
  return (
    <GenericModal
      open={open}
      title={t("features.boop.title")}
      onClose={close}
      closeOnOutside={!sending}
      scrollable
      size="large"
      buttonItems={[
        { title: t("features.boop.cancel"), onPress: close, disabled: sending },
        {
          title: sending ? t("features.boop.sending") : t("features.boop.send"),
          onPress: send,
          disabled: sending,
          color: theme.colors.primary,
        },
      ]}
    >
      <View style={styles.tabs}>
        {(
          ["default", ...(hasVrcPlus ? ["custom"] : [])] as (
            | "default"
            | "custom"
          )[]
        ).map((item) => (
          <TouchableEx
            key={item}
            onPress={() => {
              setTab(item);
              setSelection({});
            }}
            style={[
              styles.tab,
              {
                borderColor:
                  tab === item ? theme.colors.primary : theme.colors.border,
              },
            ]}
          >
            <Text style={{ color: theme.colors.text }}>
              {t(`features.boop.${item}`)}
            </Text>
          </TouchableEx>
        ))}
      </View>
      {tab === "default" ? (
        <View style={styles.list}>
          <TouchableEx
            onPress={() => setSelection({})}
            style={[
              styles.item,
              {
                borderColor: !selection.emojiId
                  ? theme.colors.primary
                  : theme.colors.border,
              },
            ]}
          >
            <Text style={{ color: theme.colors.text }}>
              {t("features.boop.no_emoji")}
            </Text>
          </TouchableEx>
          {DEFAULT_BOOP_EMOJIS.map((emoji) => (
            <TouchableEx
              key={emoji.id}
              onPress={() => setSelection({ emojiId: emoji.id })}
              style={[
                styles.item,
                {
                  borderColor:
                    selection.emojiId === emoji.id
                      ? theme.colors.primary
                      : theme.colors.border,
                },
              ]}
            >
              <Text style={{ color: theme.colors.text }}>{emoji.name}</Text>
            </TouchableEx>
          ))}
        </View>
      ) : (
        <>
          {custom.isLoading ? (
            <ActivityIndicator />
          ) : custom.isError && !custom.data ? (
            <Text style={{ color: theme.colors.text }}>
              {t("features.boop.load_failed")}
            </Text>
          ) : !custom.data?.length ? (
            <Text style={{ color: theme.colors.text }}>
              {t("features.boop.empty")}
            </Text>
          ) : (
            <View style={styles.list}>
              {custom.data.map((emoji) => (
                <TouchableEx
                  key={emoji.id}
                  accessibilityLabel={
                    emoji.name || t("features.boop.custom_emoji")
                  }
                  onPress={() =>
                    setSelection({
                      emojiId: emoji.id,
                      emojiVersion: emoji.version,
                    })
                  }
                  style={[
                    styles.imageItem,
                    {
                      borderColor:
                        selection.emojiId === emoji.id
                          ? theme.colors.primary
                          : theme.colors.border,
                    },
                  ]}
                >
                  <EmojiPreview emoji={emoji} />
                  <Text numberOfLines={1} style={{ color: theme.colors.text }}>
                    {emoji.name || t("features.boop.custom_emoji")}
                  </Text>
                </TouchableEx>
              ))}
            </View>
          )}
        </>
      )}
    </GenericModal>
  );
}

function EmojiPreview({ emoji }: { emoji: CustomEmoji }) {
  const columns = emoji.animated ? getEmojiSpritesheetColumns(emoji.frames) : 1;
  return (
    <View style={styles.image}>
      {columns && (
        <CachedImage
          src={emoji.url}
          style={{ width: 64 * columns, height: 64 * columns }}
          contentFit="contain"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: "row",
    gap: spacing.small,
    marginBottom: spacing.medium,
  },
  tab: {
    flex: 1,
    padding: spacing.small,
    borderWidth: 1,
    borderRadius: radius.small,
    alignItems: "center",
  },
  list: { flexDirection: "row", flexWrap: "wrap", gap: spacing.small },
  item: { borderWidth: 1, borderRadius: radius.small, padding: spacing.small },
  imageItem: {
    width: 90,
    padding: spacing.small,
    borderWidth: 1,
    borderRadius: radius.small,
    alignItems: "center",
  },
  image: { width: 64, height: 64, overflow: "hidden" },
});
