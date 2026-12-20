export function createSettingsWriter<T extends object>(
  initial: T,
  persist: (changes: Partial<T>) => Promise<void>,
) {
  let current = initial;
  let pending: Promise<void> = Promise.resolve();
  return {
    replace(value: T) {
      current = value;
    },
    update(changes: Partial<T> | ((previous: T) => Partial<T>)) {
      const patch = typeof changes === "function" ? changes(current) : changes;
      current = { ...current, ...patch };
      const result = pending.catch(() => {}).then(() => persist(patch));
      pending = result;
      return { value: current, persisted: result };
    },
  };
}
