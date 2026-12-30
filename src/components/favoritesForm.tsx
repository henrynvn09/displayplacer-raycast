import { Form, ActionPanel, Action, Icon, useNavigation, showToast, Toast } from "@raycast/api";
import { nanoid } from "nanoid";
import { useEffect, useMemo, useState } from "react";
import { getCurrentDisplayBrightnesses, isBetterDisplayAvailable } from "../utils/brightness";
import { getCommandForCurrentSettings } from "../utils/getCommandForCurrentSettings";
import { useFavorites } from "../utils/use-favorites";

const BRIGHTNESS_FIELD_PREFIX = "brightness__";

function clampPercent(raw: string | undefined, fallback: number): number {
  if (!raw || raw.trim() === "") return fallback;
  const parsed = Number.parseFloat(raw.trim().replace("%", ""));
  if (Number.isNaN(parsed)) return fallback;
  return Math.max(0, Math.min(100, Math.round(parsed)));
}

export function Favorite({ fav, onSave }: { fav?: Favorite; onSave?: () => void }) {
  const { favorites, isLoading: favsLoading, updateAndSaveFavs } = useFavorites();
  const { pop } = useNavigation();
  const [liveDisplays, setLiveDisplays] = useState<DisplayBrightness[]>([]);
  const [loadingDisplays, setLoadingDisplays] = useState(true);
  const betterDisplayAvailable = isBetterDisplayAvailable();

  useEffect(() => {
    setLiveDisplays(getCurrentDisplayBrightnesses());
    setLoadingDisplays(false);
  }, []);

  const displayFields = useMemo<DisplayBrightness[]>(() => {
    if (!fav) {
      return liveDisplays;
    }

    const merged = new Map<string, DisplayBrightness>();
    for (const saved of fav.brightnesses ?? []) {
      merged.set(saved.uuid, saved);
    }
    for (const live of liveDisplays) {
      if (!merged.has(live.uuid)) {
        merged.set(live.uuid, live);
      } else {
        const existing = merged.get(live.uuid)!;
        merged.set(live.uuid, {
          ...existing,
          name: live.name,
          isBuiltIn: live.isBuiltIn ?? existing.isBuiltIn,
        });
      }
    }
    return Array.from(merged.values());
  }, [fav, liveDisplays]);

  const isLoading = favsLoading || loadingDisplays;

  return (
    <Form
      isLoading={isLoading}
      navigationTitle={`${fav ? "Edit" : "New"} DisplayPlacer Preset`}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={fav ? "Save Changes" : "Create Preset"}
            icon={fav ? Icon.Document : Icon.Plus}
            onSubmit={async (values: Record<string, string | boolean | undefined>) => {
              const name = String(values.name ?? "").trim();
              if (!name) {
                await showToast({
                  style: Toast.Style.Failure,
                  title: "Preset Name Required",
                });
                return;
              }

              const subtitle = String(values.subtitle ?? "");
              const overwriteLayout = Boolean(values.overwrite);
              const overwriteBrightness = Boolean(values.overwriteBrightness);

              let command = fav?.command ?? "";
              if (!fav || overwriteLayout) {
                const currentCmd = await getCommandForCurrentSettings();
                if (!currentCmd) return;
                command = currentCmd;
              }

              const brightnesses: DisplayBrightness[] = overwriteBrightness
                ? getCurrentDisplayBrightnesses()
                : displayFields.map((display) => {
                    const fieldKey = `${BRIGHTNESS_FIELD_PREFIX}${display.uuid}`;
                    const rawVal = typeof values[fieldKey] === "string" ? (values[fieldKey] as string) : undefined;
                    return {
                      uuid: display.uuid,
                      name: display.name,
                      isBuiltIn: display.isBuiltIn,
                      brightness: clampPercent(rawVal, display.brightness),
                    };
                  });

              const i = favorites.findIndex((f) => f.id === fav?.id);
              const newFavorites: Favorite[] = [...favorites];
              if (i >= 0) {
                newFavorites[i] = {
                  ...favorites[i],
                  name,
                  subtitle,
                  command,
                  brightnesses,
                };
              } else {
                newFavorites.push({
                  id: nanoid(),
                  name,
                  subtitle,
                  command,
                  brightnesses,
                });
              }

              await updateAndSaveFavs(newFavorites);
              onSave?.();
              pop();
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextField title="Preset Name" key="name" id="name" defaultValue={fav?.name} />
      <Form.TextField
        title="Subtitle"
        placeholder="Short description shown next to title"
        defaultValue={fav?.subtitle}
        key="subtitle"
        id="subtitle"
      />
      {fav !== undefined && (
        <>
          <Form.Checkbox label="Overwrite saved display arrangement with current layout" id="overwrite" />
          <Form.Checkbox
            label="Overwrite brightness with current live display brightness"
            id="overwriteBrightness"
          />
        </>
      )}

      <Form.Separator />

      {betterDisplayAvailable ? (
        displayFields.length > 0 ? (
          <>
            <Form.Description
              title="Display Brightness"
              text="Set brightness percentage (0 = off, 100 = max). Defaults to your current live levels."
            />
            {displayFields.map((display) => (
              <Form.TextField
                key={`${display.uuid}-${display.brightness}`}
                id={`${BRIGHTNESS_FIELD_PREFIX}${display.uuid}`}
                title={`${display.name} (%)`}
                placeholder="0 - 100"
                defaultValue={String(display.brightness)}
              />
            ))}
          </>
        ) : (
          <Form.Description
            title="Display Brightness"
            text="No displays reported by BetterDisplay. Make sure BetterDisplay is running to save brightness."
          />
        )
      ) : (
        <Form.Description
          title="Display Brightness"
          text="BetterDisplay not found. Install BetterDisplay to save and restore display brightness."
        />
      )}
    </Form>
  );
}
