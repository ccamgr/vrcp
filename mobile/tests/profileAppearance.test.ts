import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { PublicProfile } from "../src/generated/vrcapi";
import {
  getProfileAppearance,
  getProfileGradient,
} from "../src/lib/profileTheme";

const profile: PublicProfile = {
  backgroundType: "gradient",
  backgroundGradientTop: "112233",
  backgroundGradientBottom: "AABBCC",
  themeButtonColor: "102030",
  themeIconColor: "405060",
  themeSubtextColor: "708090",
};

test("profile appearance is disabled until the user enables it", () => {
  assert.equal(getProfileAppearance(profile, false), undefined);
  assert.equal(getProfileAppearance(undefined, true), undefined);
  assert.deepEqual(getProfileAppearance(profile, true), {
    gradient: ["#112233", "#AABBCC"],
    buttonColor: "#102030",
    iconColor: "#405060",
    subtextColor: "#708090",
  });
});

test("independent colors remain usable when background data is unavailable or not a gradient", () => {
  assert.deepEqual(
    getProfileAppearance(
      { ...profile, backgroundType: "texture", themeIconColor: "invalid" },
      true,
    ),
    {
      gradient: undefined,
      buttonColor: "#102030",
      iconColor: undefined,
      subtextColor: "#708090",
    },
  );
  assert.equal(
    getProfileGradient({ ...profile, backgroundGradientBottom: "" }),
    undefined,
  );
  assert.equal(
    getProfileGradient({ ...profile, backgroundType: "default" }),
    undefined,
  );
});
