import GenericModal from "@/components/layout/GenericModal";
import { spacing } from "@/configs/styles";
import { useTheme } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { StyleSheet, Switch, Text, View } from "react-native";

interface Props {
  open: boolean;
  setOpen: (value: boolean) => void;
  value: boolean;
  onChange: (value: boolean) => void;
}

export default function UserDisplayFormatModal({
  open,
  setOpen,
  value,
  onChange,
}: Props) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <GenericModal
      open={open}
      onClose={() => setOpen(false)}
      title={t("pages.setting_appearance.itemLabel_displayFormat")}
      showCloseButton
      scrollable
    >
      <View style={styles.row}>
        <Text style={[styles.label, { color: theme.colors.text }]}>
          {t("pages.setting_appearance.itemLabel_profileTheme")}
        </Text>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{
            false: theme.colors.border,
            true: theme.colors.primary,
          }}
          accessibilityLabel={t(
            "pages.setting_appearance.itemLabel_profileTheme",
          )}
        />
      </View>
    </GenericModal>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.small,
  },
  label: { flex: 1, paddingRight: spacing.medium },
});
