# joyner.fyi

Adam Joyner’s personal portfolio. Astro and TypeScript generate static pages for Cloudflare Workers Static Assets. The intended GitHub repository is [joynerar/joyner.fyi](https://github.com/joynerar/joyner.fyi).

## Run locally

Use Node.js 24 and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm check
pnpm build
pnpm preview
pnpm deploy:dry
```

Update the bio in `src/pages/about.astro` and add credential or project details in `src/pages/professional.astro`.

## Add photos from Lightroom

| Location | Contents |
| --- | --- |
| Lightroom | Original photos and edits |
| `lightroom-exports/<batch>/` | Private JPG exports and your editable batch JSON. This folder is ignored by Git. |
| `src/data/photos/<slug>.json` | Generated manifest with photo order, alt text, and image URLs |
| `public/photos/<slug>/` | Generated WebP files the site serves |

1. Export edited JPGs from Lightroom desktop into `lightroom-exports/weekend/`. Choose sRGB, keep each photo’s desired crop, and use a long edge of at least 2200 px when the source allows. Disable location metadata if Lightroom offers that option.
2. Copy `examples/photo-batch.json` into the export folder as `batch.json`. Give it a new lowercase, hyphenated `slug` and list each photo’s exact filename, unique lowercase `id` within the batch, and descriptive `alt` text. Use the order you want within the batch. The gallery reads batches in alphabetical slug order, so a `YYYY-MM-` prefix keeps batches in date order.
3. Generate the public files and preview `/photography/`.

```powershell
Copy-Item examples/photo-batch.json lightroom-exports/weekend/batch.json
# Edit batch.json before running the publish command.
pnpm photos:publish lightroom-exports/weekend lightroom-exports/weekend/batch.json
pnpm build
pnpm preview
```

4. Commit the generated manifest and WebPs to publish with the site. A new slug adds photos to the same gallery. To update an existing batch, reuse its slug and list every photo you want to keep in that batch, since republishing replaces its manifest.

The gallery preserves each photo’s aspect ratio and adjusts the number of columns to the screen. The script applies the source orientation, creates widths up to 480, 960, 1600, and 2200 px without upscaling, and verifies that the WebP copies omit EXIF (including GPS), IPTC, XMP, ICC profiles, and comments. Versioned filenames keep image updates cache-safe. The first published batch automatically hides the [Unsplash](https://unsplash.com/license) sample photos.

### Publish through Cloudflare R2

Create a dedicated public R2 bucket and connect a custom hostname such as `photos.joyner.fyi`. In the bucket’s [CORS policy](https://developers.cloudflare.com/r2/buckets/cors/), allow `GET` from `https://joyner.fyi` and any preview origins you use, such as `http://localhost:4321`. Keep Lightroom originals and R2 credentials outside the public bucket.

Set `PUBLIC_PHOTO_GALLERY_URL=https://photos.joyner.fyi/gallery.json` in `.env.local` for local preview and in the production build environment. Rebuild and deploy the site once with that setting. The deployed page then fetches the index from R2 when visitors open Photography.

Configure the AWS CLI with an R2 token scoped to the bucket and region `auto`. For each batch, run the following with your bucket name and account ID. Upload the images before replacing `gallery.json`.

```sh
pnpm photos:publish lightroom-exports/weekend lightroom-exports/weekend/batch.json --r2-base https://photos.joyner.fyi
aws s3 sync .r2-stage/photos/ s3://YOUR_BUCKET/photos/ --endpoint-url https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com --cache-control "public,max-age=31536000,immutable"
aws s3 cp .r2-stage/gallery.json s3://YOUR_BUCKET/gallery.json --endpoint-url https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com --content-type application/json --cache-control "no-cache"
```

Keep `.r2-stage/manifests/` with your local backups. Each import uses those manifests to rebuild the complete gallery index. If you change computers, restore that folder or reprocess all batches before replacing `gallery.json`. Once the gallery URL is configured, photo updates require only an R2 upload.

## Deploy to Cloudflare Workers

1. Create or use `joynerar/joyner.fyi` on GitHub and push this project when authorized. GitHub Actions checks types and builds the site. For automatic deployment, connect the repository in Workers Builds, use Node 24, set the build command to `pnpm install --frozen-lockfile && pnpm build` and the deploy command to `pnpm deploy`. For manual deployment, authenticate with Wrangler, build locally, and run `pnpm deploy`.
2. Check the `workers.dev` preview, including `/photography/` and a missing page.
3. In Cloudflare Workers & Pages, open the Worker and add `joyner.fyi` under Settings → Domains & Routes → Custom Domain. Review the current web record for the apex and back up the DNS zone before connecting the hostname. Resolve any apex web record conflict deliberately. Preserve all mail records, including MX, SPF, DKIM, DMARC, and any mail-specific hostnames. Confirm the existing mail records after attaching the domain. The checked-in Wrangler config leaves custom-domain attachment to this step.

References: [Astro on Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/), [Workers custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [R2 with the AWS CLI](https://developers.cloudflare.com/r2/examples/aws/aws-cli/).

## Enable writing later

Add Markdown under `src/content/writing/` using the sample frontmatter. Set `draft: false` only for posts ready to publish, then set `blogEnabled` to `true` in `src/site.ts`. This builds the writing routes and adds a Writing link on the Professional page. Keep unpublished or sensitive drafts out of a public source repository.
