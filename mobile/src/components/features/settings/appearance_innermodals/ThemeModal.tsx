import { TouchableEx } from "@/components/CustomElements";
import GenericModal from "@/components/layout/GenericModal";
import IconSymbol from "@/components/view/icon-components/IconView";
import { SupportedIconNames } from "@/components/view/icon-components/utils";
import { radius, spacing } from "@/configs/styles";
import { Setting } from "@/contexts/SettingContext";
import { Text } from "@react-navigation/elements";
import { useTheme } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { StyleSheet, View } from "react-native";

type ColorSchema = Setting["uiOptions_colorSchema"];

interface Props {
  open: boolean;
  setOpen: (v: boolean) => void;
  value: ColorSchema;
  onChange: (value: ColorSchema) => void;
}

export const getIconName = (v: ColorSchema): SupportedIconNames => {
  if (v === "light") return "sunny";
  if (v === "dark") return "dark-mode";
  if (v === "system") return "theme-light-dark";
  return "theme-light-dark";
};

const ThemeModal = ({
  open,
  setOpen,
  value: selectedValue,
  onChange,
}: Props) => {
  const theme = useTheme();
  const { t } = useTranslation();
  const getButtonText = (v: ColorSchema): string => {
    switch (v) {
      case "light":
        return t("pages.setting_appearance.innerModals.theme.option_light");
      case "dark":
        return t("pages.setting_appearance.innerModals.theme.option_dark");
      case "system":
        return t("pages.setting_appearance.innerModals.theme.option_system");
      default:
        return "";
    }
  };

  return (
    <GenericModal
      title={t("pages.setting_appearance.itemLabel_theme")}
      size="large"
      showCloseButton
      open={open}
      onClose={() => setOpen(false)}
    >
      <View style={styles.container}>
        {["light", "system", "dark"].map((value) => (
          <TouchableEx
            key={`color-schema-option-${value}`}
            style={[
              styles.item,
              {
                borderColor:
                  value === selectedValue
                    ? theme.colors.primary
                    : theme.colors.border,
              },
            ]}
            onPress={() => {
              onChange(value as ColorSchema);
            }}
          >
            <IconSymbol
              name={getIconName(value as ColorSchema)}
              size={48}
              color={theme.colors.text}
            />
            <Text style={[{ color: theme.colors.text }]}>
              {getButtonText(value as ColorSchema)}
            </Text>
          </TouchableEx>
        ))}
      </View>
    </GenericModal>
  );
};

const styles = StyleSheet.create({
  // innermodal styles
  container: {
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
  icon: {},
});

export default ThemeModal;
