import { focusSchema, type FocusProfile } from './focus-studio';

export type Preferences = {
  textSize?: 'small' | 'standard' | 'large';
  theme: 'light' | 'dark' | 'system';
  density: 'comfortable' | 'compact';
  motion: 'system' | 'off';
  openTasksOnly: boolean;
  interfaceMode?: 'guided' | 'expert';
  questRewards?: boolean;
  questCelebrations?: boolean;
  autoTours?: boolean;
  contextHelp?: boolean;
  showNavigator?: boolean;
  compactResults?: boolean;
};

export const defaultPreferences: Preferences = {
  textSize: 'standard',
  theme: 'light',
  density: 'comfortable',
  motion: 'system',
  openTasksOnly: false,
  interfaceMode: 'guided',
  autoTours: true,
  contextHelp: true,
  showNavigator: true,
};

const key = 'atlas-workspace-preferences';

export function readPreferences(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    return {
      textSize: saved.textSize === 'small' || saved.textSize === 'large' ? saved.textSize : 'standard',
      theme: saved.theme === 'dark' || saved.theme === 'system' ? saved.theme : 'light',
      density: saved.density === 'compact' ? 'compact' : 'comfortable',
      motion: saved.motion === 'off' ? 'off' : 'system',
      openTasksOnly: saved.openTasksOnly === true,
      interfaceMode: saved.interfaceMode === 'expert' ? 'expert' : 'guided',
      questRewards:saved.questRewards!==false, questCelebrations:saved.questCelebrations!==false,
      autoTours: saved.autoTours !== false,
      contextHelp: saved.contextHelp !== false,
      showNavigator: saved.showNavigator !== false,
      ...(typeof saved.compactResults === 'boolean' ? { compactResults: saved.compactResults } : {}),
    };
  } catch {
    return defaultPreferences;
  }
}

export function writePreferences(preferences: Preferences): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}

// Keep guest and signed-in customization separate on shared devices.
export function readFocusProfile(scope: string) {
  try {
    const stored = localStorage.getItem(key + ':focus:' + scope);
    return stored ? focusSchema.safeParse(JSON.parse(stored)).data : undefined;
  } catch { return undefined; }
}

export function writeFocusProfile(scope: string, value: FocusProfile) {
  try {
    localStorage.setItem(key + ':focus:' + scope, JSON.stringify(focusSchema.parse(value)));
    return true;
  } catch { return false; }
}
