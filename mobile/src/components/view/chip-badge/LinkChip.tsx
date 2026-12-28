import { fontSize, spacing } from "@/configs/styles";
import { Text } from "@react-navigation/elements";
import { useTheme } from "@react-navigation/native";
import { Linking } from "react-native";
import IconButton from "../icon-components/IconButton";
import { useProfileAppearance } from "@/contexts/ProfileAppearanceContext";

interface Props {
  url: string | undefined;
  text?: string;
}
const LinkChip = ({ url, text }: Props) => {
  const theme = useTheme();
  const appearance = useProfileAppearance();
  return (
    <IconButton
      name="link"
      color={appearance?.iconColor}
      size={fontSize.large}
      accessibilityRole="link"
      accessibilityLabel={text || url}
      style={{ maxWidth: "100%" }}
      onPress={async () => {
        if (!url) return;
        try {
          const parsed = new URL(url);
          if (parsed.protocol !== "https:") return;
          await Linking.openURL(parsed.toString());
        } catch {
          return;
        }
      }}
    >
      <Text
        numberOfLines={1}
        ellipsizeMode="tail"
        style={{
          paddingLeft: spacing.small,
          flexShrink: 1,
          minWidth: 0,
          color: appearance?.buttonColor ?? theme.colors.text,
          textDecorationLine: "underline",
        }}
      >
        {text || url}
      </Text>
    </IconButton>
  );
};

export default LinkChip;
