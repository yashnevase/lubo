# Vercel deployment handoff

The intended source repository is https://github.com/yashnevase/lubo.git. Vercel should build from source rather than receiving a manually edited dist folder.

## Import settings

- Repository root: `/`
- Framework preset: Astro
- Node: 24.x
- Install: `npm ci --ignore-scripts`
- Build: `npm run check && npm test && npm run build`
- Output: `dist`
- Optional environment: `SITE_URL=https://your-final-domain`

The repository supplies these build settings through vercel.json. Node performs the build only. User file processing stays in browser workers, and this project creates no processing functions. Vercel still receives ordinary page/asset requests and may retain hosting access logs, as the privacy page explains.

## Verify the first deployment

1. Open the deployed home page and a direct `/tools/resize-image/` URL.
2. Check response headers for Content-Security-Policy, Referrer-Policy, X-Content-Type-Options and Permissions-Policy. The Vercel header rules must match public/_headers. `npm run check:deployment` protects that configuration parity but is not a deployed-response test.
3. Confirm the canonical URL, robots.txt and sitemap.xml use the actual production domain.
4. Resize a harmless local image and download it. Confirm dimensions independently. Test PDF-to-images to exercise the versioned PDF.js assets and nested workers.
5. Prepare offline, disconnect, and repeat a supported export. Browser storage eviction can remove prepared assets.
6. For the next deployment, keep an old tab open, verify the update notice, then close all tabs and reopen. Confirm no missing worker or PDF.js assets. Do not claim upgrade safety until this two-version test passes.
7. Keep the previous successful Vercel deployment available for rollback. After rollback, verify both a fresh session and a previously prepared offline session.

## Evidence and limitations

The local checks do not prove Vercel response headers, live workers, offline preparation, upgrades or rollback. Record the deployment URL and observed results in release-verification.md. Broader physical-device, screen-reader and resource gates remain open.

## References

- [Astro static rendering on Vercel](https://vercel.com/docs/frameworks/frontend/astro)
- [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json)
- [Production domain environment variable](https://vercel.com/docs/environment-variables/system-environment-variables)

## First deployment install repair

The initial npm ci failure came from incomplete optional compiler dependency records in the lockfile. The repaired lockfile was checked with npm12.2.3 and Node24.15.0 in a clean isolated install. Keep npm ci and --ignore-scripts. Switching to npm install in Vercel would hide the reproducibility problem rather than validate the repair. Pushes now trigger an Ubuntu clean-build workflow as well.
