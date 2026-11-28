# SEO / Search Console setup

## Canonical domain

All canonical URLs currently use `http://localhost:3000` from `config/seo.json`.
Before going live, change `baseUrl` in that file to the real domain, e.g.
`https://farhanparts.ir`, then restart the server. `robots.txt` and
`sitemap.xml` must be updated to the same domain.

## Google Search Console verification

The verification code is intentionally empty for now:

```json
"googleSiteVerification": ""
```

in `config/seo.json`.

To verify the site with a meta tag:

1. Copy the `content` value Google gives you, e.g.
   `abc123xyz456`.
2. Put it in `config/seo.json`:

   ```json
   "googleSiteVerification": "abc123xyz456"
   ```

3. Restart the server.

The server automatically injects:

```html
<meta name="google-site-verification" content="...">
```

into every HTML page, so there is no need to edit 15 files by hand.

If Google gives you an HTML verification file instead, place that file in the
site root (`D:\Site\farhan-parts\`) and leave the config value empty.

## Server-side rendering

`index.html`, `about.html`, `contact.html`, `blog.html`, `faq.html`, `credit.html`,
`track-order.html` and the other static pages already contain their main text
in the HTML file, which Express sends from the server.

`product.html?id=...` and `shop-full.html?...` are rendered server-side by
`utils/seo.js`: product name, description, price, images, related products,
breadcrumbs, canonical and JSON-LD are present in the first HTML response.
The client-side JavaScript only reuses `window.__SSR_PRODUCT__` /
`window.__SSR_PRODUCTS__` for interactivity (filters, add to cart, etc.).

## Duplicate shop pages

These legacy prototypes now return **301** to `/shop-full.html`:

`shop.html`, `shop-clean.html`, `shop-debug.html`, `shop-final.html`,
`shop-final-v2.html`, `shop-products.html`, `shop-simple.html`,
`shop-simple-final.html`, `shop-static.html`, `shop-v2.html` … `shop-v5.html`,
`shop-working.html`, `temp-products.html`.

Do not add them to the sitemap or navigation.

## Private pages

`checkout.html`, `login.html`, `account.html`, `wishlist.html` and
`payment-gateway.html` are served with `noindex, follow`. `/admin/` and `/api/`
are disallowed in `robots.txt`.
