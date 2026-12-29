import { APP_STORE_URL, GOOGLE_PLAY_URL, getStoreLinks } from '../storeLinks'

describe('storeLinks', () => {
  it('defaults to the Play listing for the app package id', () => {
    expect(GOOGLE_PLAY_URL).toBe(
      'https://play.google.com/store/apps/details?id=com.dsigncodehub.crabwatch',
    )
  })

  it('hides the App Store badge until NEXT_PUBLIC_APP_STORE_URL is set (iOS under review)', () => {
    expect(APP_STORE_URL).toBe('')
  })

  it('returns only Google Play while iOS is under review', () => {
    expect(getStoreLinks()).toEqual([{ id: 'googlePlay', url: GOOGLE_PLAY_URL }])
  })
})
