# Email signature

The sun + signature mark (the mail server's "Dennis Berger" brand) as an email
signature, for Apple Mail (Mac, iPhone) and Bulwark webmail.

| File | What it is |
| --- | --- |
| `signature.html` | The signature. Paste/install this. Images are remote, from `https://dennisberger.me/sig/`. |
| `signature-{pink,black,white}.svg` | Masters for the three PNGs (generated, don't hand-edit). |
| `preview.html` | Local preview: clients that report light/dark vs everyone else, each in light and dark. |
| `../../public/sig/dennis-berger-{pink,black,white}-v1.png` | What recipients load. 640×170, shown at 214×57 (3x, sharp on Retina). |
| `../../scripts/build-email-signature.mjs` | Rebuilds the SVGs, PNGs and preview from `public/favicon.svg` + `Nav.astro`. |

## How it behaves

Three images, one shown at a time:

- **Pink** (`#e10074` ink, sun `#0075ff` / `#ff0091`) is the default, the
  one with inline `display:block`. It reads on white and on dark, so it is safe
  in clients that darken mail without telling CSS (Gmail's apps) and in
  clients that drop `<style>` (Gmail, classic Outlook, iOS-sent mail).
- **Black** ink shows under `@media (prefers-color-scheme: light)`, **white**
  ink (sun `#009bff` / `#ff4c9e`, links `#ff4c9e`) under `dark`. Only a client
  that evaluates the query can match either rule, and that client also knows
  when it is dark, so black never lands on a dark background. In practice:
  Apple Mail on Mac and iPhone, likely Bulwark and some Outlook versions.
- Outlook for Windows never sees black or white (they sit in an
  `<!--[if !mso]>` block).
- Links are `#f2008a`: about 4.1:1 on white and on Apple Mail's dark
  background, the best any pink manages on both (no colour reaches 4.5:1 on
  both). Apple Mail's compose window ignores the dark-mode link rule, so this
  is the colour most readers see in either mode.
- Name and links are live text; the images have alt text and link to
  dennisberger.me.

## Changing it

- **Text or links:** edit `signature.html`, run
  `node scripts/build-email-signature.mjs` to refresh the preview, reinstall.
- **The mark:** edit the source art (favicon / nav signature) or the colours in
  the script, **bump `VERSION`** (`v1` → `v2`), rebuild, update the two image
  URLs in `signature.html` (three of them), deploy, reinstall. Keep the old PNGs: mail already
  sent points at them, and `/sig/*` is cached for a year as immutable
  (`public/_headers`).

The images must be live on dennisberger.me before the signature is installed
anywhere, or the first messages go out with broken images.

## Apple Mail (Mac)

1. Mail › Settings › Signatures: select the account (or All Signatures), click
   **+**, name it "Dennis Berger", type anything as a placeholder.
2. Untick **Always match my default message font**.
3. Quit Mail (⌘Q).
4. Find the new file — newest `*.mailsignature` in one of:
   - iCloud Mail on: `~/Library/Mobile Documents/com~apple~mail/Data/V*/MailData/Signatures/`
   - otherwise: `~/Library/Mail/V*/MailData/Signatures/`

   ```bash
   ls -t ~/Library/Mobile\ Documents/com~apple~mail/Data/V*/MailData/Signatures/*.mailsignature ~/Library/Mail/V*/MailData/Signatures/*.mailsignature 2>/dev/null | head -3
   ```
5. Open it in a text editor. Keep the header lines at the top (`Content-Type`,
   `Message-Id`, `Mime-Version`, …) and the blank line after them; replace
   everything below with the contents of `signature.html`. Save.
6. Lock it so Mail doesn't rewrite it: Finder › Get Info › **Locked** (or
   `chflags uchg <file>`).
7. Open Mail, compose a message, pick the signature. The preview in Settings
   may show broken images; the compose window is what counts.
8. **Check the swap:** the signature ink should be black in light mode and
   white in dark mode. If it's pink, Mail dropped the `<style>` block — the
   pink image is designed to work alone, but tell Claude, because then only
   Bulwark-sent mail would carry the black/white version. Send yourself one
   and look at it in both modes.

To change it later: unlock (`chflags nouchg <file>`), edit, lock again.

## iPhone / iPad

iOS has no HTML signature field, but it keeps formatting you paste in.

1. On the Mac, send a message to yourself with the signature in it.
2. On the iPhone, open it, press and hold in the signature and select from the
   mark to the end of the links, Copy.
3. Settings › Apps › Mail › Signature (Per Account if needed), clear the field,
   paste.
4. Compose a test and send it to yourself. If the mark or link colours are
   missing, the paste came in plain: try again, selecting the whole signature.

iOS likely drops the `<style>` block when you paste, so iPhone-sent mail
probably carries the pink image only, even to Apple Mail readers. Check by
sending one to yourself from the phone.

## Bulwark webmail

1. Settings › Identities (or Signature) for dennis@berger.me.
2. Switch the signature editor to HTML/source mode, paste `signature.html`.
3. Save, compose a test, check light and dark themes. If Bulwark's sanitiser
   drops the `<style>` block, the pink image stays — fine.
