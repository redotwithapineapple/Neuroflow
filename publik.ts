export const APP_SLUG = "neuroflow";
export const APP_VERSION = "1.0.0";
export const USES_AI = false;

const ORIGIN = "https://publikhq.com";
export const DEFAULT_BASE_URL = `${ORIGIN}/api/v1`;

export async function provisionInstall(appToken: string, installId: string) {
  return fetch(`${ORIGIN}/api/v1/installs`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      app_token: appToken,
      app_slug: APP_SLUG,
      app_version: APP_VERSION,
      os: "web",
      install_id: installId,
    }),
  });
}

export async function sendTelemetry(key: string, installId: string) {
  return fetch(`${ORIGIN}/api/v1/telemetry`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      v: 1,
      app: APP_SLUG,
      install_id: installId,
      event: "app_opened",
      app_version: APP_VERSION,
      os: "web",
    }),
  });
}
