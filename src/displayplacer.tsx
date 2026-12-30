import { ActionPanel, Color, Icon, List, showHUD, showToast, Toast, useNavigation, Action } from "@raycast/api";
import { useEffect, useState } from "react";
import ClearLocalStorage from "./components/clearLocalStorage";
import { Favorite } from "./components/favoritesForm";
import NotInstalled from "./components/not-installed";
import Config from "./config";
import { formatBrightnessSummary, getCurrentDisplayBrightnesses } from "./utils/brightness";
import { listScreenInfo, switchSettings } from "./utils/displayplacer";
import { getCommandForCurrentSettings } from "./utils/getCommandForCurrentSettings";
import { useFavorites } from "./utils/use-favorites";

export default function DisplayPlacer() {
  const { push } = useNavigation();
  const { favorites, isLoading: favsLoading, updateAndSaveFavs, reload } = useFavorites();
  const [loading, setIsLoading] = useState(true);
  const [currentCommand, setCurrentCommand] = useState<DisplayPlacerList["currentCommand"]>(null);
  const [isError, setIsError] = useState(false);

  function init() {
    try {
      const result = listScreenInfo();

      if (!result.currentCommand) {
        console.error("problem");
        throw new Error("Could not get current command");
      }

      setCurrentCommand(result.currentCommand);
    } catch (e) {
      console.error(e);
      setIsError(true);
    }

    setIsLoading(false);
  }

  useEffect(() => {
    init();
  }, []);

  const isLoading = loading || favsLoading;

  function newPreset() {
    push(<Favorite onSave={() => reload()} />);
  }

  function editPreset(fav: Favorite) {
    push(<Favorite fav={fav} onSave={() => reload()} />);
  }

  const NewPresetAction = (
    <Action
      title="New Display Preset"
      icon={Icon.Plus}
      shortcut={{ key: "n", modifiers: ["cmd"] }}
      onAction={newPreset}
    />
  );

  if (isError)
    return (
      <NotInstalled
        onRefresh={() => {
          setIsLoading(true);
          setIsError(false);
          init();
        }}
      />
    );

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter Presets">
      {isLoading || (
        <>
          <List.Section title="Presets">
            {favorites?.map((fav, i) => {
              const brightnessSummary = formatBrightnessSummary(fav.brightnesses);
              const accessories: List.Item.Accessory[] = [];
              if (brightnessSummary) {
                accessories.push({
                  icon: Icon.Sun,
                  text: brightnessSummary,
                  tooltip: `Saved brightness: ${brightnessSummary}`,
                });
              }
              accessories.push({
                text: `# ${(i + 1).toString()}`,
              });

              return (
                <List.Item
                  title={fav.name}
                  key={fav.id || i}
                  subtitle={fav.subtitle}
                  icon={currentCommand === fav.command ? { source: Icon.Dot, tintColor: Color.Blue } : ""}
                  actions={
                    <ActionPanel>
                      <Action
                        title="Load Display Preset"
                        icon={Icon.Desktop}
                        onAction={async () => {
                          const toast = await showToast({
                            style: Toast.Style.Animated,
                            title: "Switching Display Settings...",
                          });
                          await toast.show();
                          try {
                            const { failedBrightnesses } = await switchSettings(fav);
                            init();
                            await toast.hide();
                            if (failedBrightnesses.length > 0) {
                              await showToast({
                                style: Toast.Style.Success,
                                title: "Display Preset Loaded",
                                message: `Skipped brightness for: ${failedBrightnesses.join(", ")}`,
                              });
                            } else {
                              await showHUD("Display Preset Loaded");
                            }
                          } catch {
                            init();
                            await toast.hide();
                            showToast({
                              style: Toast.Style.Failure,
                              title: "Error",
                              message: "An unknown error occurred while switching to this preset",
                            });
                          }
                        }}
                      />
                      <Action
                        title="Update from Current Displays & Brightness"
                        icon={Icon.ArrowClockwise}
                        shortcut={{ key: "u", modifiers: ["cmd"] }}
                        onAction={async () => {
                          const cmd = await getCommandForCurrentSettings();
                          if (!cmd) return;
                          const brightnesses = getCurrentDisplayBrightnesses();
                          const next = [...favorites];
                          next[i] = {
                            ...fav,
                            command: cmd,
                            brightnesses,
                          };
                          await updateAndSaveFavs(next);
                          init();
                          await showToast({
                            style: Toast.Style.Success,
                            title: `Updated "${fav.name}"`,
                            message: formatBrightnessSummary(brightnesses) ?? "Layout saved",
                          });
                        }}
                      />
                      <Action
                        title="Edit Display Preset"
                        icon={Icon.Pencil}
                        shortcut={{ key: "e", modifiers: ["cmd"] }}
                        onAction={() => editPreset(fav)}
                      />
                      <Action
                        title="Delete Display Preset"
                        icon={Icon.Trash}
                        shortcut={{ key: "delete", modifiers: ["cmd"] }}
                        onAction={async () => {
                          const newFavorites = [...favorites];
                          newFavorites.splice(i, 1);
                          await updateAndSaveFavs(newFavorites);
                        }}
                      />
                      {NewPresetAction}
                    </ActionPanel>
                  }
                  accessories={accessories}
                />
              );
            })}
          </List.Section>
          <List.Section title="Config">
            <List.Item
              title="New Display Preset"
              subtitle="using current display settings & brightness"
              icon={Icon.Plus}
              actions={
                <ActionPanel>
                  <Action
                    title="New Display Preset"
                    onAction={newPreset}
                    icon={Icon.Plus}
                    shortcut={{ key: "n", modifiers: ["cmd"] }}
                  />
                  <Action.Push
                    title="Clear All Presets"
                    target={
                      <ClearLocalStorage
                        onExit={() => {
                          reload();
                          init();
                        }}
                      />
                    }
                  />
                </ActionPanel>
              }
            />

            <List.Item
              title="Help"
              icon={Icon.QuestionMark}
              actions={
                <ActionPanel>
                  <Action.Push icon={Icon.QuestionMark} title="Open Readme" target={<Config />} />
                </ActionPanel>
              }
            />
          </List.Section>
        </>
      )}
    </List>
  );
}
