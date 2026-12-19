import { spacing } from "@/configs/styles";
import { getInstanceType, InstanceLike } from "@/lib/vrchat";
import { StyleSheet, View } from "react-native";
import RegionBadge from "../chip-badge/RegionBadge";
import BaseListView from "./BaseListView";

interface Props {
  instance: InstanceLike;
  onPress?: () => void;
  onLongPress?: () => void;

  [key: string]: any;
}
const extractTitle = (data: InstanceLike) =>
  `${getInstanceType(data.type, data.groupAccessType, data.accessType, data.canRequestInvite)}  #${data.name}`;
const extractSubtitles = (data: InstanceLike) => {
  const count = data.userCount ?? data.n_users;
  return [
    `${count == null || count < 0 ? "—" : count} / ${data.capacity == null || data.capacity < 0 ? "—" : data.capacity}`,
  ];
};

const ListViewInstance = ({
  instance,
  onPress,
  onLongPress,
  ...rest
}: Props) => {
  return (
    <BaseListView
      data={instance}
      title={extractTitle}
      subtitles={extractSubtitles}
      onPress={onPress}
      onLongPress={onLongPress}
      ContainerStyle={styles.container}
      TitleStyle={styles.title}
      SubtitleStyle={styles.subtitle}
      OverlapComponents={
        <View style={styles.imageContainer}>
          <RegionBadge region={instance.region} />
        </View>
      }
      {...rest}
    />
  );
};

const _defaultHeight = 65; // default, height-based
const styles = StyleSheet.create({
  container: {
    height: _defaultHeight,
    padding: spacing.large,
    marginRight: _defaultHeight,
  },
  title: {
    // borderColor: "blue", borderStyle: "dotted", borderWidth: 1
  },
  subtitle: {
    // borderColor: "blue", borderStyle: "dotted", borderWidth: 1
  },
  imageContainer: {
    position: "absolute",
    height: "100%",
    aspectRatio: 1,
    padding: spacing.large,
    right: 0,
    // borderColor: "red", borderStyle: "solid", borderWidth: 1,
  },
});
export default ListViewInstance;
