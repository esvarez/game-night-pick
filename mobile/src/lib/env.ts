/**
 * Build-time configuration from `EXPO_PUBLIC_*` variables, which Expo inlines
 * into the bundle. See `mobile/.env.example`.
 */
export const env = {
  /** Base URL of the BGG proxy; `null` until it's deployed and set. */
  apiUrl:
    (process.env.EXPO_PUBLIC_API_URL as string | undefined)?.trim().replace(/\/+$/, '') || null,
};
