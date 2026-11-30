# TODO

1. **Remove `mocks/portal.ts` and switch remaining consumers to Drizzle queries**
   All 8 exports in `mocks/portal.ts` (`departments`, `schoolSessions`, `roster`, `projects`, `opportunities`, `events`, `posts`, `goodwill`) have populated tables in the database (`department`, `school_session`, `person`, `project`, `opportunity`, `event`, `post`, `goodwill_message`). Migrate the remaining mock-backed procedures in `server/routers.ts` and `app/sitemap.ts` to query the database, then delete `mocks/portal.ts`.

2. **Mobile theme switcher and light mode default**
   When not signed in on mobile, there is currently no way to change the theme. Add a theme switcher accessible to signed-out mobile users, and set the default theme to light mode so the app does not follow system preferences unless the user explicitly switches to dark mode.
