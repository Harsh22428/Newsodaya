# Newsodaya UI/UX review: us against eight Indian news sites

A Playwright crawl of Aaj Tak, ABP Live, Zee News, Dainik Bhaskar, Amar Ujala, Dainik Jagran, NDTV and Times Now, compared with the Newsodaya web app as it runs today, and a plan for closing the gaps.

Crawled 10 October 2026, about 1:20 pm IST. Desktop at 1440×900, mobile as a Pixel 7 (412×839).

---

## 1. The short version

Newsodaya is already cleaner and faster than every site in this set. It does not yet look like a busy, established newsroom, and five things cause most of that impression:

1. **The sticky header takes a quarter of the phone screen.** Ours stays 211px tall while scrolling; the competitors keep 24–128px, and the best keep under 50px.
2. **The home page is thin.** Ours is 6 phone screens with 93 links. The eight competitors run 18–37 screens with 230–660 links.
3. **There are no photographs.** Every card in the demo shows the gradient placeholder, so the site reads as a mockup.
4. **The lead story starts too low on a phone.** Two breaking-news blocks sit above it, so the lead headline begins at 738px of an 839px screen.
5. **The article page puts four rows of controls before the photo and has no "more to read" structure.** All eight competitors show the photo directly under the headline and give the reader highlights, related links and a next story.

What we should not copy is just as clear. The competitors' pages weigh 7–35 MB, stack app-install sheets, cookie banners, sticky ads and floating video over the content, and cut articles off after one paragraph. Our zero layout shift and clean reading column are a real advantage and the plan below keeps them.

The recommended direction: **Bhaskar's calm single-feed layout, Aaj Tak's density of sections, Jagran's local and utility modules, with our own speed and reading comfort.**

---

## 2. How this was measured

| | |
|---|---|
| Tool | Playwright 1.64, Chromium. Scripts are in [scripts/](scripts/). |
| Pages per site | Home (desktop and mobile), one section page (desktop), one article (desktop and mobile), plus video, web-stories, photo or live-TV pages on mobile where the site has them. |
| What was captured | Screenshots, navigation links, section order, type sizes, image shapes, sticky elements after scrolling, ad containers, request counts, layout shift, article anatomy. Raw output is in [data/](data/). |
| Our site | The dev server on `localhost:3000` with the demo seed: home, `/news`, one article, short news, rashifal, public report, city, search, login, jobs, tag. |

Limits to keep in mind when reading the numbers:

- **One run, one machine, one moment.** Treat the numbers as relative, not absolute.
- **Zee News, NDTV and Times Now were crawled in English.** Those URLs serve the English edition. Their layout lessons hold; their type sizes are Latin, not Devanagari.
- **NDTV blocked the headless browser (HTTP 403)** and was re-crawled in a visible Chrome window.
- **Jagran's section page was not captured** (the route picker found no match). NDTV, Jagran and Times Now have fewer extra pages than the others.
- **Page weight is undercounted.** It sums `content-length` headers, which many responses omit.
- **Ad counts are a selector heuristic**, good for comparing sites, not for exact totals.
- **Our load times are not comparable**, because we ran in dev mode. Our layout, sizes and layout-shift numbers are valid.
- **Screenshots reviewed by eye:** mobile home and mobile article for all eight; desktop home for six (not Zee or Times Now). Section, video and web-story pages were assessed from the data only.

---

## 3. Scorecard

### 3.1 Mobile home page

| Site | Sticky top bar while scrolling | Sticky bottom | Page length (screens) | Links | Photos | Lead headline starts at | Layout shift (CLS) | Requests |
|---|---|---|---|---|---|---|---|---|
| **Newsodaya** | **211px** | 53px tab bar | **5.9** | **93** | **0** | **738px** | **0** | 24 |
| Aaj Tak | 37px | 70px tab bar + 50px ad | 32.3 | 618 | 136 | 748px (ad above it) | 0.011 | 1,174 |
| ABP Live | 30px | 55px tab bar | 18.2 | 300 | 74 | 135px | 0.10 | 925 |
| Zee News (EN) | 115px | 163px menu + 131px cookie bar | 21.2 | 232 | 64 | 267px | 0.38 | 1,217 |
| Dainik Bhaskar | 121px | 56px tab bar + app sheet | 20.8 | 400 | 76 | 196px | 0.048 | 212 |
| Amar Ujala | 40px | 56px tab bar + 60px ad | 19.5 | 473 | 88 | 297px | 1.99 | 367 |
| Dainik Jagran | 24px + 90px ad | 57px tab bar + subscribe sheet | 24.5 | 441 | 144 | 405px | 4.32 | 361 |
| NDTV (EN) | 47px | 50px ad | 36.8 | 660 | 120 | 182px | 0.094 | 1,056 |
| Times Now (EN) | 128px | 48px tab bar + 50px ad | 20.3 | 258 | 49 | 675px | 0.009 | 844 |

Reading it: our header is the tallest in the set, our page is the shortest by a factor of three, and our layout stability is the best.

### 3.2 Mobile article page

| Site | Headline | Body text | Photo starts at | Share of ad area on the page (screens) | Layout shift |
|---|---|---|---|---|---|
| **Newsodaya** | 27px / 34px | 18px / 29.7px | no photo in demo | 0 (placeholders) | 0 |
| Aaj Tak | 22px / 30px | 20px / 30px | 742px | 7.8 | 0.54 |
| ABP Live | 22px / 31px | 18px / 28.8px | 689px | 17.1 | 1.15 |
| Zee News (EN) | 24px / 36px | not reliably measured | 793px | 1.1 | 0 |
| Dainik Bhaskar | 20px / 30px | 16px / 28px | 507px | 0.5 | 0 |
| Amar Ujala | 23px / 34.5px | not reliably measured | 778px | 14.8 | 0.50 |
| Dainik Jagran | 30px / 32px | 20px / 26px | 886px | 6.4 | 0.012 |
| NDTV (EN) | 26px / 36px | 18px / 32px | 999px | 23.0 | 0.48 |
| Times Now (EN) | 22px / 34px | 18px / 30px | 1,323px | 1.7 | 0.039 |

Our article typography is already at or above the field. The gap on this page is structure, not type.

### 3.3 Typography and shape

| Site | Headline face | Desktop lead headline | Feed headline (mobile) | Photo shape |
|---|---|---|---|---|
| **Newsodaya** | Noto Serif Devanagari 700 | 41.6px | 17px cards, 15px lists, 14.5px breaking rows | 16:9 |
| Aaj Tak | Noto Sans | 48px | 16px bold | 16:9 |
| ABP Live | Noto Sans Devanagari | 24px | 16px | 16:9 |
| Dainik Bhaskar | custom sans | 24px | 17px semibold | 4:3 |
| Amar Ujala | Noto Sans Devanagari | 32px | 18px medium | 16:9 |
| Dainik Jagran | custom display sans | 38px | 19px | 16:9 |
| NDTV (EN) | Noto Serif headlines, Inter UI | 26px | 16px medium | 16:9 |
| Zee News (EN) | Merriweather | 24px | 14px | 16:9 |
| Times Now (EN) | Libre Baskerville | 24px | 14px | 16:9 |

Two patterns: every Hindi site sets headlines in a sans face at 16–19px in feeds, and the serif look belongs to the English sites. Our serif is a distinctive choice worth keeping for big headlines, but our list headlines are smaller than every Hindi competitor's.

### 3.4 Features

| Feature | Aaj Tak | ABP | Zee | Bhaskar | Amar Ujala | Jagran | NDTV | Times Now | **Newsodaya** |
|---|---|---|---|---|---|---|---|---|---|
| Trending topic chips under the nav | yes | — | yes | yes | yes | yes | yes | — | **yes** |
| Breaking strip | yes, dismissible | — | — | — | — | floating toast | — | ticker | **yes, shown twice** |
| City or state picker | state-wise block | regional block | — | yes | yes | yes | cities block | weather city | **yes** |
| Rashifal | yes | yes | — | yes | yes | yes | — | — | **yes** |
| Mobile bottom tab bar | yes | yes | — | yes | yes | yes | — | yes | **yes** |
| Short news | — | — | — | — | — | yes (tab) | — | — | **yes** |
| Citizen reporting | — | — | — | — | — | "submit your news" link | — | — | **yes (Public Report)** |
| Video and short video | yes | yes | yes | yes | yes | yes | yes | yes | no |
| Web stories | yes | yes | — | yes | — | photo stories | yes | — | no |
| Photo gallery | yes | yes | yes | — | yes | yes | yes | — | no |
| Live blog format | yes | yes | yes | yes | yes | yes | yes | — | no |
| Highlights or summary box on articles | — | — | yes | — | yes (सार) | yes | yes (AI quick read) | yes | no |
| Visible breadcrumb on articles | yes | yes | yes | — | yes | yes | yes | — | no (structured data only) |
| "Follow on Google" or WhatsApp channel button | yes | yes | — | yes | yes | yes | yes | yes | no |
| Utility widgets (weather, gold, calculators, AQI) | yes | yes, many | — | weather | — | — | yes | weather | no |
| Games or quiz | — | yes | — | — | yes | — | yes | yes | no |
| E-paper | yes | — | — | yes | yes | yes | — | — | not applicable |
| Live TV | yes | yes | yes | — | — | — | yes | yes | not applicable |

---

## 4. What each site does well, and what to avoid

**Aaj Tak** — The full-bleed photo hero with four sub-stories over it, a "सुपरफास्ट" fast-headline column, about 30 named section blocks on the home page, and a five-item bottom bar (होम, वीडियो, लाइव टीवी, न्यूज़ रील, मेन्यू). The top bar shrinks to 37px on scroll. Avoid: an ad sits above the lead on mobile, the article is cut after one paragraph behind an "और पढ़ें" button, and the first thing below it is a grid of low-quality sponsored links.

![Aaj Tak desktop home](screenshots/aajtak-d-home.jpg)

**ABP Live** — The lead headline starts at 135px on a phone, the best in the set. A left rail of utilities on desktop (EMI calculators, gold and silver price, PIN code, AQI), a red LIVE panel that pairs the lead with five linked updates, a language switcher, and a visible breadcrumb. Avoid: 17 screens of ad area on a mobile article.

![ABP Live desktop home](screenshots/abplive-d-home.jpg)

**Dainik Bhaskar** — One calm feed: headline left, 4:3 thumbnail right, section chip and a WhatsApp share on every card, video duration on thumbnails. A left navigation with coloured icons on desktop. The lightest ad load in the set (0.5 screens on an article). Avoid: a bottom sheet that pushes the app on first load, and articles locked behind "पूरी खबर पढ़ें ऐप पर".

**Amar Ujala** — "मेरा शहर" in the top bar, a tinted lead block with a centred headline and four sub-stories, and the **सार / विस्तार** split on articles (summary first, then detail). A 40px top bar. Avoid: layout shift of 1.99, and three identical ads within one article screen.

**Dainik Jagran** — The closest to our product: bottom bar with होम, राशिफल, शॉर्ट न्यूज़; "खबरें आपके शहर की"; a numbered **HIGHLIGHTS** box at the top of articles; "BY / EDITED BY" bylines; time stamps like "16 MINS AGO" on every row; a footer full of trust pages (corrections policy, how our journalists work, anonymous sources policy). Avoid: layout shift of 4.32 and a subscribe sheet covering a third of the first screen.

**NDTV** — Headline above the photo in the lead, a "Watch Live" block, an opinion strip with author portraits, an AI "Quick Read" summary labelled as newsroom-reviewed, and weather, AQI and silver price in the top bar. Avoid: 23 screens of ad area on a mobile article, and a footer that floats over content.

**Times Now** — A clean serif reading page with a drop cap, a tinted summary box under the headline, weather with the reader's city in the top bar, and an author-portrait column. Avoid: on mobile the photo does not appear until 1,323px, after a video and an ad.

**Zee News** — A trending-chip row and a simple two-up photo grid under the lead. Avoid: on mobile a cookie bar, a menu sheet and a sticky header together leave about half the screen for content.

Contact sheets for the six sites not shown above:

![Mobile home: Bhaskar, Amar Ujala, Jagran](screenshots/mobile-home-bhaskar-amarujala-jagran.jpg)
![Mobile home: NDTV, Times Now, Zee](screenshots/mobile-home-ndtv-timesnow-zee.jpg)
![Mobile article: Bhaskar, Amar Ujala, Jagran](screenshots/mobile-article-bhaskar-amarujala-jagran.jpg)
![Mobile article: NDTV, Times Now, Zee](screenshots/mobile-article-ndtv-timesnow-zee.jpg)
![Desktop home: Bhaskar, Jagran](screenshots/desktop-home-bhaskar-jagran.jpg)
![Desktop home: Amar Ujala, NDTV](screenshots/desktop-home-amarujala-ndtv.jpg)

---

## 5. Where Newsodaya stands

![Newsodaya desktop home](screenshots/ours-d-home.jpg)

### 5.1 Keep these

| Strength | Evidence |
|---|---|
| No layout shift | CLS 0 on home and article; competitors range from 0.009 to 4.32. Reserved ad heights in [AdSlot.tsx](../../apps/web/src/components/ads/AdSlot.tsx) are doing their job. |
| Light pages | 24 requests and four font files; competitors make 212–1,217 requests on the mobile home page. |
| Reading comfort | 18px body at 1.65 line height in a 696px column, plus a text-size control we did not see on any of the eight. |
| WhatsApp-first sharing | The wide WhatsApp button is the right call; seven of eight carry WhatsApp share links on the article, and Bhaskar puts one on every feed card. |
| No interruptions | No app sheet, cookie wall, sticky ad or floating video. Bhaskar, Jagran and Zee each cover part of the first mobile screen with one. |
| Local-first product | City picker, 725 seeded districts, short news and Public Report. Only Jagran comes close, and none has citizen reporting as a product. |
| Trust plumbing | Grievance officer, corrections link on every article, author pages, NewsArticle structured data. |
| Dark mode | A theme toggle in the header; none of the eight showed one in the chrome we crawled. |

### 5.2 Fix these

Each row names the file to change.

| # | Problem | Evidence | Where |
|---|---|---|---|
| 1 | **Sticky header is 211px on mobile, 197px on desktop.** With the 53px tab bar, 31% of a phone screen is permanently chrome. | Measured after scrolling. Competitors: 24–128px; five of eight are under 50px. | [Header.tsx](../../apps/web/src/components/layout/Header.tsx) — all four rows are inside one `sticky` element. |
| 2 | **"होम" is highlighted on every page.** The header never receives the current section. | Visible on the article, short-news, rashifal, public-report and city screenshots. | [layout.tsx](../../apps/web/src/app/(site)/[lang]/layout.tsx) renders `<Header>` without `currentSection`. |
| 3 | **Breaking news appears twice above the lead** (red ticker, then the six-row box). | On mobile the lead headline starts at 738px of 839px. ABP starts at 135px, NDTV 182px, Bhaskar 196px. | [page.tsx](../../apps/web/src/app/(site)/[lang]/page.tsx), [BreakingTicker.tsx](../../apps/web/src/components/layout/BreakingTicker.tsx). |
| 4 | **Home page is too short.** Three section strips are configured and only one had stories. | 5.9 screens and 93 links against 18–37 screens and 230–660 links. | `STRIP_SECTIONS` in [page.tsx](../../apps/web/src/app/(site)/[lang]/page.tsx). |
| 5 | **No photographs anywhere.** | 0 images on every page crawled. | Demo seed and CMS publish rules. |
| 6 | **Article: four rows before the photo.** Byline, share row, save and text size each take a row, then the photo. | In all eight competitors the photo follows the headline or standfirst directly. | [[slug]/page.tsx](../../apps/web/src/app/(site)/[lang]/[segment]/[slug]/page.tsx). |
| 7 | **Ads outweigh short articles.** An 84-word story carries a 280px in-article slot and a 336×280 end slot; the body is 17% of the page. | Mobile article screenshot. "More ads than content" is a known AdSense rejection cause. | `AD_AFTER_PARAGRAPHS = [2, 6]` in [RichText.tsx](../../apps/web/src/components/article/RichText.tsx). |
| 8 | **Desktop article is a lone 760px column** with blank space either side at 1440px. | At least five (ABP, Zee, Bhaskar, Amar Ujala, Times Now) use a right rail with trending stories and a sticky ad. | [[slug]/page.tsx](../../apps/web/src/app/(site)/[lang]/[segment]/[slug]/page.tsx). |
| 9 | **Letter-spacing on Devanagari labels.** Uppercase styling does nothing in Hindi and wide tracking pulls the letters apart: the footer reads "से क्श न". | Footer headings, kickers, section tags. | `--tracking-label` uses in [globals.css](../../apps/web/src/styles/globals.css) and [Footer.tsx](../../apps/web/src/components/layout/Footer.tsx). |
| 10 | **List headlines are small.** 15px in the top-stories stack and editor's picks, 14.5px in the breaking box. | Hindi competitors use 16–19px. | [home/index.tsx](../../apps/web/src/components/home/index.tsx). |
| 11 | **Bottom tab icons are text symbols** (⌂ ☼ ≡ ◈ ◎), which render differently on each Android font. | The tab bars we could see clearly (Aaj Tak, ABP, Amar Ujala, Times Now) all use drawn icons. | [BottomTabBar.tsx](../../apps/web/src/components/layout/BottomTabBar.tsx). |
| 12 | **English inside the Hindi interface.** City names (Gonda, Kanpur Nagar, Bahraich), short-news times ("1:00 PM"), and the header city chip shows the URL slug. | Short-news and Public Report screenshots. | `city={{ slug: citySlug, name: citySlug }}` in [layout.tsx](../../apps/web/src/app/(site)/[lang]/layout.tsx); `name_hi` fallbacks in the feed components. |
| 13 | **Section pages end quickly** and have no sub-navigation, pagination or rail. | `/news` is 1.7 screens; competitor section pages run 8–21. | [[segment]/page.tsx](../../apps/web/src/app/(site)/[lang]/[segment]/page.tsx). |
| 14 | **Footer is light.** 23 links. | Competitors with a measurable footer carry 32–70, including state and city links. | [Footer.tsx](../../apps/web/src/components/layout/Footer.tsx). |
| 15 | **The masthead is a Latin wordmark only.** | Aaj Tak, Bhaskar, Amar Ujala and Jagran all lead with a Devanagari logo and a symbol. | Decided: add a Devanagari wordmark and symbol (section 8). [Header.tsx](../../apps/web/src/components/layout/Header.tsx), [Footer.tsx](../../apps/web/src/components/layout/Footer.tsx). |
| 17 | **Empty ad boxes are visible.** With ads switched off, every slot still draws a dashed "विज्ञापन 300 × 250" box. | Home shows four, a short article two. They add to the mockup impression and there is no ad account yet. | [AdSlot.tsx](../../apps/web/src/components/ads/AdSlot.tsx). |
| 16 | **No date or "updated at" line.** | Seven of eight show the date, and several the last-updated time, in the top bar. | [Header.tsx](../../apps/web/src/components/layout/Header.tsx). |

![Newsodaya mobile home](screenshots/ours-m-home.jpg)
![Newsodaya mobile article](screenshots/ours-m-article.jpg)
![Newsodaya short news, rashifal, public report, city](screenshots/ours-m-verticals.jpg)

Note on the screenshots: the tab bar drawn across the middle of our mobile captures is a full-page capture artefact, not a bug. On a real phone it sits at the bottom.

---

## 6. The plan

Four phases, ordered by how much each changes the first impression per day of work. Effort is a rough estimate for one front-end developer.

### Phase 0 — Fixes (about one week)

| Change | Detail | Done when |
|---|---|---|
| Shrink the sticky header | Keep only the masthead row and the section nav sticky. Let the ticker and trending chips scroll away. On mobile, hide the header on scroll down and show it on scroll up. | Sticky top chrome is at most 100px on mobile at rest and at most 56px while scrolling down. |
| Fix the active nav item | Make the nav row read the path on the client, as `BottomTabBar` already does. | The current section is highlighted on section and article pages. |
| Show breaking news once | On the home page drop the ticker (the box is right there). On mobile show three rows, with a "सभी देखें" link. Hide the box when nothing is live, keeping its height reserved only when it has content. | Lead headline starts at or above 350px on a 412×839 screen. |
| Remove tracking from Hindi labels | Apply letter-spacing only to Latin text. | Footer headings and kickers read as joined words. |
| Raise list headline sizes | 16px minimum for any Hindi headline in a list; 17px in the top-stories stack. | No headline link under 16px. |
| Draw the tab icons | Inline SVG at 24px, matching the header icons. | Icons look identical on Android and iOS. |
| Hindi everywhere | Show `name_hi` for cities, pass the real city name to the header, render short-news times in Hindi ("दोपहर 1:00"). Rename "लीगल इनफार्मेशन" to "कानूनी जानकारी". | No Latin city names on the Hindi site. |
| Hide ad slots until ads exist | While `NEXT_PUBLIC_ADS_ENABLED` is not `true`, render nothing for a slot (no box, no reserved height). Because the slot is absent on every load, this causes no layout shift. Turn the reserved heights back on in the same release that switches ads on. | No dashed ad boxes on any page. CLS still 0. |
| Set the ad density rule now | No in-article slot for stories under five paragraphs or 250 words; the end slot only. It takes effect when ads are enabled. | Body text is at least 40% of a short article page once ads are on. |
| Add a date line | "शनिवार, 10 अक्टूबर 2026 · अपडेटेड 1:21 PM" above the masthead, not sticky. | Present on every page. |

### Phase 1 — Home and article structure (two to three weeks)

**Home page.** Target order on mobile:

1. Lead story: photo, headline, standfirst, and three linked sub-headlines on the same topic (the ABP and Amar Ujala pattern).
2. Breaking box, three rows.
3. Top stories, five rows with thumbnails.
4. "ताज़ा खबरें" feed with time stamps on every row.
5. Your city, or the city prompt.
6. Short news as a horizontally swipeable card row.
7. One strip per section in the top nav, shown only when it has at least four stories: देश, राज्य, पॉलिटिक्स, क्राइम, मनोरंजन, खेल, हेल्थ, जॉब्स, अध्यात्म, संपादकीय.
8. "राज्यवार खबरें": a state picker that opens district links, covering every state, with उत्तर प्रदेश and दिल्ली first, then the large states (बिहार, मध्य प्रदेश, राजस्थान, महाराष्ट्र, पश्चिम बंगाल, गुजरात, हरियाणा, पंजाब, झारखंड, उत्तराखंड), then the rest alphabetically. We already hold 36 states and 725 districts; no competitor has that depth below state level.
9. Rashifal with a sign selector, Public Report, most read.

Alternate the strip layouts (one lead plus list, three-card row, numbered list) so the page does not read as the same block ten times. Render strips below the fifth one lazily so the page stays light.

Done when: the mobile home page is 12–15 screens with at least 200 internal links, and total page weight stays under the 400KB budget in the PRD.

**Article page.** Target order:

1. Breadcrumb (होम › सेक्शन › शहर), visible.
2. Section tag, headline, standfirst.
3. Photo with caption and credit.
4. One meta row: author photo and name, published and updated time, then icon buttons for WhatsApp, copy link, save and text size.
5. "मुख्य बातें": three bullet points. The CMS drafts them from the article body and the editor reviews and approves them before publish; nothing unreviewed is shown. Five of the eight have a version of this.
6. Body, with one "ये भी पढ़ें" link after the third paragraph.
7. Tags, a "WhatsApp चैनल से जुड़ें" and "Google पर फ़ॉलो करें" row, the full share row.
8. Related stories, then "इस सेक्शन की और खबरें", then the next story loaded on scroll.

On desktop add a 300px right rail (most read, latest, one sticky ad), keeping the 696px reading column.

Done when: the photo starts above 600px on mobile, the reader has at least 12 onward links below the body, and CLS is still 0.

**Section and city pages.** Add a chip row of sub-sections or districts under the title, a "और खबरें लोड करें" button, and the same right rail as home.

**Footer.** Add a row of states in the same order as the state-wise block (उत्तर प्रदेश and दिल्ली first, then the large states), a row of the top cities, social and WhatsApp-channel links, an RSS link, and a one-line statement of the editorial code. Keep the grievance block exactly as it is.

**Photographs.** Make a hero image required to publish in the CMS, add a branded text-on-photo template for stories with no photograph (Jagran and ABP do this well), and reseed the demo with real images.

### Phase 2 — New formats (four to six weeks)

| Format | Why | Seen at |
|---|---|---|
| Live blog, with a pulsing LIVE tag on cards and the lead | Six of eight led their home page with one on crawl day. | Aaj Tak, ABP, Bhaskar, Amar Ujala, Jagran, NDTV |
| Web stories | A major source of Google Discover traffic for Hindi publishers. | Aaj Tak, ABP, Bhaskar, NDTV |
| Photo gallery | Cheap to produce from district stringers' photos. | Six of eight |
| Short news as full-screen swipe cards | Turns an existing feature into a signature one. | Jagran has the tab; nobody has the format |
| Local utility strip | Weather for the chosen city, mandi prices, gold and petrol rates, exam results and job deadlines. Fits local-first better than calculators. | ABP, NDTV, Aaj Tak, Times Now |
| Video | The newsroom will produce video. Add a video hub, a video block on the home page, a play badge and duration on thumbnails, and a वीडियो entry in the nav. Short video (reels) is out of scope. | All eight |

### Phase 3 — Growth and habit (ongoing)

- Notification opt-in, asked after the second article read and never on first load.
- "सुनें": listen to the article. Jagran and Times Now offer it; it suits low-literacy and commuting readers.
- Election and results modules, built once and reused.
- A daily quiz or word game. Amar Ujala, ABP, NDTV and Times Now all run one.
- Search with trending queries and suggestions.
- An installable web app before pushing the native app, and never as a blocking sheet.

### Rules to hold through every phase

1. Nothing may cover content on first load.
2. Every ad slot keeps a reserved height. CLS stays under 0.05.
3. Sticky chrome stays under 15% of a phone screen.
4. No article is truncated behind a button.
5. Hindi headlines are never smaller than 16px.
6. Page weight stays inside the PRD budget; new modules load lazily.

---

## 7. Re-running the crawl

The scripts double as the acceptance test for the targets above.

```bash
cd docs/ui-review/scripts
npm init -y && npm i playwright && npx playwright install chromium

node crawl.mjs                      # all eight sites, writes ./out
node crawl.mjs aajtak bhaskar       # a subset
node digest.mjs aajtak bhaskar      # readable summary of ./out/*.json
node sheet.mjs sheet.jpg 400 1560 a-m-home.jpg b-m-home.jpg   # side-by-side sheet
```

For our own site, pass it in as an extra target with fixed routes, because the automatic route picker is tuned to the competitors' URL shapes:

```bash
EXTRA='{"ours":"http://localhost:3000/"}' ROUTES='{"section":"http://localhost:3000/news","article":"http://localhost:3000/news/<slug>","special":{"shortnews":"http://localhost:3000/short-news"}}' SPECIALS=8 node crawl.mjs ours
```

NDTV returns 403 to a headless browser. Run it in a visible Chrome window: `HEADED=1 CHANNEL=chrome node crawl.mjs ndtv`.

---

## 8. Decisions

Answered by the product owner on 10 October 2026. The plan above already reflects them.

| Question | Decision | Effect on the plan |
|---|---|---|
| Devanagari logo and symbol? | Yes. | Design a Devanagari wordmark with a symbol and use it in the header, footer, favicon and share image. Keep the Latin wordmark as the secondary lockup for the English edition. Schedule the design in Phase 0 so Phase 1 ships with it. |
| Video or short video? | Video yes; short video dropped. | Phase 2 includes a video hub and home-page video block. No reels or short-video format. |
| Which states first? | All states are covered. Uttar Pradesh and Delhi lead, then the large states. | Sets the order of the state-wise block, the footer state row and the section-page district chips. |
| Ads | No AdSense account yet. Ads come later, once the site has enough content. | Hide every ad slot for now (Phase 0). Keep `AdSlot` and its reserved heights in the code for the day ads are switched on. The ADSENSE-READINESS checklist still applies before applying. |
| Who writes "मुख्य बातें"? | The CMS drafts them; an editor reviews. | Add a three-item field to the article in the CMS with a "draft" action and a required approval before publish. |

---

## 9. Implementation status

All four phases have a working implementation on branch `ui/review-implementation`. Measured with the same crawler against the demo seed (33 stories with photographs).

| Measure (mobile, 412×839) | Before | After | Target |
|---|---|---|---|
| Sticky top chrome while scrolling | 211px | 53px | at most 56px |
| Lead headline starts at | 738px | 220px | at most 350px |
| Home page length | 5.9 screens | 13.2 screens | 12–15 |
| Home page links | 93 | 198 | at least 200 |
| Photographs on the home page | 0 | 32 | — |
| Layout shift | 0 | 0 | under 0.05 |

### Phase 0 and 1

- Header: only the logo row and nav are sticky; the logo row slides out on a phone while scrolling down. Date line with the last-updated time. Devanagari logo with a rising-sun mark (provisional artwork).
- Nav highlights the current section. Breaking news is shown once and sits after the lead on a phone. The lead carries up to three linked sub-headlines.
- Home: one strip per nav section in alternating layouts, state-wise block, swipeable short news, video band, web-story row, photo strip, rates strip, election board, quiz.
- Article: breadcrumb, photo under the standfirst, one compact control row, "मुख्य बातें", in-body "ये भी पढ़ें", follow buttons, next story, more from the section, desktop rail.
- Section and city pages: pagination, a rail, and state chips on राज्य.
- Footer: state links, social icons, RSS, the editorial-policy line.
- Hindi: no letter-spacing on labels, 16–17px list headlines, Hindi clock times, Hindi names for 267 districts and their towns (Uttar Pradesh, Delhi, Bihar, Madhya Pradesh, Rajasthan, Haryana, Uttarakhand, Jharkhand).
- Photographs: a hero image is required to publish; stories without one show a branded card, not an empty box.
- Ads: slots render nothing while ads are off; no in-article ad under five paragraphs.

### Phase 2

- **Formats.** An article is `standard`, `live`, `photo` or `video`. Live adds a timeline and `LiveBlogPosting` data; photo adds a gallery; video adds a player that loads YouTube only on tap. Cards show a LIVE, play or photo badge.
- **Hubs:** `/video` and `/photos`.
- **Web stories:** a CMS collection, a listing at `/web-stories`, and each story served as an AMP story.
- **Short news card view:** `/short-news?view=cards`, one item per screen.
- **Local utilities:** weather for the reader's city (Open-Meteo, proxied and cached), plus gold, silver, petrol, diesel and mandi prices entered by the desk. The strip hides itself when the figures are more than two days old.

### Phase 3

- **Notifications:** service worker, a soft prompt after the second story read, and subscription storage in the API.
- **Listen:** reads the story aloud with the device's Hindi voice.
- **Election board:** switched on from the CMS for counting day.
- **Quiz:** one dated question a day at `/quiz` and on the home rail.
- **Search:** headline suggestions while typing, and trending topics on the empty page.
- **Installable app:** manifest, icons, and an offline page.

### What still needs a person

| Item | What is needed |
|---|---|
| Sending notifications | A VAPID key pair and a sender job. The prompt stays hidden until `NEXT_PUBLIC_VAPID_PUBLIC_KEY` is set. |
| Logo | The mark is drawn in code and the spelling "न्यूज़ोदय" is assumed. Replace with designed artwork. |
| Hindi names | 458 districts outside the eight states above still show English names. Add them to `infra/seed/geo/names-hi.json`. |
| "मुख्य बातें" drafts | The draft takes the first sentence of the first three paragraphs. It is a starting point; an editor must edit and approve before anything is shown. |
| Demo content | The photos are stock images from Lorem Picsum and the stories, rates and election figures are invented. Development only. |
| Video hosting | Videos play from a YouTube link or a direct file URL. Decide where newsroom video is hosted. |
| AMP validation | The web-story markup follows the AMP story format but has not been run through the AMP validator. |
| Mobile app | The Expo app is untouched by this work. |
| Production migration | The CMS migration `20261010_082959_ui_review_formats` and the API migration `0001` must be run on any other database. |
