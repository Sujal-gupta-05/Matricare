# MatriCare frontend

Server-rendered EJS pages styled with Bootstrap 5.3 (CDN) plus a small set of MatriCare files.
No build step, no frontend framework. Page scripts are ES modules.

## Where things live

| Path | Purpose |
|---|---|
| `public/tokens.css` | Design tokens only: colours, radius, type scale. Change the look here. |
| `public/base.css` | Maps the tokens onto Bootstrap (buttons, forms, tabs, tables, modals) and defines shared bits (`.meter`, `.page-title`). |
| `public/app.css` | The signed-in shell (sidebar + topbar) and components used by dashboard pages (`.stat-strip`, `.avatar`, `.empty-state`). |
| `public/<page>.css` | Small page-specific styles (`chat.css`, `history.css`, `nutrition.css`, `profile.css`, `auth.css`). |
| `public/<page>.js` | Behaviour for one page. Loaded with `<script type="module">`. |
| `public/dom.js`, `authForm.js` | Small helpers shared by page scripts. |
| `public/nutritionData.js`, `yogaData.js` | Content for the nutrition and yoga pages (plain data, no logic). |
| `views/*.ejs` | One file per page. |
| `views/includes/*.ejs` | Shared partials (see below). |

## Page recipe

```ejs
<head><%- include("includes/head", { title: "MatriCare — Example", styles: ["/app.css"] }) %></head>
<body class="app">
  <%- include("includes/appNav", { active: "alerts" }) %>   <!-- sidebar + topbar -->
  <main class="app-main">
    <%- include("includes/pageHeader", { title: "Example", sub: "One line of context." }) %>
    ...content...
  </main>
  <%- include("includes/appScripts") %>                    <!-- Bootstrap JS + shell.js -->
  <script type="module" src="/example.js"></script>
</body>
```

`active` is the key of the current sidebar item (see the lists in `includes/appNav.ejs`).
Public pages (login, signup, landing, error) skip `appNav` and `body.app`.

## Shared partials

`head`, `appNav` (sidebar + topbar), `appScripts`, `bootstrapJs`, `pageHeader`, `brand`, `icon`,
`statusBadge`, `statStrip`, `flash`, `formField`, `profileView`, `completionMeter`,
`motherTable`, `assessmentHistory`, `chatPanel`, `sources`, `adminTopbar`, `adminAshaTable`.

## Conventions

- No inline `style`, `on*` handlers, `<style>` or inline `<script>`. Use classes and `addEventListener`.
- Colour carries meaning: rose = brand and primary actions; green / amber / red / blue = status only
  (use `statusBadge`, or Bootstrap's `text-success`, `alert-warning`, ...).
- Prefer Bootstrap classes; add custom CSS only for what Bootstrap can't do, using the tokens.
- One icon family: outline SVGs from `includes/icon.ejs`. No emoji.
- Server data reaches JS through `data-*` attributes, never through inline scripts.
- Element ids and form field names are part of the contract with the controllers and `public/*.js`;
  search the whole project before renaming one.
