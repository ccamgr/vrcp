import { TouchableEx } from "@/components/CustomElements";
import GenericModal from "@/components/layout/GenericModal";
import IconSymbol from "@/components/view/icon-components/IconView";
import { SupportedIconNames } from "@/components/view/icon-components/utils";
import { fontSize, radius, spacing } from "@/configs/styles";
import { Setting } from "@/contexts/SettingContext";
import { Text } from "@react-navigation/elements";
import { useTheme } from "@react-navigation/native";
import { Slider } from "@miblanchard/react-native-slider"; // ← ここが変わった
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

type HomeTopVariant = Setting["uiOptions_homeTabTopVariant"];
type HomeBottomVariant = Setting["uiOptions_homeTabBottomVariant"];
type HomeSepPos = Setting["uiOptions_homeTabSeparatePos"];

interface Props {
  open: boolean;
  setOpen: (v: boolean) => void;
  value: { top: HomeTopVariant; bottom: HomeBottomVariant; sepPos: HomeSepPos };
  onChange: (
    value: Partial<{
      top: HomeTopVariant;
      bottom: HomeBottomVariant;
      sepPos: HomeSepPos;
    }>,
  ) => void;
}

export const getIconName = (
  v: HomeTopVariant | HomeBottomVariant,
): SupportedIconNames => {
  if (v === "friend-locations") return "map";
  if (v === "feeds") return "rss";
  if (v === "events") return "calendar";
  return "home";
};

const HomeTabLayoutModal = ({
  open,
  setOpen,
  value: selected,
  onChange,
}: Props) => {
  const theme = useTheme();
  const { t } = useTranslation();
  const [sliderValue, setSliderValue] = useState(selected.sepPos);
  useEffect(() => {
    if (open) setSliderValue(selected.sepPos);
  }, [open, selected.sepPos]);

  const getButtonText = (v: HomeTopVariant | HomeBottomVariant): string => {
    if (v === "friend-locations")
      return t(
        "pages.setting_appearance.innerModals.homeTabLayout.option_friendLocations",
      );
    if (v === "feeds")
      return t(
        "pages.setting_appearance.innerModals.homeTabLayout.option_feeds",
      );
    if (v === "events")
      return t(
        "pages.setting_appearance.innerModals.homeTabLayout.option_events",
      );
    return "";
  };

  return (
    <GenericModal
      title={t("pages.setting_appearance.itemLabel_homeTabLayout")}
      size="large"
      showCloseButton
      open={open}
      onClose={() => setOpen(false)}
    >
      <View style={styles.container}>
        <View style={styles.variantsContainer}>
          <View>
            <Text style={{ color: theme.colors.subText, textAlign: "center" }}>
              {t(
                "pages.setting_appearance.innerModals.homeTabLayout.section_top",
              )}
            </Text>
            <View style={styles.iconButtonContainer}>
              {["friend-locations", "feeds", "events"].map((value) => (
                <TouchableEx
                  key={`color-schema-option-${value}`}
                  style={[
                    styles.item,
                    {
                      borderColor:
                        value === selected.top
                          ? theme.colors.primary
                          : theme.colors.border,
                    },
                  ]}
                  onPress={() => {
                    onChange({ top: value as HomeTopVariant });
                  }}
                >
                  <IconSymbol
                    name={getIconName(value as HomeTopVariant)}
                    size={32}
                    color={theme.colors.text}
                  />
                  <Text
                    style={[
                      { color: theme.colors.text, fontSize: fontSize.small },
                    ]}
                  >
                    {getButtonText(value as HomeTopVariant)}
                  </Text>
                </TouchableEx>
              ))}
            </View>
          </View>
          <View>
            <Text style={{ color: theme.colors.subText, textAlign: "center" }}>
              {t(
                "pages.setting_appearance.innerModals.homeTabLayout.section_bottom",
              )}
            </Text>
            <View style={styles.iconButtonContainer}>
              {["friend-locations", "feeds", "events"].map((value) => (
                <TouchableEx
                  key={`color-schema-option-${value}`}
                  style={[
                    styles.item,
                    {
                      borderColor:
                        value === selected.bottom
                          ? theme.colors.secondary
                          : theme.colors.border,
                    },
                  ]}
                  onPress={() => {
                    onChange({ bottom: value as HomeBottomVariant });
                  }}
                >
                  <IconSymbol
                    name={getIconName(value as HomeBottomVariant)}
                    size={32}
                    color={theme.colors.text}
                  />
                  <Text
                    style={[
                      { color: theme.colors.text, fontSize: fontSize.small },
                    ]}
                  >
                    {getButtonText(value as HomeBottomVariant)}
                  </Text>
                </TouchableEx>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.sepPosContainer}>
          <Text style={{ color: theme.colors.subText, textAlign: "center" }}>
            {t(
              "pages.setting_appearance.innerModals.homeTabLayout.section_separatePos",
            )}
          </Text>
          <View style={styles.sliderContainer}>
            {/* ヘッダー部分: ラベルと現在の%値を横並び表示 */}
            <Text style={{ color: theme.colors.text }}>
              {Math.round(sliderValue)}%
            </Text>
            {/* スライダー本体 */}
            <View style={styles.slider}>
              <Slider
                minimumValue={0}
                maximumValue={100}
                step={10}
                value={[sliderValue]}
                onValueChange={(val) => {
                  setSliderValue(val[0]);
                }}
                onSlidingComplete={(val) => onChange({ sepPos: val[0] })}
                // 色設定
                minimumTrackTintColor={theme.colors.primary} // 左側のバーの色
                maximumTrackTintColor={theme.colors.secondary} // 右側のバーの色
                thumbTintColor={theme.colors.text} // ツマミの色
              />
            </View>
          </View>
        </View>
      </View>
    </GenericModal>
  );
};

const styles = StyleSheet.create({
  // innermodal styles
  container: {
    display: "flex",
    // flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.medium,
  },
  variantsContainer: {
    gap: spacing.medium,
  },
  sepPosContainer: {
    alignItems: "center",
  },
  iconButtonContainer: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  item: {
    width: "32%",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.small,
    borderStyle: "solid",
    borderWidth: 1,
    borderRadius: radius.small,
  },
  sliderContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.medium,
    gap: spacing.medium,
  },
  slider: {
    width: "80%",
    alignItems: "stretch",
    justifyContent: "center",
  },
});

export default HomeTabLayoutModal;
