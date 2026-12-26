# mariozechner.at - Personal Blog & Portfolio

A minimalist personal blog and portfolio website built with **blargh**, a custom static site generator using JavaScript/EJS templating.

## Project Structure

```
.
├── src/                    # Source files
│   ├── posts/             # Blog posts (YYYY-MM-DD-title format)
│   │   └── */             # Each post directory contains:
│   │       ├── index.md   # Post content in Markdown
│   │       ├── meta.json  # Post metadata
│   │       └── media/     # Images, videos, and other assets
│   ├── _css/              # Modular CSS files
│   ├── _icons/            # SVG icons
│   ├── _partials/         # Reusable HTML templates
│   ├── components.js      # Web components (theme toggle, color band)
│   ├── index.html         # Homepage template
│   └── style.css          # Main stylesheet (imports _css files)
├── html/                  # Generated output (git-ignored)
├── publish.sh             # Build & deployment script
└── docker/                # Server-side Docker configuration
```

## Common Tasks

### Add a New Blog Post
When the user asks to create a new blog post, scaffold it immediately by following these steps. Do NOT ask for confirmation, just create the files.

1. Check today's date first: `date +%Y-%m-%d`
2. Create directory: `src/posts/YYYY-MM-DD-post-title/media/` (use short slugs)
3. Start the dev server: `nohup blargh --in src --out html --watch --serve 8080 > /tmp/blargh.log 2>&1 &`, then `open http://127.0.0.1:8080/posts/<post-slug>/`
4. Add `meta.json` (set `published` to `false` until the user says to publish):
   ```json
   {
       "title": "Post Title",
       "date": "YYYY-MM-DD",
       "image": "media/header.png",
       "caption": "Header image caption",
       "description": "SEO description",
       "published": true
   }
   ```
4. Write content in `index.md` with EJS front matter:
   ```ejs
   <%
   	meta("../../meta.json")
   	meta()
   	const path = require('path');
   	url = url + "/posts/" + path.basename(path.dirname(outputPath)) + "/";
   %>
   <%= render("../../_partials/post-header.html", { title, image, url, caption }) %>

   <h1 class="toc-header">Table of contents</h1>
   <div class="toc">
   %%toc%%
   </div>

   Your post content here...

   <%= render("../../_partials/post-footer.html", { title, url }) %>
   ```
5. Add header image (png or jpg) to `media/` subdirectory

### Code blocks with height limit
For long code blocks, wrap them in a scrollable container with fade effect:

```html
<div class="code-preview">

```typescript
// your code here
```

</div>
```

### Figures and videos
If you are asked to add an image with caption, use:

<figure>
<img src="...">
<figcaption></figcaption>
</figure>

If you are asked to add a video, you must put the closing tag on its own line:

<video src="...">
</video>

### Development Mode
```bash
# Run blargh with watch mode and local server
./dev.sh

# The site will be available at http://localhost:8080
# Changes to source files will automatically rebuild
# User can see live-updates in browser
```

### Build for Production
```bash
blargh --in src --out html
```

### Deploy to Production
```bash
./publish.sh         # Client only
./publish.sh server  # Client + restart server. Only use this if things in docker/ changed
```

## Key Features

- **Templating**: EJS-style syntax with `<%= %>` for expressions and `<% %>` for logic
- **Markdown**: Full support with HTML, code highlighting, and KaTeX math
- **Media**: Lazy-loaded images and HTML5 video support
- **RSS**: Auto-generated feed at `/rss.xml`
- **Themes**: Dark/light mode toggle with localStorage persistence
- **Responsive**: Max width 720px for optimal readability

## Template Functions

- `meta()` - Include page metadata
- `render(path, data)` - Render partial templates
- `metas(path)` - Get metadata for posts
- `rss(path, channel, items)` - Generate RSS feed

## Styling
- Atom One Dark syntax highlighting
- Custom color palette in `_css/colors.css`
- Utility classes in `_css/utilities.css`

## Special Markdown Features

- `%%toc%%` - Auto-generate table of contents (wrap in `<div class="toc">%%toc%%</div>`)
- `<q-l href="..."></q-l>` - Styled external links, only used on landing page!
- Standard GitHub Flavored Markdown support

## Writing Guidelines

- NEVER use em-dashes. Start a new sentence instead.
- Avoid colons in prose. Start a new sentence, or use a comma or "like"/"since". Colons only before code blocks or lists.
- Always add <img> and <video> with lazy loading

## Dictation Workflow

When user dictates paragraphs:
- Fix grammar and spelling only
- Do NOT change tone or content
- If user asks for options or to "tighten it up": output suggestions in chat first, wait for confirmation before applying
- Apply directly to file only after confirmation