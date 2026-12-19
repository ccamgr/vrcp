export function getBoopResponseError(data: unknown): string | undefined {
  if (!data || typeof data !== "object") return undefined;
  const response = data as {
    error?: { message?: unknown } | string;
    success?: { status_code?: unknown; message?: unknown };
  };
  if (response.error) {
    const message = typeof response.error === "string"
      ? response.error
      : response.error.message;
    return typeof message === "string" && message ? message : "Request failed";
  }
  if (
    typeof response.success?.status_code === "number" &&
    response.success.status_code >= 400
  ) {
    return typeof response.success.message === "string"
      ? response.success.message
      : `HTTP ${response.success.status_code}`;
  }
  return undefined;
}
