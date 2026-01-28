# Contributing

This is an open source project from LemonBrand. We welcome contributions.

## The Philosophy

This tool exists to help podcasters and creators book better guests. Keep it simple. Keep it useful.

**What we want:**
- Bug fixes
- Performance improvements
- Better template variable handling
- New outreach strategies or touchpoint ideas
- Better accessibility
- Documentation improvements

**What we don't want:**
- Scope creep (this is an outreach tool, not a CRM or email marketing platform)
- Dependencies we don't need
- Features that require a database
- Anything that makes the tool harder to understand

## How to Contribute

### Found a bug?

1. Check if it's already reported in [Issues](https://github.com/lemonbrand/outbound-engine/issues)
2. If not, open a new issue with:
   - What you expected
   - What happened
   - Steps to reproduce
   - Browser/OS if relevant

### Want to add something?

1. Open an issue first to discuss
2. Fork the repo
3. Create a branch (`git checkout -b fix/your-fix` or `git checkout -b feat/your-feature`)
4. Make your changes
5. Test it locally (`npm start`)
6. Submit a PR

### Code Style

- Plain JavaScript (no TypeScript, no build step)
- Keep it vanilla — no frontend frameworks
- If a function does one thing, that's perfect
- Server logic stays in `server.js` unless it gets unwieldy

### Commit Messages

Keep them short and descriptive:

```
fix: template merge not resolving custom fields
feat: add bulk generate for all contacts
docs: clarify SMTP setup instructions
```

## Running Locally

```bash
git clone https://github.com/lemonbrand/outbound-engine.git
cd outbound-engine
npm install
npm start
```

## Questions?

Open an issue or reach out at [lemonbrand.io](https://lemonbrand.io).

---

Thanks for helping make this tool better.
