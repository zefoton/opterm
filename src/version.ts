import versions from '../version.json';

export const APP_VERSIONS = versions;
export const APP_VERSION = versions.desktop;

let remoteAppVersion = versions.desktop;
let remoteTos = '';
let remotePrivacy = '';

export function getDynamicAppVersion(): string {
  return remoteAppVersion;
}

export function setDynamicAppConfig(version: string, tos?: string, privacy?: string) {
  if (version) remoteAppVersion = version;
  if (tos) remoteTos = tos;
  if (privacy) remotePrivacy = privacy;
}

export function getDynamicLegalDocs() {
  return {
    tos: remoteTos,
    privacy: remotePrivacy,
  };
}
