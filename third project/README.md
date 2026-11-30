# Summit Consulting Website

A one-page website for **Summit Consulting**, a fictional business consulting firm that helps small and mid-sized businesses with strategy, operations and growth.

It is built with plain HTML and CSS. There is no JavaScript, framework or build step.

## Project structure

```
third project/
├── index.html   # Page markup and all site content
├── styles.css   # Styles, color variables and responsive layout
└── README.md
```

## Page sections

The page scrolls smoothly between these sections, which the header links to:

| Section | Anchor | Contents |
|---|---|---|
| Hero | (top) | Headline, short pitch and buttons to book a call or see services |
| Stats | (none) | Four key numbers: years of experience, clients served, cost reduction, satisfaction |
| Services | `#services` | Six service cards: Business Strategy, Operations Improvement, Financial Advisory, Digital Transformation, Leadership Coaching, Growth & Marketing |
| About | `#about` | Company story, a checklist of values and a team quote |
| Process | `#process` | Four steps: Discover, Diagnose, Design, Deliver |
| Testimonials | `#testimonials` | Two client quotes |
| Contact | `#contact` | Contact details and an inquiry form (name, email, service, message) |
| Footer | (none) | Copyright and quick links |

## Running it locally

Open `index.html` in any web browser. Nothing needs to be installed.

To serve it over HTTP instead, run this from the project folder (needs Python):

```powershell
python -m http.server 8000
```

Then go to <http://localhost:8000>.

## Customizing

### Colors and theme

Colors, corner radius and shadow are CSS variables at the top of `styles.css`:

```css
:root {
  --navy: #0f2a44;        /* headings, header, dark sections */
  --navy-light: #1d4268;
  --accent: #e0a526;      /* buttons and highlights */
  --accent-dark: #c48b12;
  --text: #2b3440;
  --muted: #5f6b7a;
  --bg: #ffffff;
  --bg-alt: #f4f6f9;      /* alternating section background */
  --border: #e1e6ec;
  --radius: 10px;
  --shadow: 0 6px 20px rgba(15, 42, 68, 0.08);
}
```

Change these values to re-theme the whole site.

### Content

All text is in `index.html`. Each section starts with an HTML comment (for example `<!-- Services -->`), so it is easy to find. To add a service, copy one `<article class="card">` block in the Services section. If you add one, also add it to the **Service of interest** dropdown in the contact form.

### Responsive layout

The layout adapts to smaller screens at two breakpoints in `styles.css`:

- **900px**: multi-column grids use fewer columns
- **640px**: single-column mobile layout

## Known limitations

- **The contact form does not send anything.** It uses `action="#"`, so submitting it only reloads the page. To make it work, point it at a form service (such as Formspree or Netlify Forms) or at your own backend.
- **The contact details are placeholders**: `hello@summitconsulting.example` and `(555) 123-4567`.
- **Stats and testimonials are sample content.** Replace them with real figures and quotes before publishing.
- **There are no images.** Service icons are Unicode symbols, which keeps the page lightweight.

## Deployment

The site is static, so any static host works: GitHub Pages, Netlify, Vercel, or any web server. Upload `index.html` and `styles.css` to the same folder.

## License

© 2026 Summit Consulting. All rights reserved.
