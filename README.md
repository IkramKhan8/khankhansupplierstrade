# Khan &amp; Khan Suppliers &amp; Trade (Pvt.) Ltd. — Website

Official website for **Khan &amp; Khan Suppliers &amp; Trade (Private) Limited**, a
registered general order supplier and trading company based in Islamabad,
Pakistan.

- **Live site:** https://khankhansupplierstrade.com
- **CUIN:** 0340707 · **NTN:** J243879
- Static single-page website (plain HTML/CSS/JS — no build step required).

---

## Files in this repository

| File | Purpose |
|------|---------|
| `index.html` | The website (everything is in this one file). |
| `404.html` | Branded "page not found" page, served automatically. |
| `CNAME` | Tells GitHub Pages your custom domain. **Do not delete.** |
| `.nojekyll` | Tells GitHub Pages to serve files as-is (no Jekyll processing). |
| `robots.txt` | Lets search engines crawl the site. |
| `sitemap.xml` | Helps search engines index the site. |
| `LICENSE` | Copyright / usage terms (All Rights Reserved). |
| `.gitignore` | Keeps OS/editor junk files out of the repo. |

---

## Deploy to GitHub Pages (step by step)

### 1. Create the repository
1. Sign in to GitHub and click **New repository**.
2. Name it (e.g. `khankhansupplierstrade`), set it to **Public**, and create it.
3. Upload **all** the files from this folder into the repository
   (**Add file → Upload files**), then **Commit changes**.
   > Make sure hidden files `CNAME` and `.nojekyll` are uploaded too.

### 2. Turn on Pages
1. In the repo, go to **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Set branch to **main** and folder to **/ (root)**, then **Save**.
4. Wait a minute — GitHub gives you a temporary URL like
   `https://IkramKhan8.github.io/khankhansupplierstrade/`.
   Confirm the site loads there first.

### 3. Connect your Namecheap domain
1. In **Settings → Pages → Custom domain**, enter
   `khankhansupplierstrade.com` and **Save**.
2. Log in to **Namecheap → Domain List → Manage → Advanced DNS**.
3. **Remove** any default parking records Namecheap added (CNAME on `@` or
   any "URL Redirect" record for the root).
4. Add these records:

   **A records** (Host `@`) — one row per IP:
   ```
   185.199.108.153
   185.199.109.153
   185.199.110.153
   185.199.111.153
   ```

   **CNAME record** (for the www version):
   ```
   Host:  www
   Value: IkramKhan8.github.io
   ```
   *(Optional but recommended) AAAA records (Host `@`) for IPv6:*
   ```
   2606:50c0:8000::153
   2606:50c0:8001::153
   2606:50c0:8002::153
   2606:50c0:8003::153
   ```
5. DNS can take anywhere from a few minutes to 24 hours to propagate.
6. Back in **Settings → Pages**, once available, tick **Enforce HTTPS**.

> IP addresses above are GitHub's published Pages IPs. If a record is ever
> rejected, verify the current values in GitHub's docs:
> https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

---

## Updating the site later
Edit `index.html` (directly on GitHub or locally), commit the change, and the
live site updates automatically within a minute or two.

---

## Contact
Khan &amp; Khan Suppliers &amp; Trade (Pvt.) Ltd.
Office No. 309, 3rd Floor, Crown Business Center, Sector E-11/2, Islamabad
info@khankhansupplierstrade.com · 0345 5935190 · 0331 6669818
