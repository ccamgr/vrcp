import { strict as assert } from "node:assert";
import { test } from "node:test";
import type { LimitedWorld, PublicProfile } from "../src/generated/vrcapi";
import { getInstanceType, getPlatform } from "../src/lib/vrchat";
import { getProfileGradient } from "../src/lib/profileTheme";

test("prefers supported platforms and falls back for older world data", () => {
  const world = {
    supportedPlatforms: ["ios"],
    unityPackages: [{ platform: "android" }],
  } as unknown as LimitedWorld;
  assert.deepEqual(getPlatform(world), [{ platform: "ios" }]);
  assert.deepEqual(
    getPlatform({
      unityPackages: [{ platform: "android" }],
    } as unknown as LimitedWorld),
    [{ platform: "android" }],
  );
  assert.deepEqual(getPlatform({ ...world, supportedPlatforms: [] }), []);
});

test("uses access type when available and keeps legacy instance fallback", () => {
  assert.equal(getInstanceType("private", undefined, "invitePlus"), "Invite+");
  assert.equal(
    getInstanceType("group", "members", "groupPublic"),
    "GroupPublic",
  );
  assert.equal(
    getInstanceType("private", undefined, undefined, false),
    "Invite",
  );
  assert.equal(getInstanceType("hidden", undefined, "unknown"), "Friends+");
  assert.equal(getInstanceType("private"), "Private");
});

test("accepts valid profile gradient colors and falls back for missing values", () => {
  assert.deepEqual(
    getProfileGradient({
      backgroundGradientTop: "AABBCC",
      backgroundGradientBottom: "112233",
    } as PublicProfile),
    ["#AABBCC", "#112233"],
  );
  assert.equal(
    getProfileGradient({
      backgroundGradientTop: "bad",
      backgroundGradientBottom: "112233",
    } as PublicProfile),
    undefined,
  );
  assert.equal(getProfileGradient(undefined), undefined);
});
