# PostHog Explorer 0.2.0 submission

Update the [existing listing](https://chromewebstore.google.com/detail/posthog-explorer/gghindipcnifclfhkpbhphjmnfphjjfm) in the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole). The item ID is `gghindipcnifclfhkpbhphjmnfphjjfm`. Keep its existing distribution unless you intend to change it.

## Before submitting

1. In **Privacy practices**, enter https://www.titansofindustry.be/apps/posthog-explorer/privacy as the privacy policy URL. The included PRIVACY.md is a copy of the published policy.
2. In **Package → Upload new package**, choose only `posthog-explorer-0.2.0.zip` from the extracted kit. The larger kit contains screenshots and notes for you. The manifest at the root of the upload ZIP declares version 0.2.0.
3. Complete Store listing, Privacy practices and Test instructions below. Save the draft, preview the public listing, check all required fields and submit for review. Choose deferred publication if you want to decide when to release after approval.

## Store listing

| Field | Value |
| --- | --- |
| Name | PostHog Explorer |
| Language | English |
| Category | Developer Tools |
| Summary from manifest | Replaces your New Tab page with PostHog shortcuts. Open favorite projects and dashboards from the sidebar or toolbar, too. |
| Detailed description | Paste the full contents of listing.txt |
| Homepage | https://titansofindustry.be |
| Support | https://github.com/TimBroddin/posthog-explorer/issues |
| Contact | tim@broddin.be |
| Store icon | artwork/store-icon-128.png, existing store artwork |
| Small promotional tile | artwork/promo-440x280.png |
| Marquee promotional tile | artwork/promo-1400x560.png |

Upload the five 1280 × 800 PNGs in numerical order. They show fictional workspaces in the production build. Images 02 and 04 combine real views from the extension.

1. Favorites and recent destinations on the New Tab page
2. Side panel alongside tool preferences
3. Keyboard search across projects in dark mode
4. Projects, Starred and Recent in the toolbar
5. Project visibility and ordering

### Short update announcement

PostHog Explorer 0.2.0 replaces your New Tab page with your favorite PostHog projects and dashboards. Open the sidebar to keep shortcuts visible while you work, or use the redesigned toolbar. Your existing favorites carry over in the same Chrome profile. Chrome may ask you to approve the new browser integration.

## Privacy practices

### Single purpose

Help users find and open their own PostHog projects, dashboards, tools and saved insights. The New Tab page, side panel and toolbar are three ways to access the same PostHog shortcuts.

### Permission justifications

**storage**

Save the user’s PostHog instance URL and personal API key, cached workspace names and IDs, favorites, preferences and the last 25 distinct Explorer destinations locally so shortcuts are available across extension views and browser sessions.

**alarms**

Schedule refreshes of the user’s PostHog project list and expanded project details at the interval chosen in settings, without keeping an extension page open.

**sidePanel**

Let the user open a persistent PostHog shortcut panel in the current window. Users can switch tabs and open destinations without losing the list.

**Host permissions**

The required https://*.posthog.com/* access allows authenticated, read-only API requests to the configured PostHog Cloud instance. Self-hosted PostHog can run on any HTTPS domain, so https://*/* is declared as optional. The user can grant access to their chosen instance from Settings. The extension does not inject scripts into websites or inspect unrelated tabs.

**New Tab override, if asked**

Show the user’s saved PostHog shortcuts immediately in each new tab. Search matches PostHog names locally. The extension does not change the default search provider, redirect web searches or inject ads.

**Remote code**

No. The ZIP bundles the extension’s executable code, fonts and icons. PostHog API responses supply data, not executable scripts.

### Data usage and certifications

Review the dashboard’s current definitions against the policy. The existing public listing’s blanket no-data statement does not describe the extension’s local processing. Suggested disclosures for this build are below.

- **Authentication information** covers the personal API key stored locally and sent to the configured PostHog API.
- **Website content** covers organization, project, dashboard and saved insight metadata retrieved from the PostHog API.
- **Web history** covers PostHog destinations, names and timestamps saved for Recent. Explorer has no access to the browser’s general history.
- **User activity** covers shortcut selections, favorites, ordering and expanded projects used to provide navigation and customization. There is no general clickstream, keystroke logging or analytics service.

Review whether the workspace names or identifiers you handle also qualify as personally identifiable information under the current form. The extension does not request personal profile fields. Only certify statements you can personally confirm, including the limits on sale or transfer, unrelated uses and creditworthiness or lending decisions.

## Test instructions

Paste reviewer.txt into the private reviewer instructions. Demo mode covers the UI. It does not perform live navigation or persist demo stars. If the review team needs live API access, provide a dedicated test workspace and restricted test credentials only through the private dashboard fields. Never include a production key in screenshots, listing copy, the package or a public issue.

## Release checks and references

- The new tab override and sidePanel permission are changes users may need to approve. Keep the New Tab change prominent in the listing.
- [Update an existing item](https://developer.chrome.com/docs/webstore/update)
- [Image specifications](https://developer.chrome.com/docs/webstore/images)
- [Privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) and [local data disclosure guidance](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq)
- [Reviewer instructions](https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions)
