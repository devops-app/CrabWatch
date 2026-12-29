/**
 * Store listing URLs for the CrabWatch mobile app.
 *
 * The Google Play URL defaults to the listing for the Android package
 * in `mobile/app.json` (`com.dsigncodehub.crabwatch`) — Play is live.
 * The App Store URL has no default: iOS is still under review, so the
 * App Store badge stays hidden until `NEXT_PUBLIC_APP_STORE_URL` is set
 * to the approved listing (App Store Connect app id `6819166470` in
 * `mobile/eas.json`). Override the Play URL with
 * `NEXT_PUBLIC_GOOGLE_PLAY_URL` if the listing moves.
 *
 * A store is only shown when its URL is set; set an env var to an empty
 * string to hide that badge instead of linking to a not-yet-published
 * listing.
 */

export const GOOGLE_PLAY_PACKAGE_ID = 'com.dsigncodehub.crabwatch'

export const GOOGLE_PLAY_URL =
  process.env.NEXT_PUBLIC_GOOGLE_PLAY_URL ??
  `https://play.google.com/store/apps/details?id=${GOOGLE_PLAY_PACKAGE_ID}`

// No default: iOS is under review. Set NEXT_PUBLIC_APP_STORE_URL once approved.
export const APP_STORE_URL = process.env.NEXT_PUBLIC_APP_STORE_URL ?? ''

export interface StoreLink {
  id: 'googlePlay' | 'appStore'
  url: string
}

/** Stores with a configured URL, in display order. */
export function getStoreLinks(): StoreLink[] {
  const links: StoreLink[] = []
  if (GOOGLE_PLAY_URL) links.push({ id: 'googlePlay', url: GOOGLE_PLAY_URL })
  if (APP_STORE_URL) links.push({ id: 'appStore', url: APP_STORE_URL })
  return links
}
