import { getPreferenceValues } from "@raycast/api";
import { execSync } from "child_process";
import { applyDisplayBrightnesses } from "./brightness";

const prefPath = getPreferenceValues<Preferences>().path;
export const PATH =
  prefPath && prefPath !== "" ? prefPath : "/usr/gnu/bin:/usr/local/bin:/bin:/usr/bin:.:/opt/homebrew/bin";

export function listScreenInfo() {
  const stout = execSync(`zsh -l -c 'PATH=${PATH} displayplacer list'`);
  const result = stout
    .toString()
    .split("\n")
    .reduce<DisplayPlacerList>(
      (data, line) => {
        if (line.startsWith("displayplacer ")) {
          data.currentCommand = line;
        }
        return data;
      },
      { currentCommand: null },
    );

  console.log(result);

  return result;
}

export async function switchSettings(favorite: Favorite): Promise<{ failedBrightnesses: string[] }> {
  if (!favorite.command) return { failedBrightnesses: [] };
  try {
    execSync(`zsh -l -c 'PATH=${PATH}:/opt/homebrew/bin ${favorite.command}'`);
  } catch (e: unknown) {
    let error = true;
    const lines = String(e).split("\n");
    lines.forEach((line: string) => {
      console.log(line);
      if (line.search(/skipping changes for that screen/) >= 0) {
        error = false;
      }
    });

    if (error) throw new Error("Unknown");
  }

  if (favorite.brightnesses && favorite.brightnesses.length > 0) {
    // Allow macOS and BetterDisplay a brief moment to settle after display reconfiguration
    await new Promise((resolve) => setTimeout(resolve, 600));
    const { failed } = applyDisplayBrightnesses(favorite.brightnesses);
    return { failedBrightnesses: failed };
  }

  return { failedBrightnesses: [] };
}
