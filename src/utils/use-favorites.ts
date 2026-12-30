import { LocalStorage } from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import { useList } from "react-use";

export function useFavorites() {
  const [favs, actions] = useList<Favorite>([]);
  const [isLoading, setLoading] = useState(true);

  const updateAndSaveFavs = useCallback(
    async (nextFavs: Favorite[]): Promise<void> => {
      await LocalStorage.setItem("favorites", JSON.stringify(nextFavs));
      actions.set(nextFavs);
    },
    [actions],
  );

  const reload = useCallback(async () => {
    const myFavs = await LocalStorage.getItem("favorites");
    if (myFavs) {
      actions.set(JSON.parse(myFavs.toString()));
    } else {
      await updateAndSaveFavs([]);
    }
  }, [actions, updateAndSaveFavs]);

  useEffect(() => {
    reload().then(() => setLoading(false));
  }, []);

  return { favorites: favs, isLoading, updateAndSaveFavs, reload };
}
