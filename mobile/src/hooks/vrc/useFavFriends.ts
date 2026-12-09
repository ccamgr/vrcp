import { useMemo } from "react";
import { useFriends } from "./useFriends";
import { useFavorites } from "./useFavorites";
import { deriveFavoriteFriends } from "@/lib/funcs/deriveFavoriteFriends";

export const useFavFriends = () => {
  const friendsReq = useFriends();
  const favsReq = useFavorites();

  const data = useMemo(
    () => deriveFavoriteFriends(friendsReq.data, favsReq.data),
    [friendsReq.data, favsReq.data],
  );

  const refetch = async () => {
    const [friendsResult, favoritesResult] = await Promise.all([
      friendsReq.refetch(),
      favsReq.refetch(),
    ]);
    return {
      data: deriveFavoriteFriends(friendsResult.data, favoritesResult.data),
      error: friendsResult.error ?? favoritesResult.error,
    };
  };

  const refresh = () => Promise.all([friendsReq.refresh(), favsReq.refresh()]);

  return {
    data,
    error: friendsReq.error ?? favsReq.error,
    isFetching: friendsReq.isFetching || favsReq.isFetching,
    isLoading:
      (!friendsReq.data && friendsReq.isLoading) ||
      (!favsReq.data && favsReq.isLoading),
    refetch,
    refresh,
  };
};
