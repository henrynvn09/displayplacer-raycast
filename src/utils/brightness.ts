import { execFileSync } from "child_process";
import { existsSync } from "fs";

const BETTER_DISPLAY_BIN = "/Applications/BetterDisplay.app/Contents/MacOS/BetterDisplay";
const BETTER_DISPLAY_CLI = "/opt/homebrew/bin/betterdisplaycli";

interface BetterDisplayIdentifier {
  UUID?: string;
  name?: string;
  originalName?: string;
  productName?: string;
  deviceType?: string;
}

function resolveBetterDisplayBinary(): { bin: string; singleDash: boolean } | null {
  if (existsSync(BETTER_DISPLAY_BIN)) {
    return { bin: BETTER_DISPLAY_BIN, singleDash: true };
  }
  if (existsSync(BETTER_DISPLAY_CLI)) {
    return { bin: BETTER_DISPLAY_CLI, singleDash: false };
  }
  return null;
}

function runBetterDisplay(args: string[]): string | null {
  const resolved = resolveBetterDisplayBinary();
  if (!resolved) return null;

  const formattedArgs = resolved.singleDash
    ? args.map((arg) => (arg.startsWith("--") ? arg.slice(1) : arg))
    : args;

  try {
    return execFileSync(resolved.bin, formattedArgs, {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 5000,
    }).trim();
  } catch {
    return null;
  }
}

export function isBetterDisplayAvailable(): boolean {
  return resolveBetterDisplayBinary() !== null;
}

export function getCurrentDisplayBrightnesses(): DisplayBrightness[] {
  const raw = runBetterDisplay(["get", "--identifiers"]);
  if (!raw) return [];

  let parsed: BetterDisplayIdentifier[];
  try {
    parsed = JSON.parse(`[${raw}]`) as BetterDisplayIdentifier[];
  } catch {
    return [];
  }

  const results: DisplayBrightness[] = [];
  for (const item of parsed) {
    if (item.deviceType !== "Display" || !item.UUID) continue;
    const brightnessRaw = runBetterDisplay(["get", `--UUID=${item.UUID}`, "--brightness"]);
    if (brightnessRaw === null) continue;

    const value = Number.parseFloat(brightnessRaw);
    if (Number.isNaN(value)) continue;

    const name = item.name || item.originalName || item.productName || item.UUID;
    const isBuiltIn = item.name === "Built-in Display" || item.originalName === "Color LCD";
    results.push({
      uuid: item.UUID,
      name,
      brightness: Math.max(0, Math.min(100, Math.round(value * 100))),
      isBuiltIn,
    });
  }

  return results;
}

export function applyDisplayBrightnesses(brightnesses?: DisplayBrightness[]): {
  applied: number;
  failed: string[];
} {
  if (!brightnesses || brightnesses.length === 0) {
    return { applied: 0, failed: [] };
  }

  if (!isBetterDisplayAvailable()) {
    return { applied: 0, failed: brightnesses.map((b) => b.name) };
  }

  let applied = 0;
  const failed: string[] = [];

  for (const item of brightnesses) {
    const pct = Math.max(0, Math.min(100, item.brightness));
    const normalized = (pct / 100).toFixed(3);

    const res = runBetterDisplay(["set", `--UUID=${item.uuid}`, `--brightness=${normalized}`]);
    if (res === null) {
      failed.push(item.name);
      continue;
    }

    // For built-in Liquid Retina XDR / MacBook displays, also zero hardwareBrightness
    // so the LED backlight turns completely off instead of staying at minimum glow.
    const isBuiltIn = item.isBuiltIn ?? item.name === "Built-in Display";
    if (pct === 0 && isBuiltIn) {
      runBetterDisplay(["set", `--UUID=${item.uuid}`, "--hardwareBrightness=0.0"]);
    }

    applied += 1;
  }

  return { applied, failed };
}

export function formatBrightnessSummary(brightnesses?: DisplayBrightness[]): string | undefined {
  if (!brightnesses || brightnesses.length === 0) return undefined;

  return brightnesses
    .map((b) => {
      const shortName = b.isBuiltIn || b.name === "Built-in Display" ? "Built-in" : b.name;
      const level = b.brightness === 0 ? "Off" : `${b.brightness}%`;
      return `${shortName}: ${level}`;
    })
    .join(" · ");
}
