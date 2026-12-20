import ThemeModal, {
  getIconName as getIconNameCS,
} from "@/components/features/settings/appearance_innermodals/ThemeModal";
import HomeTabLayoutModal, {
  getIconName as getIconNameHT,
} from "@/components/features/settings/appearance_innermodals/HomeTabLayoutModal";
import CardViewColumnsModal, {
  getIconName as getIconNameCV,
} from "@/components/features/settings/appearance_innermodals/CardViewColumnsModal";
import FriendLocationFilterModal from "@/components/features/settings/appearance_innermodals/FriendLocationFilterModal";
import UserDisplayFormatModal from "@/components/features/settings/appearance_innermodals/UserDisplayFormatModal";
import FavoriteFriendGroupColorsModal from "@/components/features/settings/appearance_innermodals/FavoriteFriendGroupColorsModal";
import GenericScreen from "@/components/layout/GenericScreen";
import IconSymbol from "@/components/view/icon-components/IconView";
import { useSetting } from "@/contexts/SettingContext";
import { getUserLanguage } from "@/i18n";
import { useTheme } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import SettingItemList, {
  SettingItemListContents,
} from "@/components/features/settings/SettingItemList";

interface InnerModalOption<T> {
  open: boolean;
  defaultValue?: T;
  onSubmit?: (value: T) => void;
}

export default function AppearanceSettings() {
  const theme = useTheme();
  const { t } = useTranslation();
  const { settings, saveSettings } = useSetting();
  const [userDisplayFormatOpen, setUserDisplayFormatOpen] = useState(false);

  const [colorSchemaModal, setColorSchemaModal] = useState<
    InnerModalOption<typeof settings.uiOptions_colorSchema>
  >({ open: false });
  const [homeTabModeModal, setHomeTabModeModal] = useState<
    InnerModalOption<{
      top?: typeof settings.uiOptions_homeTabTopVariant;
      bottom?: typeof settings.uiOptions_homeTabBottomVariant;
      sepPos?: typeof settings.uiOptions_homeTabSeparatePos;
    }>
  >({ open: false });
  const [cardViewColumnsModal, setCardViewColumnsModal] = useState<
    InnerModalOption<typeof settings.uiOptions_cardViewColumns>
  >({ open: false });
  const [favoriteGroupColorsOpen, setFavoriteGroupColorsOpen] = useState(false);
  const [homeFriendLocationFilterModal, setHomeFriendLocationFilterModal] =
    useState<
      InnerModalOption<typeof settings.uiOptions_homeFriendLocationFilter>
    >({ open: false });
  const [friendLocationsFilterModal, setFriendLocationsFilterModal] = useState<
    InnerModalOption<typeof settings.uiOptions_friendLocationsFilter>
  >({ open: false });

  const _tmpState = useState(""); // for re-render
  useEffect(() => {
    getUserLanguage().then((lang) => {
      _tmpState[1](lang);
    });
  }, []);

  const listContents: SettingItemListContents = [
    {
      title: t("pages.setting_appearance.groupLabel_app"),
      items: [
        {
          icon: "theme-light-dark",
          title: t("pages.setting_appearance.itemLabel_theme"),
          description: t("pages.setting_appearance.itemDescription_theme"),
          leading: (
            <IconSymbol
              name={getIconNameCS(settings.uiOptions_colorSchema)}
              size={32}
              color={theme.colors.text}
            />
          ),
          onPress: () => setColorSchemaModal({ open: true }),
        },
        {
          icon: "page-layout-body",
          title: t("pages.setting_appearance.itemLabel_homeTabLayout"),
          description: t(
            "pages.setting_appearance.itemDescription_homeTabLayout",
          ),
          leading: (
            <IconSymbol
              name={getIconNameHT(settings.uiOptions_homeTabTopVariant)}
              size={32}
              color={theme.colors.text}
            />
          ),
          onPress: () => setHomeTabModeModal({ open: true }),
        },
        {
          icon: "format-columns",
          title: t("pages.setting_appearance.itemLabel_cardViewColumns"),
          description: t(
            "pages.setting_appearance.itemDescription_cardViewColumns",
          ),
          leading: (
            <IconSymbol
              name={getIconNameCV(settings.uiOptions_cardViewColumns)}
              size={32}
              color={theme.colors.text}
            />
          ),
          onPress: () => setCardViewColumnsModal({ open: true }),
        },
      ],
    },
    {
      title: t("pages.setting_appearance.groupLabel_user"),
      items: [
        {
          icon: "account",
          title: t("pages.setting_appearance.itemLabel_displayFormat"),
          description: t(
            "pages.setting_appearance.itemDescription_displayFormat",
          ),
          onPress: () => setUserDisplayFormatOpen(true),
        },
      ],
    },
    {
      title: t("pages.setting_appearance.groupLabel_friends"),
      items: [
        {
          icon: "group",
          title: t("pages.setting_appearance.itemLabel_favoriteGroupColors"),
          description: t(
            "pages.setting_appearance.itemDescription_favoriteGroupColors",
          ),
          onPress: () => setFavoriteGroupColorsOpen(true),
        },
        {
          icon: "map-marker",
          title: t(
            "pages.setting_appearance.itemLabel_homeFriendLocationFilter",
          ),
          description: t(
            "pages.setting_appearance.itemDescription_homeFriendLocationFilter",
          ),
          onPress: () => setHomeFriendLocationFilterModal({ open: true }),
        },
        {
          icon: "map-search",
          title: t("pages.setting_appearance.itemLabel_friendLocationsFilter"),
          description: t(
            "pages.setting_appearance.itemDescription_friendLocationsFilter",
          ),
          onPress: () => setFriendLocationsFilterModal({ open: true }),
        },
      ],
    },
  ];

  return (
    <GenericScreen scrollable>
      <SettingItemList contents={listContents} />

      {/* inner Modals for each setting Items */}

      {favoriteGroupColorsOpen && (
        <FavoriteFriendGroupColorsModal
          onClose={() => setFavoriteGroupColorsOpen(false)}
        />
      )}

      <UserDisplayFormatModal
        open={userDisplayFormatOpen}
        setOpen={setUserDisplayFormatOpen}
        value={settings.uiOptions_showProfileTheme}
        onChange={(value) =>
          void saveSettings({ uiOptions_showProfileTheme: value })
        }
      />

      <ThemeModal
        open={colorSchemaModal.open}
        setOpen={(v) => setColorSchemaModal((prev) => ({ ...prev, open: v }))}
        value={settings.uiOptions_colorSchema}
        onChange={(value) =>
          void saveSettings({ uiOptions_colorSchema: value })
        }
      />

      <HomeTabLayoutModal
        open={homeTabModeModal.open}
        setOpen={(v) => setHomeTabModeModal((prev) => ({ ...prev, open: v }))}
        value={{
          top: settings.uiOptions_homeTabTopVariant,
          bottom: settings.uiOptions_homeTabBottomVariant,
          sepPos: settings.uiOptions_homeTabSeparatePos,
        }}
        onChange={(value) =>
          void saveSettings({
            ...(value.top !== undefined
              ? { uiOptions_homeTabTopVariant: value.top }
              : {}),
            ...(value.bottom !== undefined
              ? { uiOptions_homeTabBottomVariant: value.bottom }
              : {}),
            ...(value.sepPos !== undefined
              ? { uiOptions_homeTabSeparatePos: value.sepPos }
              : {}),
          })
        }
      />

      <CardViewColumnsModal
        open={cardViewColumnsModal.open}
        setOpen={(v) =>
          setCardViewColumnsModal((prev) => ({ ...prev, open: v }))
        }
        value={settings.uiOptions_cardViewColumns}
        onChange={(value) =>
          void saveSettings({ uiOptions_cardViewColumns: value })
        }
      />

      <FriendLocationFilterModal
        open={homeFriendLocationFilterModal.open}
        setOpen={(value) =>
          setHomeFriendLocationFilterModal((current) => ({
            ...current,
            open: value,
          }))
        }
        value={settings.uiOptions_homeFriendLocationFilter}
        onChange={(update) =>
          void saveSettings((previous) => ({
            uiOptions_homeFriendLocationFilter: update(
              previous.uiOptions_homeFriendLocationFilter,
            ),
          }))
        }
      />

      <FriendLocationFilterModal
        open={friendLocationsFilterModal.open}
        setOpen={(value) =>
          setFriendLocationsFilterModal((current) => ({
            ...current,
            open: value,
          }))
        }
        value={settings.uiOptions_friendLocationsFilter}
        onChange={(update) =>
          void saveSettings((previous) => ({
            uiOptions_friendLocationsFilter: update(
              previous.uiOptions_friendLocationsFilter,
            ),
          }))
        }
      />
    </GenericScreen>
  );
}
