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

The photography pages read their album manifests from `src/data/albums/`. The first photo is the album cover. The home hero uses `high-country` when present, then falls back to the first album. The sample albums use [Unsplash](https://unsplash.com/license) placeholder images, with source links beneath the photos. Replace or remove the sample manifests and their corresponding `public/photos/` directories when your own albums are ready. Update the placeholder bio in `src/pages/about.astro` and add project descriptions in `src/pages/projects.astro`.

## Publish a Lightroom Cloud album

1. In Lightroom desktop, select the edited photos and export as JPG in sRGB with the desired crop and a long edge of at least 2200 px when the source allows. Select the smallest metadata option or disable location metadata if Lightroom offers it. Export into the ignored `lightroom-exports/` folder or a folder outside the repo.
2. Copy `examples/album.json` and edit the slug, title, description, and ordered list of filenames, IDs, and alt text. A unique slug creates an album. Reusing a slug replaces its manifest.
3. Generate sanitized WebP variants and rebuild.

```sh
pnpm photos:publish lightroom-exports/weekend ./weekend-album.json
pnpm build
pnpm preview
```

The script applies the source orientation, removes EXIF (including GPS), IPTC, XMP, ICC profiles, and comments from published copies, and checks the encoded outputs for metadata. It creates widths up to 480, 960, 1600, and 2200 px without upscaling. The site uses `srcset` and `sizes` so browsers select an appropriate variant. Source exports stay private and separate. Review the pixels and public alt text for details you intend to share. Commit the album manifest and the generated WebPs for static hosting. Versioned filenames keep image updates cache-safe. Old variants can be removed after confirming no current or retained deployment references them.

### Optional R2

For larger collections, configure a bucket with a public custom hostname such as `photos.joyner.fyi`. Use a dedicated bucket for public variants and keep Lightroom originals and R2 credentials outside Git.

```sh
pnpm photos:publish lightroom-exports/weekend ./weekend-album.json --r2-base https://photos.joyner.fyi
aws s3 sync .r2-stage/photos/ s3://YOUR_BUCKET/photos/ --endpoint-url https://YOUR_ACCOUNT_ID.r2.cloudflarestorage.com --cache-control "public,max-age=31536000,immutable"
```

Configure the AWS CLI with a scoped R2 token and region `auto`. Upload first, confirm the generated URLs work, then commit the manifest and deploy the site. Existing albums can mix static and R2 images. No upload occurs during the local photo command or site build.

## Deploy to Cloudflare Workers

1. Create or use `joynerar/joyner.fyi` on GitHub and push this project when authorized. GitHub Actions checks types and builds the site. For automatic deployment, connect the repository in Workers Builds, use Node 24, set the build command to `pnpm install --frozen-lockfile && pnpm build` and the deploy command to `pnpm deploy`. For manual deployment, authenticate with Wrangler, build locally, and run `pnpm deploy`.
2. Check the `workers.dev` preview, including an album path and a missing page.
3. In Cloudflare Workers & Pages, open the Worker and add `joyner.fyi` under Settings → Domains & Routes → Custom Domain. Review the current web record for the apex and back up the DNS zone before connecting the hostname. Resolve any apex web record conflict deliberately. Preserve all mail records, including MX, SPF, DKIM, DMARC, and any mail-specific hostnames. Confirm the existing mail records after attaching the domain. The checked-in Wrangler config leaves custom-domain attachment to this step.

References: [Astro on Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/astro/), [Workers custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [R2 with the AWS CLI](https://developers.cloudflare.com/r2/examples/aws/aws-cli/).

## Enable writing later

Add Markdown under `src/content/writing/` using the sample frontmatter. Set `draft: false` only for posts ready to publish, then set `blogEnabled` to `true` in `src/site.ts`. Until then the build emits no writing routes and navigation omits Writing. Keep unpublished or sensitive drafts out of a public source repository.
