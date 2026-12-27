# Ruby website

Website for Ruby, a STEM learning app by Carthage Platforms.

Static HTML, CSS and JavaScript with no build step. Three.js r128 loads from cdnjs and the fonts load from Google Fonts.

| File | Contents |
|---|---|
| `index.html` | Page, styles and main script |
| `car3d.js`, `car.glb` | Interactive electric car |
| `ruby3d.js` | System unit and robot labs |
| `phone.js` | Phone lessons |
| `langs.js` | Programming language stories |
| `logos/` | Language and store logos, with licences |

The waitlist form sends the email and role to a Google Apps Script, which adds a row to a private Google Sheet. `WAITLIST_URL` in `index.html` holds the script's address. While it is empty, the form is a preview and stores nothing.

Credits are in `CREDITS.txt`.
