/** Project facts shown in Settings → About. */
export const REPO_URL = 'https://github.com/ivo-hr/petalli';

/** From package.json at build time (see vite.config.ts). */
export const APP_VERSION: string = __APP_VERSION__;

/** Each release gets a name ("releaseName" in package.json), shown next to the version. */
export const RELEASE_NAME: string = __APP_RELEASE_NAME__;

/** As shown in About, e.g. "0.2.9 - arròs". */
export const VERSION_LABEL = RELEASE_NAME ? `${APP_VERSION} - ${RELEASE_NAME}` : APP_VERSION;

/** Shown in About; the license keeps the legal name. */
export const AUTHOR = 'ivo-hr 🐻';

/** The dedication, shown as written in every language. */
export const DEDICATION = 'Para tí, R 💕';
