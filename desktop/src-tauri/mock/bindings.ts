import type {
  AppNotification,
  AuthUser,
  FriendInstancesResponse,
  LogDirectorySettings,
  LogPayload,
  LoginResponse,
  SessionPayload,
} from "../../src/generated/bindings";

type Commands = typeof import("../../src/generated/bindings").commands;
type Events = typeof import("../../src/generated/bindings").events;

const mockUser: AuthUser = {
  id: "usr_demo",
  displayName: "Alicia Example",
  iconUrl: null,
};

const now = Date.now();
const hours = (value: number) => value * 60 * 60 * 1_000;
const minutes = (value: number) => value * 60 * 1_000;

const sessions: SessionPayload[] = [
  {
    sourceId: 1,
    worldName: "Midnight Rooftop",
    instanceId: "wrld_5b2f2b1b-184a-4f51-9a4f-22f7f0bc4b1a:84321~friends(usr_demo)",
    startTime: now - hours(3),
    endTime: now - hours(1),
    durationMs: hours(2),
    username: mockUser.displayName,
    players: [
      {
        userId: "usr_alex",
        name: "Alex Sky",
        intervals: [{ start: now - hours(2.75), end: now - hours(1.5) }],
        totalDurationMs: hours(1.25),
      },
      {
        userId: "usr_mika",
        name: "Mika Nova",
        intervals: [{ start: now - hours(2.4), end: now - hours(1.2) }],
        totalDurationMs: hours(1.2),
      },
    ],
  },
  {
    sourceId: 2,
    worldName: "Cozy Corner",
    instanceId: "wrld_9e8fa02e-8d40-4974-a54d-bc0592723d13:12994~hidden(usr_demo)",
    startTime: now - hours(6),
    endTime: now - hours(4.5),
    durationMs: minutes(90),
    username: mockUser.displayName,
    players: [
      {
        userId: "usr_ren",
        name: "Ren Arc",
        intervals: [{ start: now - hours(5.8), end: now - hours(4.6) }],
        totalDurationMs: hours(1.2),
      },
    ],
  },
];

const friendInstances: FriendInstancesResponse = {
  favoriteSortAvailable: true,
  instances: [
    {
      worldId: "wrld_5b2f2b1b-184a-4f51-9a4f-22f7f0bc4b1a",
      instanceId: "84321~friends(usr_demo)",
      worldName: "Midnight Rooftop",
      worldThumbnailUrl: null,
      userCount: 17,
      instanceType: "friends",
      capacity: 40,
      region: "jp",
      favoriteFriendCount: 2,
      friends: [
        { id: "usr_alex", displayName: "Alex Sky", iconUrl: null, status: "active" },
        { id: "usr_mika", displayName: "Mika Nova", iconUrl: null, status: "join me" },
        { id: "usr_kai", displayName: "Kai Ember", iconUrl: null, status: "ask me" },
      ],
    },
    {
      worldId: "wrld_9e8fa02e-8d40-4974-a54d-bc0592723d13",
      instanceId: "12994~hidden(usr_demo)",
      worldName: "Cozy Corner",
      worldThumbnailUrl: null,
      userCount: 8,
      instanceType: "hidden",
      capacity: 24,
      region: "use",
      favoriteFriendCount: 1,
      friends: [
        { id: "usr_ren", displayName: "Ren Arc", iconUrl: null, status: "busy" },
        { id: "usr_noa", displayName: "Noa Bloom", iconUrl: null, status: "offline" },
      ],
    },
  ],
};

const notifications: AppNotification[] = [
  {
    id: "notification-1",
    type: "friendRequest",
    message: "sent you a friend request.",
    senderUsername: "Harper Wave",
    createdAt: new Date(now - minutes(22)).toISOString(),
    unread: true,
  },
  {
    id: "notification-2",
    type: "invite",
    message: "invited you to Midnight Rooftop.",
    senderUsername: "Alex Sky",
    createdAt: new Date(now - hours(2)).toISOString(),
    unread: false,
  },
];

const logEvents: LogPayload[] = [
  {
    hash: 1,
    timestamp: now - minutes(5),
    event: { type: "WorldEnter", data: { world_name: "Midnight Rooftop" } },
  },
  {
    hash: 2,
    timestamp: now - minutes(4),
    event: {
      type: "InstanceJoin",
      data: {
        world_id: friendInstances.instances[0].worldId,
        instance_id: friendInstances.instances[0].instanceId,
      },
    },
  },
  {
    hash: 3,
    timestamp: now - minutes(2),
    event: { type: "PlayerJoin", data: { player_name: "Alex Sky", user_id: "usr_alex" } },
  },
];

let authenticated = true;
let serverPort = 9_001;
let configuredDirectory: string | null = null;

const ok = <T>(data: T) => ({ status: "ok" as const, data });

export const mockCommands: Commands = {
  async getVrchatProcessStatus() {
    return "running";
  },
  async setServerPort(port) {
    serverPort = port;
    return ok(null);
  },
  async getServerPort() {
    return ok(serverPort);
  },
  async getServerUrl() {
    return ok(`http://127.0.0.1:${serverPort}`);
  },
  async exportLogs() {
    return ok(logEvents.length);
  },
  async getLogs() {
    return ok(logEvents);
  },
  async deleteAllLogs() {
    return ok(null);
  },
  async getSessions(start, end) {
    return ok(
      sessions.filter(
        (session) =>
          (start === null || session.endTime >= start) &&
          (end === null || session.startTime <= end),
      ),
    );
  },
  async getStatistics() {
    return ok({ users: [], worlds: [], ranking: [] });
  },
  async getLogDirectory() {
    const settings: LogDirectorySettings = {
      configuredDirectory,
      detectedDirectory: "/mock/VRChat/output_logs",
    };
    return ok(settings);
  },
  async setLogDirectory(directory) {
    configuredDirectory = directory;
    return ok(null);
  },
  async login() {
    authenticated = true;
    const response: LoginResponse = { user: mockUser, requires2fa: false, type2fa: [] };
    return ok(response);
  },
  async logout() {
    authenticated = false;
    return ok("Logged out");
  },
  async verify2fa() {
    authenticated = true;
    const response: LoginResponse = { user: mockUser, requires2fa: false, type2fa: [] };
    return ok(response);
  },
  async checkAuth() {
    const response: LoginResponse = {
      user: authenticated ? mockUser : null,
      requires2fa: false,
      type2fa: [],
    };
    return ok(response);
  },
  async getFriendInstances() {
    return ok(friendInstances);
  },
  async inviteMyself() {
    return ok(null);
  },
  async getNotifications() {
    return ok(notifications);
  },
  async logDirectLaunchResult() {
    return ok(null);
  },
  async logAutostartChange() {
    return ok(null);
  },
};

export const mockEvents = {
  logPayload: {
    async listen(callback: (event: { payload: LogPayload }) => void) {
      const timers = logEvents.map((payload, index) =>
        window.setTimeout(() => callback({ payload }), (index + 1) * 300),
      );
      return () => timers.forEach((timer) => window.clearTimeout(timer));
    },
  },
} as unknown as Events;
