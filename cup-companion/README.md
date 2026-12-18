# Atelier Cup Companion

Scan the QR in **Atelier Settings → Cup collection → Create with AI → Connect to phone**. Keep the tablet on that screen while you use the phone to copy the prompt and send back your cup JSON. Review the 3D preview on the tablet and tap **Add & use cup** to save it. The phone and tablet both need an internet connection. [Hosted cup companion](https://cups.coffeeianism.com)

A link expires after 30 minutes. If yours expires while you use your AI, generate a new QR and reuse the JSON you downloaded. Several phones can open the same link. The first valid submission wins. Each tablet can also open its own independent session.

## Build the companion

The downloadable skin already points to the hosted service. These steps are for people running their own transfer service.

In this directory, with Node.js 24 or later installed, run the following.

```sh
npm ci
npm run build
```

The build produces `dist-namecheap/` with the React client, its written guide, and a standalone Node server using SQLite. Deploy the contents to a private cPanel application root. Choose Node 24 or later, set the startup file to `app.js` and start the application. All runtime dependencies are included.

On a dedicated subdomain, set up HTTPS. Copy the contents of the generated `hosting/subdomain.htaccess` into the public document root’s `.htaccess`, preserving the Passenger configuration cPanel generated for that application. Set its permissions to 0644 and replace the redirect hostname with your subdomain. The Apache/LiteSpeed front end must overwrite `X-Atelier-Client-IP` from the remote address on every request. The application uses that value for rate limiting.

To point your skin build to your server, set `ATELIER_CUP_TRANSFER_ORIGIN` to its HTTPS origin before building the skin. The default is `https://cups.coffeeianism.com`.

## Local preview

After building, run this command from the companion directory and open `http://127.0.0.1:5194` on the same computer. The local service uses a separate database in `dist-namecheap/state/`.

```sh
node --input-type=module -e "import {createServer} from './dist-namecheap/hosting/server.mjs'; createServer({proxyMode:'direct'}).listen(5194,'127.0.0.1')"
```

## Hosting updates

Preserve the deployed `state/` directory when updating. The application creates `state/transfers.sqlite` with owner-only access and applies its SQL migrations on startup. If two hostnames share one database, use `hosting/alias-app.cjs` as the second Passenger startup file and set `ATELIER_COMPANION_SERVER` to the absolute path of the first deployment’s `hosting/server.mjs`.

## Transfer data

The phone sends the cup JSON, with a 64 KiB limit. The reference photo stays with the AI the user chooses. The service stores hashed pairing credentials and clears the prompt and cup data when the tablet acknowledges receipt or cancels the session. Expired sessions are removed on the next request.

The tablet and phone use matching validators in `../skin/cup-format.js` and `lib/cup-format.cjs`. The QR generator is bundled in the skin from `lib/qr-entry.js`.
