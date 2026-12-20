// Runtime BoardUI accent presets using literal OKLCH values
// (Never write var() references here — BoardUI theming gotcha for Tailwind v4 tree-shaking.)

export interface AccentPreset {
  id: string;
  label: string;
  swatch: string;
  ramp: Record<string, string>;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  {
    id: 'blue',
    label: 'BoardUI Blue',
    swatch: 'oklch(0.623 0.214 259.815)',
    ramp: {
      50: 'oklch(0.97 0.014 254.604)',
      100: 'oklch(0.932 0.032 255.585)',
      200: 'oklch(0.882 0.059 254.128)',
      300: 'oklch(0.809 0.105 251.813)',
      400: 'oklch(0.665 0.188 256.8)',
      500: 'oklch(0.623 0.214 259.815)',
      600: 'oklch(0.546 0.245 262.881)',
      700: 'oklch(0.488 0.243 264.376)',
      800: 'oklch(0.424 0.199 265.638)',
      900: 'oklch(0.379 0.146 265.522)',
      950: 'oklch(0.282 0.091 267.935)',
    },
  },
  {
    id: 'indigo',
    label: 'Indigo',
    swatch: 'oklch(0.585 0.233 277.117)',
    ramp: {
      50: 'oklch(0.962 0.018 272.314)',
      100: 'oklch(0.93 0.034 272.788)',
      200: 'oklch(0.87 0.065 274.039)',
      300: 'oklch(0.785 0.115 274.713)',
      400: 'oklch(0.673 0.182 276.935)',
      500: 'oklch(0.585 0.233 277.117)',
      600: 'oklch(0.511 0.262 276.966)',
      700: 'oklch(0.457 0.24 277.023)',
      800: 'oklch(0.398 0.195 277.366)',
      900: 'oklch(0.359 0.144 278.697)',
      950: 'oklch(0.257 0.09 281.288)',
    },
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatch: 'oklch(0.696 0.17 162.48)',
    ramp: {
      50: 'oklch(0.979 0.021 166.113)',
      100: 'oklch(0.95 0.052 163.051)',
      200: 'oklch(0.905 0.093 164.15)',
      300: 'oklch(0.845 0.143 164.978)',
      400: 'oklch(0.765 0.177 163.223)',
      500: 'oklch(0.696 0.17 162.48)',
      600: 'oklch(0.596 0.145 163.225)',
      700: 'oklch(0.508 0.118 165.612)',
      800: 'oklch(0.432 0.095 166.913)',
      900: 'oklch(0.378 0.077 168.94)',
      950: 'oklch(0.262 0.051 172.552)',
    },
  },
  {
    id: 'violet',
    label: 'Violet',
    swatch: 'oklch(0.606 0.25 292.717)',
    ramp: {
      50: 'oklch(0.969 0.016 293.756)',
      100: 'oklch(0.943 0.029 294.588)',
      200: 'oklch(0.894 0.057 293.283)',
      300: 'oklch(0.811 0.111 293.571)',
      400: 'oklch(0.702 0.183 293.541)',
      500: 'oklch(0.606 0.25 292.717)',
      600: 'oklch(0.541 0.281 293.009)',
      700: 'oklch(0.491 0.27 292.581)',
      800: 'oklch(0.432 0.232 292.759)',
      900: 'oklch(0.38 0.189 293.745)',
      950: 'oklch(0.283 0.141 291.089)',
    },
  },
  {
    id: 'rose',
    label: 'Rose',
    swatch: 'oklch(0.645 0.246 16.439)',
    ramp: {
      50: 'oklch(0.969 0.015 12.422)',
      100: 'oklch(0.941 0.03 12.58)',
      200: 'oklch(0.892 0.058 10.001)',
      300: 'oklch(0.81 0.117 11.638)',
      400: 'oklch(0.712 0.194 13.428)',
      500: 'oklch(0.645 0.246 16.439)',
      600: 'oklch(0.586 0.253 17.585)',
      700: 'oklch(0.514 0.222 16.935)',
      800: 'oklch(0.455 0.188 13.697)',
      900: 'oklch(0.41 0.159 10.272)',
      950: 'oklch(0.271 0.105 12.094)',
    },
  },
];

const STORAGE_KEY = 'deadlineiq-accent';

export function getSavedAccentPreset(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || 'blue';
  } catch {
    return 'blue';
  }
}

export function applyAccentPreset(presetId: string): void {
  if (typeof document === 'undefined') return;
  const preset = ACCENT_PRESETS.find((p) => p.id === presetId) || ACCENT_PRESETS[0];
  const root = document.documentElement;
  Object.entries(preset.ramp).forEach(([step, value]) => {
    root.style.setProperty(`--color-accent-${step}`, value);
  });
  try {
    localStorage.setItem(STORAGE_KEY, preset.id);
  } catch {
    // ignore storage errors
  }
}
