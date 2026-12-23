import type { IconType } from 'react-icons';
import {
  PiAndroidLogo,
  PiAppleLogo,
  PiDeviceMobile,
  PiGlobe,
  PiLinuxLogo,
  PiWindowsLogo,
} from 'react-icons/pi';

export interface DownloadPlatform {
  id: string;
  name: string;
  /** Short platform label shown under the name. */
  os: string;
  icon: IconType;
  /** Artifact formats the release pipeline produces or plans to produce. */
  formats: string[];
  /** Download URL — `null` while no signed build exists yet. */
  href: string | null;
  status: 'available' | 'coming-soon';
  note?: string;
}

export const RELEASES_URL = 'https://github.com/hieudoanm/open.chat/releases';

export const DOWNLOADS: DownloadPlatform[] = [
  {
    id: 'web',
    name: 'Web app',
    os: 'Any browser',
    icon: PiGlobe,
    formats: ['HTML', 'WASM-free static export'],
    href: '/',
    status: 'available',
    note: 'Runs entirely in the browser — nothing to install.',
  },
  {
    id: 'macos',
    name: 'macOS',
    os: 'Apple Silicon · Intel',
    icon: PiAppleLogo,
    formats: ['.dmg'],
    href: null,
    status: 'coming-soon',
    note: 'Built with the Tauri desktop shell in packages/apps/desktop/tauri.',
  },
  {
    id: 'windows',
    name: 'Windows',
    os: '10 · 11',
    icon: PiWindowsLogo,
    formats: ['.msi', '.exe'],
    href: null,
    status: 'coming-soon',
  },
  {
    id: 'linux',
    name: 'Linux',
    os: 'AppImage · .deb',
    icon: PiLinuxLogo,
    formats: ['AppImage', '.deb'],
    href: null,
    status: 'coming-soon',
  },
  {
    id: 'android',
    name: 'Android',
    os: 'APK · AAB',
    icon: PiAndroidLogo,
    formats: ['.apk'],
    href: null,
    status: 'coming-soon',
    note: 'Tauri Android project scaffolded under packages/apps/desktop/tauri/src-tauri/gen.',
  },
  {
    id: 'ios',
    name: 'iOS',
    os: 'iPhone · iPad',
    icon: PiDeviceMobile,
    formats: ['App Store'],
    href: null,
    status: 'coming-soon',
    note: 'Tauri iOS project scaffolded under packages/apps/desktop/tauri/src-tauri/gen.',
  },
];
