import { TouchableEx } from "@/components/CustomElements";
import GenericModal from "@/components/layout/GenericModal";
import LoadingIndicator from "@/components/view/LoadingIndicator";
import { radius, spacing } from "@/configs/styles";
import { useSetting } from "@/contexts/SettingContext";
import { FavoriteGroup } from "@/generated/vrcapi";
import { useFavoriteGroups } from "@/hooks/vrc/useFavoriteGroups";
import { Text } from "@react-navigation/elements";
import { useTheme } from "@react-navigation/native";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, TextInput, View } from "react-native";
import NativeColorPicker, {
  HueSlider,
  Panel1,
  Preview,
} from "reanimated-color-picker";

const DEFAULT_COLOR = "#808080";

function ColorPicker({
  value,
  onChange,
  resetColor,
}: {
  value?: string;
  onChange: (color?: string) => void;
  resetColor?: string;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const [color, setColor] = useState(value ?? DEFAULT_COLOR);
  const [hex, setHex] = useState(value ?? DEFAULT_COLOR);
  const currentColor = useRef(color);
  const hexEdited = useRef(false);

  const finishHex = () => {
    if (!hexEdited.current) return;
    hexEdited.current = false;
    const next = hex.startsWith("#") ? hex : `#${hex}`;
    if (/^#[0-9a-f]{6}$/i.test(next)) {
      currentColor.current = next.toLowerCase();
      setColor(currentColor.current);
      setHex(currentColor.current);
      onChange(currentColor.current);
    } else {
      setHex(currentColor.current);
    }
  };

  return (
    <View style={styles.picker}>
      <NativeColorPicker
        value={color}
        boundedThumb
        onCompleteJS={({ hex: selectedHex }) => {
          const next = selectedHex.slice(0, 7).toLowerCase();
          currentColor.current = next;
          hexEdited.current = false;
          setColor(next);
          setHex(next);
          onChange(next);
        }}
        style={styles.colorPicker}
      >
        <Panel1 style={styles.colorPanel} />
        <HueSlider />
        <View style={styles.colorInputRow}>
          <Preview
            hideInitialColor
            hideText
            disableOpacityTexture
            style={[styles.preview, { borderColor: theme.colors.border }]}
          />
          <TextInput
            accessibilityLabel={t(
              "pages.setting_appearance.favoriteGroupColors.hex",
            )}
            autoCapitalize="characters"
            autoCorrect={false}
            value={hex}
            onChangeText={(next) => {
              hexEdited.current = true;
              setHex(next);
            }}
            onEndEditing={finishHex}
            maxLength={7}
            style={[
              styles.hexInput,
              { color: theme.colors.text, borderColor: theme.colors.border },
            ]}
          />
        </View>
      </NativeColorPicker>
      <TouchableEx
        accessibilityRole="button"
        onPress={() => {
          hexEdited.current = false;
          if (resetColor) {
            currentColor.current = resetColor;
            setColor(resetColor);
            setHex(resetColor);
          }
          onChange(resetColor);
        }}
        style={styles.reset}
      >
        <Text style={{ color: theme.colors.primary }}>
          {t(
            resetColor
              ? "pages.setting_appearance.favoriteGroupColors.resetDefault"
              : "pages.setting_appearance.favoriteGroupColors.reset",
          )}
        </Text>
      </TouchableEx>
    </View>
  );
}

export default function FavoriteFriendGroupColorsModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const theme = useTheme();
  const { t } = useTranslation();
  const { settings, defaultSettings, saveSettings } = useSetting();
  const { data, isLoading, isError } = useFavoriteGroups();
  const [selected, setSelected] = useState<FavoriteGroup | "default">();
  const groups = useMemo(
    () =>
      (data ?? [])
        .filter((group) => group.type === "friend")
        .sort((left, right) => left.name.localeCompare(right.name)),
    [data],
  );

  const updateColor = (color?: string) => {
    if (!selected) return;
    if (selected === "default") {
      if (color) void saveSettings({ uiOptions_friendBadgeColor: color });
      return;
    }
    void saveSettings((previous) => {
      const colors = { ...previous.uiOptions_favoriteFriendGroupColors };
      if (color) colors[selected.id] = color;
      else delete colors[selected.id];
      return { uiOptions_favoriteFriendGroupColors: colors };
    });
    if (!color) setSelected(undefined);
  };

  return (
    <GenericModal
      open
      onClose={selected ? () => setSelected(undefined) : onClose}
      title={
        selected === "default"
          ? t("pages.setting_appearance.favoriteGroupColors.defaultColor")
          : selected?.displayName ||
            selected?.name ||
            t("pages.setting_appearance.itemLabel_favoriteGroupColors")
      }
      showCloseButton
      scrollable={!selected}
    >
      {selected ? (
        <ColorPicker
          key={selected === "default" ? "default" : selected.id}
          value={
            selected === "default"
              ? settings.uiOptions_friendBadgeColor
              : settings.uiOptions_favoriteFriendGroupColors[selected.id]
          }
          resetColor={
            selected === "default"
              ? defaultSettings.uiOptions_friendBadgeColor
              : undefined
          }
          onChange={updateColor}
        />
      ) : (
        <View style={styles.container}>
          {isLoading ? (
            <View style={styles.loading}>
              <LoadingIndicator absolute />
            </View>
          ) : isError && !data ? (
            <Text style={{ color: theme.colors.text }}>
              {t("common.message.failed_to_fetch", {
                item: t("pages.setting_appearance.favoriteGroupColors.groups"),
              })}
            </Text>
          ) : groups.length === 0 ? (
            <Text style={{ color: theme.colors.text }}>
              {t("pages.setting_appearance.favoriteGroupColors.empty")}
            </Text>
          ) : (
            groups.map((group) => {
              const color =
                settings.uiOptions_favoriteFriendGroupColors[group.id];
              return (
                <TouchableEx
                  accessibilityRole="button"
                  key={group.id}
                  onPress={() => setSelected(group)}
                  style={[
                    styles.row,
                    { borderBottomColor: theme.colors.border },
                  ]}
                >
                  <Text style={[styles.label, { color: theme.colors.text }]}>
                    {group.displayName || group.name}
                  </Text>
                  {color ? (
                    <View
                      style={[
                        styles.swatch,
                        {
                          backgroundColor: color,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    />
                  ) : (
                    <Text style={{ color: theme.colors.subText }}>
                      {t("pages.setting_appearance.favoriteGroupColors.unset")}
                    </Text>
                  )}
                </TouchableEx>
              );
            })
          )}
          <TouchableEx
            accessibilityRole="button"
            onPress={() => setSelected("default")}
            style={[styles.row, { borderBottomColor: theme.colors.border }]}
          >
            <Text style={[styles.label, { color: theme.colors.text }]}>
              {t("pages.setting_appearance.favoriteGroupColors.defaultColor")}
            </Text>
            <View
              style={[
                styles.swatch,
                {
                  backgroundColor: settings.uiOptions_friendBadgeColor,
                  borderColor: theme.colors.border,
                },
              ]}
            />
          </TouchableEx>
        </View>
      )}
    </GenericModal>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.small },
  loading: { height: 160 },
  row: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.small,
  },
  label: { flex: 1, paddingRight: spacing.medium },
  swatch: { width: 28, height: 28, borderWidth: 1, borderRadius: radius.mini },
  picker: { gap: spacing.medium },
  colorInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.medium,
  },
  preview: { width: 48, height: 48, borderWidth: 1, borderRadius: radius.mini },
  hexInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.mini,
    padding: spacing.small,
  },
  colorPicker: { gap: spacing.medium },
  colorPanel: { height: 200 },
  reset: { alignSelf: "flex-start", paddingVertical: spacing.small },
});
