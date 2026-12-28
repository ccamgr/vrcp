export const BACKGROUND_REAUTH_BLOCKED_USER_ID =
  "background_vrc_reauth_blocked_user_id";

let pending: Promise<void> = Promise.resolve();

export async function withAuthMutationLock<T>(action: () => Promise<T>): Promise<T> {
  const previous = pending;
  let release!: () => void;
  pending = new Promise<void>((resolve) => { release = resolve; });
  await previous;
  try {
    return await action();
  } finally {
    release();
  }
}
