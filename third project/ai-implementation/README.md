# AI Implementation by Amreteck Website

A multi-page static website for **AI Implementation by Amreteck LLC** (AI process automation and AI talent supply). It is meant to replace the current one-page GoDaddy Website Builder site at www.aiimplementationbyamreteck.com.

The site uses plain HTML and CSS. It has no JavaScript, framework or build step. Its styles are copied from the Amreteck LLC site in `../amreteck/` with a different color scheme.

## Pages

| File | Page | Contents |
|---|---|---|
| `index.html` | Home | Hero with industries, two-service teaser, 4-step process preview, values (Quality First, Expert Care, Real Results), AI Validation Drafting Agent example, call to action |
| `services.html` | Services | AI Process Automation (`#automation`), industry examples (`#industries`), AI Talent & Manpower Supply (`#talent`), pharma example (`#validation-agent`) |
| `how-it-works.html` | How It Works | 5-step engagement process, deliverables, the 15–40% efficiency target, FAQ |
| `about.html` | About | Story, mission, values, founder bio, location and industries |
| `ai-agent.html` | AI Agent | AI Validation Drafting Agent page (from the Amreteck LLC site, in this site's style) |
| `careers.html` | Careers | Roles sought, contract vs. direct hire, talent pool form, Recruitment email |
| `contact.html` | Contact | Both emails, phone, address, and an inquiry form with a message field |
| `thanks.html` | Thank you | Page shown after a form is sent |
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

- The 15–40% efficiency figure (based on the AI agent workflow): add a client example once you can verify it (`index.html`, `services.html`, `how-it-works.html`)
- Industry examples and the roles you place (`services.html`, `careers.html`)
- Company story, the relationship to Amreteck LLC, mission, founder name, bio and quote, and service area (`about.html`)
- Data-handling description and typical project timelines (`how-it-works.html`)
- Privacy policy text and date. Have it reviewed (`privacy.html`)

## Links to Amreteck LLC

The Amreteck LLC pharmaceutical consulting site is included in the `amreteck/` subfolder and served at https://www.aiimplementationbyamreteck.com/amreteck/. The AI Agent menu and footer link go to this site's own `ai-agent.html`, which is built from `amreteck/ai-agent.html` in this site's style, and each Amreteck page links back here with an "AI Implementation" footer link. The `amreteck/` pages are copied from the `Amreteck/amreteck-site` repo (and `../amreteck/`); when you change them there, copy them here too. The Amreteck contact form still uses `action="#"` and does not send yet.

amreteck.com and www.amreteck.com reach these pages through GoDaddy forwarding: amreteck.com forwards (301) to https://www.aiimplementationbyamreteck.com/amreteck/, and a CNAME `www` → `@` makes www.amreteck.com follow the same forward. The amreteck.com MX (Outlook) records are unchanged.

## Running it locally

Open `index.html` in a browser. Nothing needs to be installed.

To serve the site over HTTP instead, run this from this folder (needs Node.js):

```powershell
npx http-server -p 8001
```

## Forms

Both forms post to [FormSubmit](https://formsubmit.co), which needs no account and emails each submission:

| Form | Sent to | Subject |
|---|---|---|
| `contact.html` | contact@aiimplementationbyamreteck.com | New website inquiry |
| `careers.html` | Recruitment@aiimplementationbyamreteck.com | New talent pool application |

After sending, visitors land on `thanks.html`. A hidden `_honey` field filters simple spam bots, and FormSubmit shows a CAPTCHA step.

**One-time activation:** the first submission to each address triggers an activation email from FormSubmit to that address. Click the link in it, or messages won't be delivered. FormSubmit then shows a random alias for the address; you can replace the email in the form's `action` with that alias to keep the address out of the page source.

## Known limitations

- The careers form has no file upload. Candidates are asked to email their resume to Recruitment@aiimplementationbyamreteck.com.
- The copy contains no real stats, clients or testimonials. Add real ones only when you can verify them.
- There is no analytics. If you add it, update the Cookies section of the privacy policy.

## Deployment

The site is hosted on GitHub Pages from the separate repo [Amreteck/aiimplementationbyamreteck-site](https://github.com/Amreteck/aiimplementationbyamreteck-site) and served at https://www.aiimplementationbyamreteck.com. To publish a change, copy this folder's files into that repo and push to `main`. GitHub republishes within a minute or two.

GoDaddy DNS for the domain: CNAME `www` → `amreteck.github.io`, and four A records for `@` → 185.199.108.153, 185.199.109.153, 185.199.110.153 and 185.199.111.153. Leave the MX and email CNAME records (autodiscover, email, lyncdiscover, msoid) as they are.

## License

© 2026 AI Implementation by Amreteck LLC. All rights reserved.
