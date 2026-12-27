<%
	meta("../../meta.json")
	meta()
	const path = require('path');
	url = url + "/posts/" + path.basename(path.dirname(outputPath)) + "/";
	const roamPath = path.dirname(inputPath) + '/media/';
	const roamCss = require('fs').readFileSync(roamPath + 'roam.css', 'utf8');
	const roamJs = require('fs').readFileSync(roamPath + 'roam.js', 'utf8');
	const roamIcons = require('fs').readFileSync(roamPath + 'roam-icons.json', 'utf8');
%>
<%= render("../../_partials/post-header.html", { title, image, url, description, caption, date }) %>

<style><%= roamCss %></style>

<h1 class="toc-header">Table of contents</h1>
<div class="toc">
%%toc%%
</div>

<!-- DICTATION STARTS HERE -->
<!--
NOTES FOR NEXT TIME (Mario, 2026-12-27):
- Intro section still needs fixing.
- Chord section: pick the opening line. Options:
  1. Chord lets you build apps out of plugins that hot reload, spread across a server and every screen that connects to it.
  2. Chord is the foundation Pi Roam stands on: an app framework where everything is a plugin, every plugin can be swapped while the app runs, and the app spans many processes and screens.
  3. Chord is what makes Pi Roam malleable: apps made of plugins that reload live, running across many hosts at once.
- Dig deep into Chord vs. Cordis: many people said Pi Roam is "just DeepSeek Harness"; it isn't. Friendly tone, Cordis is excellent for what DSH uses it for, we had a bigger vision. Don't mention the size difference or the formal proof.
- Sequencing: likely "How Chord works" (basic principles, with code showing how easy it is, where everything lives) BEFORE "Chord vs. Cordis".
- Facts from the comparison: DSH vendors its own Cordis fork (@deepseek-ai/cordis 4.3.0, pinned to upstream rc.12, backports plus DSH patches, maintained by Cordis's author); DSH's HMR is a dev feature, off in headless/SDK/ACP builds; Cordis is one process (DSH joins a separate browser Cordis app via its own RPC); Cordis reload restarts dependents from a clean slate; no principals in Cordis (DSH added an owner-only check); persistence/versioning left to the app.
- The old draft (concepts, figures, counter code) is in _old-draft.md for reuse.
-->

Back in September, my little family and I went to Disneyland, which has since become an annual tradition. I left my laptop at home.

I was in the final stretch of finishing [pi-durable](https://github.com/earendil-works/pi/tree/main/packages/durable). At night, when everybody went to sleep, I kind of missed pi and working on Durable, its design and its architecture.

## Genesis of a grave mistake

So I did the next best thing. I installed [Termux](https://termux.dev), and inside Termux I installed pi, so I could run pi on my Android phone. Using pi through Termux on an Android phone is painful, though. Phones are not made for terminal use.

One thing led to another, and suddenly I had a little server built on pi-durable running on my phone, plus a [PWA](https://en.wikipedia.org/wiki/Progressive_web_app). It looked pretty okay, and now I could work on all my stuff on my phone. That's how Pi Mobile was born.

<video src="media/android-native.mp4" poster="media/android-native.jpg" controls muted playsinline preload="metadata" style="max-width: 360px; display: block; margin: 0 auto;">
</video>
<p class="text-xs italic text-center" style="color: var(--dimmed-text-color);">From <a href="https://x.com/badlogicgames/status/2106855108680024232">the original tweet</a>.</p>

So there I was, with my little pi-durable based Pi Mobile running directly in Termux on my phone. I could use all kinds of command line tools through Termux, including Git and Node. The agent could even read some of the phone's state and control parts of the phone, which was nice. But the phone obviously has limited compute, so eventually I added a way to connect any of my machines to Pi Mobile, like my laptop, my Hetzner box, my Mac Mini and my gaming PC.

I made it so the agents could switch machines, moving from one to another depending on whatever they needed at that point in time.

Then came the remaining bells and whistles, like MCP support and, last, subagents that actually persist and that I can talk to directly if I need to. The main agent in a session is basically my coordinator, and its subagents are the builders and reviewers. The common pattern. That worked pretty nicely, and pi-durable made it easy, since subagents are basically free there.

Then I added a file view and a diff view, both showing the contents of the folder the agent currently works in. I added widgets, which are basically Claude's or ChatGPT's artifacts. The agent writes a bunch of HTML, CSS and JavaScript, which gets shown in an iframe. Except that in my case, both the agent and I could manipulate and observe the widget, so we could collaborate on it, like on an ad hoc canvas.

I added agent-to-agent tools, so the subagents and the main agent in a session could talk to each other. Then more agent-to-agent tools, so sessions could talk to each other and coordinate. That's quite helpful when they work on the same repository without worktrees, which I sometimes do. Silly old me.

And finally, I wanted to share the fun. Having other people in a session helps. I feel less lonely with the stupid machine, and they can take over and prompt away while I do other stuff. So I added session sharing with a chat mode, where the agent only takes a turn when someone mentions it, like a bot in a Slack channel, instead of replying to every message.

Obviously, for that last part to work, I had to expose my little Pi Mobile server to the internet through a tunnel, which I did with [ngrok](https://ngrok.com). I even shared a session with Twitter, and [130 people](https://x.com/badlogicgames/status/2106401167915757634) were in that single session at one point, all served from my phone. That was quite fun.

<figure>
<img src="media/multiplayer-phone.jpg" loading="lazy" style="max-width: 360px; display: block; margin: 0 auto;">
<figcaption>A shared session on Pi Mobile, served from my phone through ngrok (<a href="https://x.com/badlogicgames/status/2106383122183196709">tweet</a>).</figcaption>
</figure>

I built most of this in two days, at night at Disneyland, on my phone, inside Pi Mobile, the good old pi-fashioned way. Everything that changed was immediately hot reloaded, courtesy of Chord.

## Chord, stealing from the best

Chord is a package that lets you build apps from hot-reloadable plugins distributed across multiple hosts.

When I slopped together Pi Mobile at Disneyland, Chord was largely experimental and not in its final form. Chord is obviously not without peers. While I was busy working on pi-durable all summer, a lot of cool people built their own takes on malleable agents. My internet friend [Sawyer Hood](https://x.com/sawyerhood) built [bb](https://getbb.app), an agentic IDE that builds itself. [Tianyi Cui](https://x.com/tianyi) and his team at DeepSeek built [DeepSeek Harness](https://www.deepseek.com/en/harness) on top of [Cordis](https://github.com/cordiverse/cordis). But there are obviously some differences.

On a side note, [Armin](https://lucumr.pocoo.org) and I had the good fortune to have a call with [Tianyi Cui](https://x.com/tianyi), where we exchanged war stories. What pi was for malleable TUI coding agents, DeepSeek Harness became for GUI agents. We hope to collaborate more in the future, around things like code mode, standards and so on.

This is an extremely competitive industry, and the big labs close themselves off and act like the enemy of everybody else. We have found a niche where smart people work right next to us, and each of us shares what we learn while figuring out the best way to make this technology work. I think this is how the industry should actually work.

### Chord vs. Cordis

Chord and Cordis share a concept. Both are application frameworks where you compose an app from plugins that can be hot reloaded, and in both, a plugin's effects belong to the runtime, so removing a plugin cleans up after it without the plugin author writing an uninstall path. Cordis is excellent at what DeepSeek Harness uses it for. We just had a bigger vision of what we wanted the system to do, and that took a different design.

- **One app across many hosts.** Cordis lives inside one process. DeepSeek Harness runs two separate Cordis apps, a Node host and a browser client, and connects them with an RPC layer of its own. In Chord, one app spans the server, a worker per session and every connected page. Everybody holds live references to the same objects, and the same contract works locally and across the network.
- **Hot reload that keeps running.** When a Cordis service reloads, everything that depends on it restarts from a clean slate, and in-memory state is gone unless something longer-lived holds it. In DeepSeek Harness, hot reload is a development feature that's off in the headless, SDK and ACP builds. In Chord, a reload swaps a plugin's code in the running app. Stored data, connections and references survive, calls already running finish on the old code, and consumers keep their references and simply see the new code. If the new code fails, the old code keeps running.
- **Who is calling.** Cordis has no notion of the caller. DeepSeek Harness added an owner-only check to its RPC layer. In Chord, every call carries its principal, objects exist per principal, and admission, permissions and revocation are part of the framework. That's what makes multi-user sharing possible in Pi Roam.
- **Data that outlives the code.** Chord comes with a store, documents, tables, live queries and persisted jobs, and every contract, document and job carries a version with migrations. Hosts running different versions during a rollout get a visible mismatch instead of wrong data. Cordis leaves persistence and versioning to the app.

### How Chord works

<!-- TODO: illustrate where everything lives -->
A host, in our lingo, is a process on some machine, a web page, a TUI or a mobile app. A central server coordinates the hosts and stores the canonical data. That data is synchronized to all connected hosts, so everybody sees the same world, and everybody mutates it through the server.

<script>window.RS_ICONS = <%= roamIcons %>;</script>
<script><%= roamJs %></script>

<%= render("../../_partials/post-footer.html", { title, url }) %>
