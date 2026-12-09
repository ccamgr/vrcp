import { TouchableEx } from "@/components/CustomElements";
import { radius, spacing } from "@/configs/styles";
import { useTheme } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import IconSymbol from "./icon-components/IconView";

export default function DetailUnavailable({
  onRetry,
}: {
  onRetry: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <IconSymbol
        name="error-outline"
        size={48}
        color={colors.text}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      />
      <Text style={[styles.message, { color: colors.text }]}>
        {t("common.message.detail_unavailable")}
      </Text>
      <TouchableEx
        accessibilityRole="button"
        onPress={onRetry}
        style={[styles.retry, { borderColor: colors.border }]}
      >
        <Text style={{ color: colors.text }}>{t("common.message.retry")}</Text>
      </TouchableEx>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.large,
    gap: spacing.medium,
  },
  message: { textAlign: "center", fontSize: 16 },
  retry: {
    minHeight: 48,
    minWidth: 48,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.large,
    borderWidth: 1,
    borderRadius: radius.small,
  },
});
