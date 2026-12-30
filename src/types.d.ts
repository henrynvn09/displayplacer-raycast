interface DisplayBrightness {
  uuid: string;
  name: string;
  /** Brightness percentage from 0 to 100 */
  brightness: number;
  isBuiltIn?: boolean;
}

interface Favorite {
  id: string;
  name: string;
  subtitle: string;
  command: string;
  brightnesses?: DisplayBrightness[];
}

interface DisplayPlacerList {
  currentCommand: string | null;
}

interface Preferences {
  path?: string;
}
