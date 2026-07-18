# Secure Registration Form

Open `index.html` to use the responsive dark glassmorphism registration form. With no configuration, it works in local demo mode and checks duplicates against the current browser’s storage.

## Google Sheets + Drive setup

1. Create a Google Sheet and open **Extensions → Apps Script**.
2. Paste `Code.gs`, change `DRIVE_FOLDER_ID` to the ID of your Google Drive folder, and save.
3. Deploy it as a **Web app** with access set to the people who will submit the form (for public forms, “Anyone”).
4. Copy the deployment URL into `googleAppsScriptUrl` in `config.js`.

The sheet receives timestamp, name, mobile, Aadhaar, email, PIN and photo URL. This demo should not be used for real Aadhaar collection without appropriate security, consent and legal/UIDAI compliance controls.
