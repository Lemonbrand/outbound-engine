# Outbound Engine

**Part of the [LemonBrand Build Challenges](https://lemonbrand.io) — tools you build, tools you own.**

A local outbound email tool for podcast guest outreach. Manages contacts, templates, and AI-powered email generation — all running on your machine. No SaaS. No subscriptions.

![Outbound Engine Screenshot](./screenshot.png)

## The Problem

You want to book guests for your podcast. You open Gmail and stare at a blank compose window. You write something that sounds like every other cold email. You get ignored.

The real problem isn't your writing — it's that your email *looks* like AI wrote it. High-profile guests get dozens of polished, 3-paragraph ChatGPT emails starting with "I hope this email finds you well" every week. They ignore all of them.

This tool fixes that. It uses an **"Anti-AI" aesthetic** — raw, lowercase, no polish — to generate emails that look like a human typed them on their phone because they were genuinely excited about the guest's work.

## What It Does

- **Contact Management** — Store guest details, notes, custom fields for personalization
- **Template System** — Three-touchpoint email sequence (The Fan, The Value Add, The Hail Mary)
- **AI Generation** — Uses Claude Code CLI to personalize emails following the anti-AI strategy
- **Template Preview** — Merge variables into templates before generating
- **Draft History** — Track every email generated or drafted with timestamps
- **Optional SMTP** — Send emails directly, or just copy/paste from the UI
- **Matrix UI** — Because outreach should feel like hacking, not filing taxes

## Quick Start

```bash
# Clone it
git clone https://github.com/lemonbrand/outbound-engine.git
cd outbound-engine

# Install dependencies
npm install

# Run it
npm start
```

Open [http://localhost:3000](http://localhost:3000). That's it.

### Optional: AI-Powered Generation

If you have [Claude Code CLI](https://docs.anthropic.com/en/docs/claude-code) installed, the "Generate" button will use Claude to personalize your templates. Without it, the tool falls back to simple template merging — still useful, just not AI-personalized.

### Optional: SMTP Sending

Copy `.env.example` to `.env` and fill in your SMTP credentials to send emails directly from the tool. Leave them empty to use draft-only mode.

## How It Works

**Four tabs. No complexity.**

### 1. Contacts
Add the people you want to reach out to. Each contact has:
- Name, email, company, role
- Tags for filtering
- Notes (your research about them)
- Custom fields — these map directly to `{{template_variables}}`

### 2. Templates
Pre-built three-touchpoint outreach sequence based on the anti-AI strategy:

| Touchpoint | Name | When | Goal |
|---|---|---|---|
| 1 | The Fan | Day 0 | Prove you know them + low friction ask |
| 2 | The Value Add | Day 3-4 | Show you're looking for a convo, not a booking |
| 3 | The Hail Mary | Day 8-10 | Remove guilt, leave door open |

Templates use `{{variable}}` syntax that maps to contact fields and custom fields.

### 3. Compose
Pick a contact + template, preview the merge, then either:
- **Generate** — Claude CLI personalizes it using the outreach strategy
- **Save Draft** — Manual edit and save to history

### 4. History
Every generated or drafted email is saved with timestamps and status tracking. Review, copy, or delete past emails.

## Project Structure

```
outbound-engine/
├── server.js              # Express API + Claude CLI integration
├── public/
│   └── index.html         # Full UI (vanilla HTML/CSS/JS)
├── data/                   # JSON file storage (gitignored)
│   ├── contacts.json      # Your contact list
│   ├── templates.json     # Email templates
│   └── history.json       # Generated/drafted emails
├── .claude/
│   └── outbound-strategy.md  # The anti-AI email writing guide
├── .env.example           # SMTP config template
└── package.json
```

## Tech Stack

- **Node.js + Express** — Lightweight API server
- **Vanilla HTML/CSS/JS** — No frontend framework, no build step
- **Claude Code CLI** — AI email personalization (optional)
- **Nodemailer** — SMTP email sending (optional)
- **JSON files** — Local data storage, no database needed

## Customization

### Add your own templates

Edit `data/templates.json` or use the UI to create new templates. Use `{{variable_name}}` for any field you want merged from contacts:

```json
{
  "name": "My Custom Template",
  "subject": "{{topic}} — thought of you",
  "body": "hey {{first_name}},\n\njust saw your post about {{topic}}...\n\n-{{your_name}}"
}
```

### Change the outreach strategy

Edit `.claude/outbound-strategy.md` — this is the prompt context Claude uses when generating emails. Change the tone, rules, or sequence to match your style.

### Add custom fields to contacts

Custom fields on contacts map directly to template variables. If your template uses `{{podcast_name}}`, add a `podcast_name` custom field to your contact.

### Change the port

Set `PORT` in `.env`:

```
PORT=8080
```

## The Anti-AI Strategy

The built-in strategy guide (`.claude/outbound-strategy.md`) follows three principles:

1. **Raw** — Lowercase, no HTML, stream of consciousness. Kill the polish.
2. **Real** — Reference specific details that prove you consumed their content.
3. **Relevant** — Make it about *them*, not about you.

The goal: your email should fail the "Did AI write this?" test. If ChatGPT isn't sure, rewrite it messier.

## Why This Exists

This is one of 28 build challenges from [LemonBrand](https://lemonbrand.io). The idea: entrepreneurs and builders shouldn't need to pay monthly subscriptions for simple tools.

Build it once. Own it forever.

## Related Build Challenges

- [**Pricing Calculator**](https://github.com/lemonbrand/pricing-calc) — Dead-simple pricing for freelancers and consultants
- **Proposal Generator** — Turn a conversation into a formal proposal
- **Invoice Generator** — Create and track invoices
- **Contract Builder** — Standard agreements with custom terms

See all challenges at [lemonbrand.io](https://lemonbrand.io).

## License

MIT — do whatever you want with it.

---

**Built with [Claude Code](https://claude.ai/code)** as part of a 30-minute build challenge.
