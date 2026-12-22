# Editing the website

Content is stored in this repository. Changes go live after a pull request (PR)
passes the checks and a maintainer merges it. You can do all of this in GitHub's
web editor, without installing software.

## Edit a page

1. Open `content/pages/` on GitHub, choose a `.md` file and select the pencil
   (**Edit this file**).
2. Keep the `---` lines at the top. Between them, edit `title` (the page heading)
   and `description` (the search description). Quote values containing a colon,
   for example `title: "About: our club"`. Optional `ogImage` is the path of an
   image inside `content/images/`, such as `board/jane-doe.jpg`. It sets the
   page's link-preview image, the picture shown when the page is shared on
   Facebook, Slack or in a text message. Without it, the club's default image is
   used. A wrong path fails the checks.
3. Below the second `---`, write the page copy in Markdown. Use blank lines
   between paragraphs, `##` for sections, `###` for subsections, `**bold**`,
   `-` for list items, and `[link text](https://www.mhdgc.org)` for links.
   The title already supplies the main heading; don't add a `#` heading.
   Raw HTML and Markdown image syntax are rejected. Links can start with
   `https://`, `http://`, `mailto:`, `/` (a site path) or `#` (an anchor).
4. Select **Commit changes**, choose **Create a new branch for this commit and
   start a pull request**, and describe what changed.

The Home page reads `home.md` for its welcome, `home-activities.md` for What We
Do, and `home-involved.md` for Get Involved. You can also edit them in the content
editor (see [Edit the Home page](#edit-the-home-page)). `home.md`'s `photo` is the
photo beside the welcome: `src` is its path in the repository, such as
`/content/images/home/course.jpg`, and `alt` describes what it shows. The
activities are in `home-activities.md`'s front matter, under `features`. Each starts with `- icon:`,
then `title:` and `description:` on their own lines, indented to line up with
`icon`. The icon is a name from `app/design-system/components/icon/icons.ts`, such as
`tag` or `trophy`. A name that isn't there fails the checks. An activity can end
with a link: add `link:`, then `text:` and `href:` on their own lines, indented two
more spaces. `href` is a path on the site, such as `/events` or
`/membership#how-to-join`.
Membership and About are built from sections in `membership.md` and `about.md`,
which have no Markdown body; see
[Edit the Membership and About pages](#edit-the-membership-and-about-pages).
Donate reads `donate.md` for the text above the Donate Now button and
`donate-club.md` for the section on donating to the club directly. The button's
link to the Food Bank of the Rockies fundraiser is in `app/pages/donate/donate.tsx`.
Other placeholder routes have not yet been connected to Markdown. Adding a file
alone doesn't create a URL: a developer must connect the page's route loader.

## Edit the Home page

Open the content editor at <https://www.mhdgc.org/admin> and sign in as described
in [Edit the board list](#edit-the-board-list). Under **Home page**:

- **Banner** holds the slides at the top of the page, such as the next
  tournaments, in the order they show; drag one to move it. They turn every six
  seconds until a visitor uses the arrows at its sides. Each slide has a title and a button, and
  optionally a line of details above the title (such as the date and course) and
  a tagline below it. The button's link is a path on this site, such as
  `/events`, which opens in the same tab, as does a full link to this site, or a
  full `https://` link to another site, such as the event's Disc Golf Scene page, which opens in a new tab. The
  slide's picture is either an **Illustration** drawn for the site (only First Tags
  so far; ask a developer for a new one) or an
  uploaded **Image**, such as the tournament's artwork, with alt text describing
  it and any words in it. A wide image fills the picture's area like the
  illustrations: the right half on desktops, with its left edge fading into the
  navy, and the whole slide behind the text on phones, dimmed with navy. Make it
  3:1, at least 1800 by 600 pixels, with what matters in the middle, since both
  crop its sides. A square one, such as a round badge on a transparent PNG, shows
  whole on the navy instead. Uploads are saved in
  `content/images/banners/`. Set **Last day** to the event's
  date and the slide disappears after it, Denver time. With no slides left, the
  page has no banner.
- **Welcome** holds the welcome text, the photo beside it and its alt text, and
  the search description. Upload a JPEG, PNG, WebP or AVIF original the club has
  permission to publish. It's saved in `content/images/home/`. The title isn't
  shown on the page, since the club's wordmark is the heading there, so it can't
  be edited.
- **What We Do** holds the section heading and the activity cards, in the order
  the page shows them; drag one to move it. Each has an icon, a title, a
  description and an optional link, whose path is a page on this site, such as
  `/events` or `/membership#how-to-join`.
- **Get Involved** holds the section heading and its text.

The Next up events come from the club's calendars, and From the Blog shows the two
newest blog posts (see [Write a blog post](#write-a-blog-post)). Saving and publishing
work as they do for the board list: the first save opens a pull request from a
`cms/home/<entry>` branch.

## Edit the Membership and About pages

Open the content editor at <https://www.mhdgc.org/admin> and sign in as described
in [Edit the board list](#edit-the-board-list). Under **Pages**, choose
**Membership** or **About**. Each has a **Title**, the page's main heading, a
**Search description**, and **Sections**, shown on the page in the order listed.
Select **Add Section** and pick a type, drag a section to move it, or delete one.
There are three types:

- **Text**: a heading and text, with an optional **Button** to a page on this
  site, such as `/events`. **Style** is **Plain**, or **Card** to set it on a
  raised panel, like How to Join.
- **Photo and text**: a photo beside the text, with an optional heading. **Photo
  side** puts the photo on the **Left** or **Right** on larger screens. On phones
  it's above the text either way. The photo needs alt text describing what it
  shows. Uploads are saved in `content/images/membership/` or
  `content/images/about/`.
- **Steps**: a heading, optional intro text, numbered steps with a title and a
  description each, and an optional note after them, like How Do Tag Matches Work?
  Step titles and descriptions are plain text, without bold or links.

Text is Markdown: headings inside it are `###` only, since the section's heading
is already a `##`, and photos go in a Photo and text section.

A section's optional **Anchor** lets a link go straight to it, such as
`/membership#how-to-join`, which the Home page's What We Do links to. Use
lowercase letters, digits and hyphens. Changing or removing an anchor breaks links
to it, so the checks fail until every link in the site's content is updated. The
checks read links in `content/pages/` and `content/blog/` only, so a link in the
site's code still needs a developer to update it.
Anchors must be unique on a page, and About's `contact-us` belongs to Contact Us.

On About, the board and Contact Us always follow the sections. Edit the board under
**Board**; the contact form isn't edited here. Saving and publishing work as they
do for the board list: the first save opens a pull request from a
`cms/pages/<page>` branch.

In GitHub's web editor, the sections are under `sections:` in the file's front
matter, one entry per section starting with `- type:`. Keep the file's body below
the second `---` empty: the checks fail if it has text.

## Write a blog post

Open the content editor at <https://www.mhdgc.org/admin> and sign in as described
in [Edit the board list](#edit-the-board-list). Under **Blog posts**, select
**New** and fill in:

- **Title.** The post's address is made from it when the post is first saved,
  such as `/blog/the-2015-high-plains-challenge`, and stays the same if the title
  changes later.
- **Date.** Posts show newest first, on the Blog page and on the Home page.
- **Author**, a board member. To credit someone else, add them under **Board**
  first.
- **Categories**, one or more. To add a category, add it under **Blog
  categories** first, then pick it here.
- **Media**, optional: a **YouTube video**, shown above the text, or **Photos**,
  shown below it as a grid that enlarges when pressed. A video needs its YouTube
  link and a thumbnail, which shows until someone presses play, so YouTube loads
  only then. To get the thumbnail, open
  `https://img.youtube.com/vi/VIDEO_ID/maxresdefault.jpg` with the ID from the
  link (the 11 characters after `v=` or `youtu.be/`), save it and upload it. Each
  photo needs alt text describing what it shows. Uploads are saved in
  `content/images/blog/`.
- **Text**, in Markdown. The first paragraph is the post's summary on its card
  and in search results, so start with a sentence that says what the post is
  about. Headings are `##` and `###` only, and photos go in Media, not the text.

Saving opens a pull request from a `cms/blog/<post>` branch, as for the board
list. Posts are files in `content/blog/`, so they can also be edited in GitHub's
web editor; the file's name is the post's address.

**Blog categories** lists the categories, in the order the Blog page shows them
as filters. Each has a name and a slug, the lowercase name with hyphens, such as
`tournament-news`. The slug is in filter links, such as
`/blog?category=videos`, and posts store it, so changing a slug breaks shared
links and fails the checks until every post in that category is saved with the
new one. A category with no posts gets no filter.

## Edit the board list

Edit the board in the content editor at <https://www.mhdgc.org/admin>.

1. Choose **Sign In Using Access Token** and paste a fine-grained GitHub token
   for `mile-high-disc-golf-club/mhdgc.org`, with **Contents** and **Pull
   requests** set to read and write. Your GitHub account needs Write access to
   the repository. The editor keeps the token in this browser only.
2. Open **Board**, then **Board members**. Members are listed in the order the
   About page shows them; drag one to move it.
3. Each member has a **Name**, **Roles** (one per line, or none), **Tenure** (one
   or more lines) and an optional **Photo**. Upload a JPEG, PNG, WebP or AVIF
   original the club has permission to publish. It's saved in
   `content/images/board/` with a lowercase, hyphenated name.
4. Select **Save**. The first save opens a pull request from a
   `cms/board/members` branch. Later saves add to the same PR, so its checks and
   preview update (see [Check the preview and publish](#check-the-preview-and-publish)).
5. When the preview looks right, ask a maintainer to review and merge the PR.

You can still edit `content/board.json` in GitHub's web editor. It is a JSON
array, in display order. Each entry needs `name` and `tenure` (a list of one or
more lines). `roles` is a list, which can be empty (`[]`) or left out when the
member has none; the editor leaves it out. Optional `photo` is the
photo's path in the repository, starting `/content/images/`, such as
`/content/images/board/jane-doe.jpg`. Use double quotes around keys and values,
put commas between entries, and don't put a comma after the last entry. For
example, the shape is:

```json
[
  {
    "name": "<verified name>",
    "roles": ["<verified role>"],
    "tenure": ["<verified tenure line>"],
    "photo": "/content/images/board/<filename.jpg>"
  }
]
```

Replace the angle-bracket values with verified information, or leave out `photo`
when there isn't one. Don't paste the example into the live list. It is checked on
every build. Prettier doesn't format this file, so the editor's saves and yours
can differ in layout without failing the checks.

## Events and calendars

Events come from the club's six public Google Calendars. Keep adding and editing
events in Google Calendar, as before. The website checks the calendars every 15
minutes, so a change shows on the Events page within about 15 minutes. The page
shows every occurrence of a repeating event separately, from the start of the
current month to 12 months ahead. Deleting an event, or one occurrence of a
repeating event, removes it from the page. Descriptions show as plain text and
links: bold, colors and other formatting are dropped.

`content/calendars.json` lists the calendars, in the order the Events page shows
them. Each entry needs:

- `id`: the calendar's full ID, from **Settings → Integrate calendar → Calendar
  ID** in Google Calendar, ending in `@group.calendar.google.com`. The calendar
  must be public (**Access permissions for events → Make available to public**,
  with **See all event details**).
- `name`: the name the Events page shows.
- `slug`: a short name in lowercase letters, digits and hyphens, such as
  `ladies-tags`. It appears in shared links that filter the page, such as
  `/events?cal=tags,tournaments`, so changing it breaks those links.
- `icon`: the icon's name, such as `trophy`. It must be one of the icons in
  `app/design-system/components/icon/icons.ts`. The calendars use `tag`, `tags`,
  `trophy`, `users-group`, `school` and `heart-handshake`.
- `color`: the calendar's color token, such as `event-tournaments`. It must be
  one of the `event-*` colors in `app/design-system/theme/colors.ts`, without
  `-soft` or `-ink`. There's one for each calendar.

IDs and slugs must be unique. For example:

```json
[
  {
    "id": "<calendar ID>@group.calendar.google.com",
    "name": "<calendar name>",
    "slug": "<slug>",
    "icon": "trophy",
    "color": "event-tournaments"
  }
]
```

To add a calendar, make it public first, then add an entry and ask a developer
to add an icon and an `event-*` color for it. To stop showing a calendar, remove
its entry. The list is checked on every build, and an icon or color that doesn't
exist fails the check.

The Events page shows a filter chip and subscribe links only for calendars that
have events. Each event shows its title, time, location (linked to Google Maps)
and description. For a league or tournament, put its UDisc or Disc Golf Scene
link in the event's description in Google Calendar, so the page links to it.

## Add a photo

1. Open `content/images/` on GitHub (or a folder in it, such as `board/` for
   board photos) and choose **Add file → Upload files**.
2. Upload a JPEG, PNG, WebP or AVIF original. Name it in lowercase with hyphens
   instead of spaces, such as `jane-doe.jpg`: the path you write elsewhere must
   match it exactly, capitals included.
   Keep originals here, rather than uploading pre-sized variants. Use photos the
   club has permission to publish; don't link to an external image host.
3. Commit to the same branch as your content changes. Refer to the photo by its
   path inside `content/images/` in `ogImage`, such as `board/jane-doe.jpg`, or
   by its path in the repository in a board entry's `photo`, such as
   `/content/images/board/jane-doe.jpg`. The content editor uploads board
   photos for you.
4. For a photo in a page's body, ask a developer to place `ResponsiveImage` in
   the page component with useful alt text (or empty alt text for decoration).
   Describe what the photo shows and where it should go in the PR.

When the PR's checks run, a job encodes each new photo once: it rotates it
using its orientation metadata, removes metadata, creates AVIF and WebP sizes up to
the original width, and adds a JPEG fallback (PNG for images with transparency).
It never enlarges an original. The files go to the club's image host,
`assets.mhdgc.org`, and the site links to them there. Width and height reserve
space before loading. Changing a photo makes new files; the old ones stay for
older previews.

## Check the preview and publish

On your PR, wait for the checks and the automated preview comment. Open its preview
link, check your page on a phone and a larger screen, and check links and spelling.
Push another edit to the same branch to refresh the preview. A failed check can
mean a misspelled field, missing title/description, invalid JSON or an unknown image
path; open the failed check's log for the error and edit the same branch.

Previews are available for eligible same-repository PRs after deployment setup.
Fork PRs do not receive a preview; ask a maintainer to review them and prepare one.
A preview is temporary and does not change the public site. Ask a maintainer to
review and merge the PR when it is ready. Merging to `main` deploys the site.

## For developers

`content-pipeline/` validates **all** content during Vite startup/build, even files
no route uses yet. Marked renders Markdown in Node; Zod validates strict schemas
(unknown fields fail); Sharp reads each photo's size from its header. Encoding
happens outside the build: `bun run images:upload`
([`scripts/upload-content-images.ts`](scripts/upload-content-images.ts)) encodes
missing variants and uploads them to R2, and CI runs it before every deploy. Object
keys are `v1/<first 16 hex digits of the original's SHA-256>/<width>.<format>`, so
the build can write every URL without asking R2. Bump `encodingVersion` in
`content-pipeline/images.ts` when the encoding changes. These are build dependencies. No Markdown parser, schema library or image processor
is included in the browser or Worker runtime.

Import `readPage`, `readSections`, `readBoard`, `readBanners`, `readCalendars`,
`readImage`, `readPosts`, `readPost` and `readBlogCategories` from `~/.server` in a
route loader.
Pass the result to a page as props. Use `Prose` for the HTML and `ResponsiveImage`
from `~/components` for images, passing `image`, `alt` and layout-specific `sizes`.
`readBoard()` resolves photo paths to image build output. Page metadata includes
`title`, `description`, optional `ogImage`, and `html`. In a build, the image's `src`
is the full-size JPEG or PNG on `assets.mhdgc.org` and its `sources` hold AVIF/WebP
srcsets there. `bun run dev`, and a build with `CONTENT_IMAGES=local`, serve the
unencoded originals from `/content-assets/` with no `sources`, so they need neither
R2 nor any encoding. Routes must remain prerendered. Content edits trigger a full
reload during `bun run dev`.
A page in `sectionPages` (`content-pipeline/schemas.ts`) is built from its `sections`, which
compile to `ContentSection`s with their Markdown as HTML and photos as images, and
`PageSections` in `~/components` renders them. Its `fixedAnchors` are the ids the
page's own code adds, such as About's `contact-us`, which no section may take. The
build also fails when any page or post links to a section page's anchor that
doesn't exist, as a site path or a full mhdgc.org URL. Links in the app's code aren't
checked, so keep those to `fixedAnchors`, which the About test checks the page has. To give another page sections, add it there, render `PageSections`
in its page component, and add it to the CMS's **Pages** with the shared
`*section-types`.
Blog posts (`content/blog/<slug>.md`) compile to `posts`, newest first, with their
categories resolved from `content/blog-categories.json` and their images to build
output. `readPosts()` gives cards a summary without the body. The build checks
each post's categories and media, but not that its author is still on the board,
so posts stay up after the board changes. `react-router.config.ts` prerenders a
page for each file in `content/blog`; any other `/blog/<slug>` reaches the Worker,
which renders the 404 page.
The Home banner's slides (`content/banners.json`) compile to `banners`. A missing
file means no banner. Each has an uploaded `image`, resolved like any content photo
(one at least 1.25 times as wide as it is tall fills the picture's area; a squarer
one shows whole), or names an illustration from
[`app/banner-art`](app/banner-art/index.ts), a wide SVG for desktop and a narrow one
for phones, both 3:1 and cropped to fit, so keep what matters in the middle.
[`scripts/draw-banner-art.py`](scripts/draw-banner-art.py) draws them, including the
year on First Tags' gold tag; its docstring says how to run it. To add one, draw both
there, add its name to `names.ts` and its files to `index.ts`, and offer it in the
CMS's **Banner** select. `readBanners(today)` leaves out slides whose `ends`
is before `today`, a Denver day, so the build drops ended slides and `HomeBanner`
hides any that end before the next deploy.
The Worker reads `calendars.json` through the same compiled content
(`worker/calendars.ts`), so the cron refresh and `/api/events` use the validated
list. Events themselves aren't content: the Worker fetches them from Google
Calendar at run time (see the README).

These tools were chosen because Marked produces plain HTML without a client
runtime, Zod catches malformed JSON/YAML and misspelled fields before deployment,
and Sharp supports explicit image dimensions, orientation and both modern formats
without a third-party service. Validate changes with the checks in `AGENTS.md`.

## Video thumbnails

The committed `content/images/blog/bypfs7tfhni.jpg` and
`content/images/blog/f2dkiwxatsy.jpg` thumbnails were downloaded once from YouTube's
`maxresdefault.jpg` endpoint for `BYpfS7tfhNI` and `F2DkIwXATsY` respectively
(issue #10). They were on the Home page until #44 moved the videos to blog posts.
They go through the same image pipeline as other photos; visitors make no YouTube
request until play.

## Home course photo

`content/images/home/course.jpg` was exported from the old Google Site's home page
(`https://www.mhdgc.org/home`, before the November 18, 2026 cutover) for issue #11.
It shows a basket among evergreens, with gondolas and mountains beyond. It goes
through the same responsive image pipeline as other content images.

## Membership tag photo

`content/images/membership/bag-tags.jpg` was exported from the old Google Site's
membership page (`https://www.mhdgc.org/membership`, before the November 18, 2026
cutover) for issue #12. It goes through the responsive image pipeline.

### Board photos (#13)

Copied at full resolution from the old Google Site's https://www.mhdgc.org/about on 2026-11-15. Jason Haas has no photo, as directed in #13.
Google Sites rotates its image URLs, so the URLs below may no longer resolve. They record the source on that date.

- `joel-chirhart.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQeZRwJFaqg5GsRBmYNHBfiWQFFZ9uVl0rW4QcnhkPH87xrbJf2tobhYeFb5TQMOBC-Y_mb5VUihFg_HmBSCk7EPNS7Wx2qCC5j-orLrS19HW8CCneFdC3zfGigHsJj2O6WDLt7VON5r0MIzV79Dpv4nm_Ccd1HGauUznGTNY1BV-jgZNcULayGyLSfcVuBoyNJbIkif38gV7gKqLhdAYBcE-DdiIH7fqkK_8iooR_M=s0
- `josh-kreutzer.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQf_4BQHWyA0GfigIJO2Q3uyrf4KcJsqxsbjjfhPvJophXTgQY67I6WjrtaOkLO-4i75Xoss7Pk03fegE2MLx4k26FMr8m8HqXHG5Mxb3DR39lc_WxVetRPjavwY_hwYMnMiKzml_lb4Y7e8Kb_pQlJO1DkQ0P6ffDZUYb_v33DRSBOnxqgRX7DgTQP1aD8=s0
- `jamie-simino.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQebUZhZwTZisA4ilYhXWeORQNSEDjWpEIB7AYHwuSM9qyHRRNIV6SItfcyC1ndlPvN4ySUmaYvm918gkxLkqGbaQBcL-M5x-77BNHAsLyaDPVx3oXpXdVBmX8K4bn5BudX4katf9entXHTn3vjpf8UHyhSTlkQ89aw-h3MJdlssrTFS_hADLZGkpAwaLliq9Su3zwEkPsEDnSjpfB_cpT4amZ2JTnDKvYmUsCkgxf4=s0
- `jeremy-nichols.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQdOX4QWvkjEM0b3rT4G8I7Qf4rASS-XeJHwkUZVkJ7KobfSDNJ-46puoNzJXYQMe2KKY2ioqq-ZYl4Ojij_B23ZkXA6V7yBZWTGsLDfob1MhQIUCGuVm4XLuacrE-ST6GDeILx6rUgALApsafP-6zBfXkmPzCLu9qOa6j-qGwM8TghQ3WA4yEq8GgyDVv7NUT0C4C3iINGB3c2XHKT7HzK1ylPkwte7O34RNgoh=s0
- `mike-irwin.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQepTbeCH6G0RUvUOOIH52KKmy0cOf1NCzpC479u7j36VJBqTzP8N_U_3lhbJMzaftPjJ8LSrDMxtB3VrFpFpGlivrdbuJiHfkxFTWcKXsFqYor-QbC_oTlJ7wzu69fI_z2Exr30kC7fKRJX6H7p7uFiuZ-8Ix8AVgYRDvE4ymkotrHFYrrdNl2OQjN5RdutzWEwYNF_b_R4PEZhtxsjOFLPBQM-4Lk_kxS5yu3Nc0U=s0
- `harriette-shakeri.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQcU3AOx0i1vI_gaGDBR240fqjJ0YsV9GI1iYb3cT8Zs7toY-eAayAUzJ9nH1T0O13C2Fk5IVrHqgYhviw52CLyT7wnUb07kcd0DosPJ2v7OCf9NmycutpaJfU4Jl6VD0JDOMF8oxgumI6qd6pY9zFnIA1yIjoIBpfKuTXEQ8gsVNkKgnmM5LQ-zBk_DK5U=s0
- `jim-amidon.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQdDWygNhiYY0V7RYYvErBJ2MzXwY2n9XZloO2aHJnl94tx1D72UK3GI0laR-sokZ9Koqe7zXLtmYskk8jcENYxXwsTEvncL8F7MDZP3E5UIoueIz6bYQwscL53i7XQmbbovBq_M_HDlYSmVsOjKQn9MiuHbmJTA_nQjwge_onmgsTCm6v9hZh9q_ndReo5qc84E96v5OIp4wiTHjDgJVDeHWL6suF9iWff9ZBv8=s0
- `jamie-olkowski.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQcg_ewlxiu-8MsrE-7B0w7a99dqq5YbOX2YLMQgiqRJH1QJn1c3IOj_v7u-IsxUDWCLrH0EBPNpXrEb0jtLNnIUMwuzasCwnUDEAmCsWrNbTyzVP-plUNA2JQDrXjp8QrRmcSWFU1xpKEiY72kNKK2yXPIITYqFBvws0o2xHXxTbD682Vh6-679ZUGiFVEFjit86lSlrDk7WsPSb7bkQypTLfa6cj5E02HISsT7=s0
- `sabina-arroyo.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQcwcG8nLH4cpMj0SiqEK1Q7xdoYppUsN6FJW5Rsnl5-3HiGtwcPR5A3Ohz97uV2RTsRx1uIW4UwrfUgqZ2sDQ6lNev78kYyGqGnsmG8LXvgACx9JwVQZoRcrTeW3FhEQpHe8vB4fUD_hOa_mtxbfLKcIAhe8KwissYffkIjdXjfjzGw5Awi7DYJxlfDO25Ak0u1VXdpzZvRP17MLuUdCLydfEV8ewdVjaB8mcWt-DE=s0
- `kyle-harrigan.jpg`: https://lh7-us.googleusercontent.com/sitesv-images-rt/APXyLQeLEiTXs-zyIoGfx1qM5EF_cRTtcNnaSGudvYSy2OpSUNqqfC_BB8kjB1G2DKWlzEbant6jzXYAFDWJNFh7ZKENLiR1rq7hSxW1RK1wcLNBS4XHiuipHEUj0Oz1ZVkdMWsGwZuhD70ai1eF1LxHxeCigZrnoChT8gzYREigd8g7mdMPptXtKxyj1TS7rgw=s0
