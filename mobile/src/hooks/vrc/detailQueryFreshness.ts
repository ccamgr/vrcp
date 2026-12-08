const DETAIL_STALE_TIME = 7 * 24 * 60 * 60 * 1000;

export const detailQueryFreshness = (refreshOnMount: boolean) => ({
  staleTime: DETAIL_STALE_TIME,
  gcTime: DETAIL_STALE_TIME,
  refetchOnMount: refreshOnMount ? ("always" as const) : true,
});
