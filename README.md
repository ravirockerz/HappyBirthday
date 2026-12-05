# HappyBirthday

A light-pink interactive birthday surprise with a password-unlocked, encrypted personal-data payload. The name, photo captions/images, and letter are loaded only after decryption in the visitor's browser.

## Set up the private data locally

You need Node.js 18 or later.

1. Copy `birthday-data.example.json` to `birthday-data.json` (the real data file is ignored by Git).
2. Put your photos in a local `private-photos/` folder and update the image paths, captions, name, letter, and signature in `birthday-data.json`. Local photos are embedded into the encrypted payload by the encryption script. You can also use remote `https://` image URLs; note that those images are not private if their URLs are public.
3. Run `node encrypt.mjs`. Choose a unique password with at least 12 characters (a longer passphrase is better). The script creates `birthday-data.enc`.
4. Commit/publish `birthday-data.enc` with the website, but never commit `birthday-data.json`, your private photos, or share the password. Keep a private backup of the plaintext file and password.
5. Run a local HTTP server from the project directory, for example `python3 -m http.server 8000`, then open `http://localhost:8000`. `file://` won't work because the browser fetches the encrypted payload.
6. Enter the password in the opening screen to reveal the surprise.

The encrypted payload uses AES-256-GCM with a random salt and IV and PBKDF2-SHA-256 key derivation. The password is not stored in the repository or webpage source. A weak password can still be guessed offline, so use a strong, unique passphrase.

## Personalization

All personal fields are in your local `birthday-data.json`. The public `birthday-data.example.json` is only a template. The four balloons reveal **YOU → ARE → VERY → SPECIAL** in order.

## GitHub Pages

After creating `birthday-data.enc` locally, commit it along with the site. In **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`. The ciphertext file must be present in the published site for the page to unlock.

## Privacy notes

This is client-side encryption, not a way to make public web hosting equivalent to a private vault. Anyone with the ciphertext can try password guesses offline; use a strong passphrase and share it separately with the recipient. The web page also downloads and decrypts the personal data on the recipient's device after they enter the password. Do not put the password in the source code, the encrypted file, or a public message. Local photos are embedded in ciphertext; remote photos are not encrypted, and a public remote image URL remains accessible to anyone who knows it.
