# AI Implementation by Amreteck Website

A multi-page static website for **AI Implementation by Amreteck LLC** (AI process automation and AI talent supply). It is meant to replace the current one-page GoDaddy Website Builder site at www.aiimplementationbyamreteck.com.

The site uses plain HTML and CSS. It has no JavaScript, framework or build step. Its styles are copied from the Amreteck LLC site in `../amreteck/` with a different color scheme.

## Pages

| File | Page | Contents |
|---|---|---|
| `index.html` | Home | Hero with industries, two-service teaser, 4-step process preview, values (Quality First, Expert Care, Real Results), AI Validation Drafting Agent example, call to action |
| `services.html` | Services | AI Process Automation (`#automation`), industry examples (`#industries`), AI Talent & Manpower Supply (`#talent`), pharma example (`#validation-agent`) |
| `how-it-works.html` | How It Works | 5-step engagement process, deliverables, the 30–40% target, FAQ |
| `about.html` | About | Story, mission, values, founder bio, location and industries |
| `careers.html` | Careers | Roles sought, contract vs. direct hire, talent pool form, Recruitment email |
| `contact.html` | Contact | Both emails, phone, address, and an inquiry form with a message field |
| `privacy.html` | Privacy | Sample privacy policy covering the contact and careers forms |
| `styles.css` | — | Shared styles. Change the colors in the `:root` variables at the top |
| `favicon.svg`, `robots.txt`, `sitemap.xml` | — | Tab icon and search-engine files |

Every page has the same header and footer. When you add a page, copy the header and footer from an existing page, move `class="active" aria-current="page"` to that page's own nav link, and add the page to `sitemap.xml`.

## Before publishing: fill in placeholders

Text you need to replace or confirm is marked with a yellow **[PLACEHOLDER]** tag, using `<span class="ph">`. To list every one, run this from this folder:

```powershell
Select-String -Path *.html -Pattern "PLACEHOLDER"
```

After you replace the text, delete its `<span class="ph">…</span>` tag. The main items are:

- The 30–40% time-savings figure: confirm it, and add a client example if you can (`index.html`, `services.html`, `how-it-works.html`)
- Industry examples and the roles you place (`services.html`, `careers.html`)
- Company story, the relationship to Amreteck LLC, mission, founder name, bio and quote, and service area (`about.html`)
- Data-handling description and typical project timelines (`how-it-works.html`)
- Privacy policy text and date. Have it reviewed (`privacy.html`)

## Links to Amreteck LLC

The home and services pages link to https://www.amreteck.com for the AI Validation Drafting Agent. Once the new Amreteck LLC site (`../amreteck/`) is live, change those links to `https://www.amreteck.com/ai-agent.html`.

## Running it locally

Open `index.html` in a browser. Nothing needs to be installed.

To serve the site over HTTP instead, run this from this folder (needs Node.js):

```powershell
npx http-server -p 8001
```

## Known limitations

- **The contact and careers forms do not send anything yet.** They use `action="#"`. Before you switch the domain, point them at a form service such as Formspree, or at a backend. The current GoDaddy form does work, so switching without a form backend would lose incoming leads.
- The careers form has no file upload. Candidates are asked to email their resume to Recruitment@aiimplementationbyamreteck.com.
- The copy contains no real stats, clients or testimonials. Add real ones only when you can verify them.
- There is no analytics. If you add it, update the Cookies section of the privacy policy.

## Deployment

Any static host works, such as Vercel, Netlify, GitHub Pages or Cloudflare Pages. Upload the contents of this folder. To serve it at www.aiimplementationbyamreteck.com, add the domain in the host's dashboard. Then update the DNS records at GoDaddy, using the records the host gives you. This takes the site off GoDaddy Website Builder. Keep the GoDaddy email (MX) records as they are so the @aiimplementationbyamreteck.com addresses keep working.

## License

© 2026 AI Implementation by Amreteck LLC. All rights reserved.
