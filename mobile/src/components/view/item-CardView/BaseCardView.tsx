import { TouchableEx } from "@/components/CustomElements";
import { fontSize, radius, spacing } from "@/configs/styles";
import CachedImage from "@/components/CachedImage";
import { omitObject } from "@/lib/utils";
import { Text } from "@react-navigation/elements";
import { useTheme } from "@react-navigation/native";
import { useRef } from "react";
import { StyleSheet, View } from "react-native";

interface Props<T> {
  data: T;
  imageUrl: string | ((data: T) => string);
  title: string | ((data: T) => string);
  onPress?: () => void;
  onLongPress?: () => void;

  numberOfLines?: number; // for title
  OverlapComponents?: React.ReactNode; // Optional components to overlap on the card
  // Additional props
  [key: string]: any;
  ImageStyle?: any;
  FooterStyle?: any;
  FooterBackground?: React.ReactNode;
  TitleStyle?: any;
}

const BaseCardView = <T,>({
  data,
  onPress,
  onLongPress,
  imageUrl,
  title,
  numberOfLines = 1,
  OverlapComponents,
  FooterBackground,
  ...rest
}: Props<T>) => {
  const theme = useTheme();
  const localUriRef = useRef<string | null>(null);
  const resolvedImageUrl =
    typeof imageUrl === "function" ? imageUrl(data) : imageUrl;
  const resolvedTitle = typeof title === "function" ? title(data) : title;
  return (
    <View
      style={[styles.root, rest.style]}
      {...omitObject(rest, "style", "ImageStyle", "FooterStyle", "TitleStyle")}
    >
      <TouchableEx
        onPress={onPress}
        onLongPress={onLongPress}
        style={[styles.base, { backgroundColor: theme.colors.card }]}
      >
        <CachedImage
          localUriRef={localUriRef}
          src={resolvedImageUrl}
          contentFit="cover"
          style={[styles.image, rest.ImageStyle]}
        />
        <View
          style={[
            styles.footer,
            rest.FooterStyle,
            { backgroundColor: theme.colors.card },
          ]}
        >
          {FooterBackground}
          <Text
            style={[styles.title, rest.TitleStyle]}
            numberOfLines={numberOfLines}
          >
            {resolvedTitle}
          </Text>
        </View>
        <View style={styles.overlap}>{OverlapComponents}</View>
      </TouchableEx>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    // padding: spacing.small,
    paddingHorizontal: spacing.small,
    paddingBottom: spacing.small,
  },
  base: {
    overflow: "hidden",
    width: "100%",
    height: "auto",
    borderRadius: radius.small,
  },
  overlap: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    overflow: "hidden",
    borderRadius: radius.small,
  },
  image: {
    aspectRatio: 16 / 9, //default
    overflow: "hidden",
  },
  footer: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.small,
  },
  title: {
    fontSize: fontSize.medium,
    fontWeight: "bold",
  },
});
export default BaseCardView;
