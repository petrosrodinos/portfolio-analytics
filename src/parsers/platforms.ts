// Platforms the dashboard knows about. Add one entry per platform.
// `ready: false` lists it on the upload screen as coming soon.

export interface PlatformInfo {
  name: string;
  ready: boolean;
}

export const PLATFORMS: Record<string, PlatformInfo> = {
  freedom24: { name: 'Freedom24', ready: true },
  wealthyhood: { name: 'Wealthyhood', ready: false },
};

export const platformName = (id: string) => PLATFORMS[id]?.name ?? id;
