# Amreteck LLC Website

A multi-page static website for **Amreteck LLC**, a pharmaceutical consulting firm. It is meant to replace the current one-page GoDaddy Website Builder site at www.amreteck.com.

The site uses plain HTML and CSS. It has no JavaScript, framework or build step. Its styles come from the Summit Consulting template in the parent folder.

## Pages

| File | Page | Contents |
|---|---|---|
| `index.html` | Home | Hero with tagline, 3-service teaser (CQV first), "Why Amreteck" section, contact call to action |
| `services.html` | Services | Featured CQV section (`#cqv`), ASTM E2500 approach with its 5-stage lifecycle (`#astm-e2500`), six other service cards (each has an anchor, such as `#regulatory`) and a 4-step engagement process |
| `ai-agent.html` | AI Agent | Amreteck's AI Validation Drafting Agent: documents it drafts, how it works (AI drafts, experts approve), benefits, GxP safeguards, ways to engage, FAQ and demo request |
| `about.html` | About | Story, mission, values, founder bio, industries served |
| `contact.html` | Contact | Contact details and an inquiry form (name, email, company, service, message) |
| `privacy.html` | Privacy | Sample privacy policy, linked from the footer and the form |
| `styles.css` | — | Shared styles. Change the colors in the `:root` variables at the top |

Every page has the same header and footer. When you add a page, copy the header and footer from an existing page. Then move `class="active" aria-current="page"` to that page's own nav link.

## Before publishing: fill in placeholders

Text you need to replace or confirm is marked with a yellow **[PLACEHOLDER]** tag, using `<span class="ph">`. To list every one, run this from this folder:

```powershell
Select-String -Path *.html -Pattern "PLACEHOLDER"
```

After you replace the text, delete its `<span class="ph">…</span>` tag. The main items are:

- Founder name, bio and credentials, and the founder quote (`index.html`, `about.html`)
- Company story and mission (`about.html`)
- Service list and descriptions: confirm they match what Amreteck offers (`services.html`)
- CQV deliverables and the systems you qualify, and check that the ASTM E2500 wording matches how you describe your approach (`services.html`)
- AI agent: product name, supported document types, data-handling details, offerings and pricing, and any time-savings figures you can verify (`ai-agent.html`)
- Email, phone, location and hours (`contact.html`, `privacy.html`)
- Privacy policy text and date. Have it reviewed (`privacy.html`)

## Running it locally

Open `index.html` in a browser. Nothing needs to be installed.

To serve the site over HTTP instead, run this from this folder (needs Node.js):

```powershell
npx http-server -p 8000
```

## Known limitations

- **The contact form does not send anything yet.** It uses `action="#"`. Before you switch the domain, point it at a form service such as Formspree, or at a backend. The current GoDaddy form does work, so switching without a form backend would lose incoming leads.
- **Most copy is drafted placeholder text.** It contains no real stats, clients or testimonials. Add real ones only when you can verify them.
- There is no sitemap, structured data, favicon or analytics yet.

## Deployment

Any static host works, such as Vercel, Netlify, GitHub Pages or Cloudflare Pages. Upload the contents of this folder. To serve it at www.amreteck.com, add the domain in the host's dashboard. Then update the DNS records at GoDaddy, using the records the host gives you. This takes the site off GoDaddy Website Builder.

## License

© 2026 Amreteck LLC. All rights reserved.
