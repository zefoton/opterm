import { CloudUser, CloudTeam, RemoteAppConfig } from '../types';

export const DEFAULT_WEB_URL = 'http://localhost:4353';
const WEB_URL_STORAGE_KEY = 'opterm_remote_web_url';
const AUTH_USER_STORAGE_KEY = 'opterm_cloud_auth_user';

export class CloudSyncService {
  public static getRemoteWebUrl(): string {
    return localStorage.getItem(WEB_URL_STORAGE_KEY) || DEFAULT_WEB_URL;
  }

  public static setRemoteWebUrl(url: string): void {
    const cleanUrl = url.trim().replace(/\/+$/, '');
    localStorage.setItem(WEB_URL_STORAGE_KEY, cleanUrl);
  }

  public static getAuthUser(): CloudUser | null {
    try {
      const stored = localStorage.getItem(AUTH_USER_STORAGE_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }

  public static setAuthUser(user: CloudUser | null): void {
    if (user) {
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    }
  }

  /**
   * Fetch dynamic remote app configuration (Version, ToS, Privacy, Status) from web backend
   */
  public static async fetchAppConfig(): Promise<RemoteAppConfig | null> {
    const webUrl = this.getRemoteWebUrl();
    try {
      const res = await fetch(`${webUrl}/api/app-config`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      console.warn('[CloudSyncService] Failed to fetch app-config from', webUrl, e);
      return null;
    }
  }

  /**
   * Fetch teams and servers for authenticated user
   */
  public static async fetchUserTeams(token?: string): Promise<{
    user: CloudUser;
    teams: CloudTeam[];
    personal_servers: any[];
  } | null> {
    const currentToken = token || this.getAuthUser()?.token;
    if (!currentToken) return null;

    const webUrl = this.getRemoteWebUrl();
    try {
      const res = await fetch(`${webUrl}/api/teams?token=${encodeURIComponent(currentToken)}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        if (res.status === 401) {
          // Token expired or invalid
          this.setAuthUser(null);
        }
        return null;
      }
      const data = await res.json();
      return data;
    } catch (e) {
      console.warn('[CloudSyncService] Failed to fetch teams from', webUrl, e);
      return null;
    }
  }

  /**
   * Open system browser for SSO Login via BEZN ID / OpTerm Cloud
   */
  public static async openSsoLogin(clientCallback = 'opterm://auth/callback'): Promise<void> {
    const webUrl = this.getRemoteWebUrl();
    const loginUrl = `${webUrl}/auth/login?client_callback=${encodeURIComponent(clientCallback)}`;

    try {
      const { open } = await import('@tauri-apps/plugin-shell');
      await open(loginUrl);
    } catch {
      window.open(loginUrl, '_blank', 'noopener,noreferrer');
    }
  }

  /**
   * Open team in web portal
   */
  public static async openTeamWebPortal(teamId?: number): Promise<void> {
    const webUrl = this.getRemoteWebUrl();
    const targetUrl = teamId ? `${webUrl}/teams/${teamId}` : `${webUrl}/teams`;

    try {
      const { open } = await import('@tauri-apps/plugin-shell');
      await open(targetUrl);
    } catch {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    }
  }

  /**
   * Setup listener for Tauri deep link custom protocol (opterm://auth/callback?token=...)
   */
  public static async initDeepLinkListener(
    onSuccess: (user: CloudUser) => void
  ): Promise<() => void> {
    try {
      const { listen } = await import('@tauri-apps/api/event');
      const unlisten = await listen<string>('opterm-deep-link', async (event) => {
        const payload = event.payload;
        if (!payload || !payload.startsWith('opterm://auth/callback')) return;

        try {
          // Parse query params from deep link URL: opterm://auth/callback?token=...&user=...
          const rawUrl = payload.replace('opterm://auth/callback', 'http://localhost');
          const parsed = new URL(rawUrl);
          const token = parsed.searchParams.get('token');
          const name = parsed.searchParams.get('user') || 'BEZN User';
          const email = parsed.searchParams.get('email') || '';
          const role = (parsed.searchParams.get('role') as 'admin' | 'user') || 'user';
          const bezn_id = parsed.searchParams.get('bezn_id') || 'BEZN-SSO';

          if (token) {
            const user: CloudUser = {
              id: 1,
              name,
              email,
              role,
              bezn_id,
              token,
            };
            this.setAuthUser(user);
            onSuccess(user);
          }
        } catch (e) {
          console.error('[CloudSyncService] Error parsing deep link:', e);
        }
      });

      return unlisten;
    } catch (e) {
      console.warn('[CloudSyncService] Tauri event listener unavailable:', e);
      return () => {};
    }
  }
}
