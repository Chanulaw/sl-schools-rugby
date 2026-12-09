# SL Schools Rugby — starter site

A React site for Sri Lankan school rugby: Division A/B standings, live match
scores with an admin page, and a news section. None of the content is
hardcoded into the pages — it's stored separately and read in, so editing it
(from the admin page) changes what visitors see without touching any code.

---

## 1. React in plain terms

You don't need to know all of React to use this project, but here's the
5-minute version.

- **Everything is a "component."** A component is just a JavaScript function
  that returns some HTML-like markup (called **JSX**). `src/pages/Home.jsx`
  is a component. `src/components/Navbar.jsx` is a component. A page is
  usually built by combining smaller components.

- **Data that can change lives in `useState`.** Example from `Admin.jsx`:
  ```jsx
  const [value, setValue] = useState('')
  ```
  `value` is the current data, `setValue` is the only way to change it, and
  whenever you call `setValue(...)`, React automatically re-renders that
  component with the new value. You never manually update the page's HTML.

- **`props` pass data into a component**, like function arguments:
  ```jsx
  <MatchCard match={someMatchObject} />
  ```
  Inside `MatchCard.jsx`, that arrives as `{ match }` and the component
  displays it.

- **A "hook"** is any function starting with `use...` (`useState`,
  `useEffect`, or the custom `useLiveData` in this project). They're how
  components tap into data, side effects, or the browser.

- **Files ending in `.jsx`** mix JavaScript and HTML-looking markup in one
  file — that's normal for React, not a mistake.

That's genuinely most of what you need to read and tweak this codebase.

---

## 2. How the "not hardcoded" part works

Real production sites store data in a database and fetch it over the
network. Setting up a full backend is a separate project on its own, so
this starter uses a lightweight stand-in that still behaves correctly:

- All data (teams, matches, news) lives in the browser's `localStorage`,
  managed entirely through **one file: `src/lib/store.js`**.
- Every page reads through `getTeams()`, `getMatches()`, `getNews()`.
- The admin page writes through `saveTeams()`, `saveMatches()`, `saveNews()`.
- A small custom hook (`useLiveData`) makes every page automatically
  refresh the instant the admin saves something — that's the "live" feel,
  no page reload needed.

**The honest limitation:** localStorage is per-browser. If you update a
score from your laptop, someone visiting on their phone won't see it,
because it's not shared anywhere. That's fine for building and testing the
whole site now. When you're ready to make it a real public site where
everyone sees the same live scores, you only need to change the *inside* of
`store.js` to talk to a real backend instead of `localStorage` — nothing
in the pages needs to change, since they only ever call `getTeams()` /
`saveTeams()` etc. Good, beginner-friendly options at that point:
[Supabase](https://supabase.com) or [Firebase](https://firebase.google.com)
(both have free tiers and handle the database + the "save data" part for you).

---

## 3. Project structure

```
src/
  main.jsx           entry point, sets up routing
  App.jsx            defines the pages/URLs (routes)
  index.css          Tailwind + a couple of small custom animations
  lib/
    store.js         all data reading/writing goes through here
    useLiveData.js   hook that keeps pages in sync with the data
  components/
    Navbar.jsx
    Footer.jsx
    MatchCard.jsx    the scoreboard card used on Home and Matches
  pages/
    Home.jsx
    Teams.jsx        Division A / B standings tables
    Matches.jsx       live / upcoming / finished matches
    News.jsx
    Admin.jsx        password-gated page to edit everything above
```

## 4. Running it

You need [Node.js](https://nodejs.org) installed (any recent LTS version).

```bash
npm install       # installs React, Tailwind, etc. (do this once)
npm run dev       # starts the site at http://localhost:5173
```

Open the printed URL in your browser. Go to **/admin**, log in with the
demo password shown on that page (`rugby2026`), and try changing a score —
switch to the Matches tab and it updates instantly.

To build the final files for hosting somewhere:
```bash
npm run build     # outputs a ready-to-deploy site into /dist
```
`/dist` can then be deployed to Vercel, Netlify, or GitHub Pages for free.

## 5. Where to go from here

- Swap the demo admin password for real login (Supabase Auth is a simple option).
- Move `store.js` from localStorage to Supabase/Firebase so scores update for every visitor.
- Add more fields to teams/matches (player of the match, tries scored, etc.) — just add the field in `store.js`'s seed data and in the Admin editor form; the rest of the page components will pick it up automatically wherever you display it.
