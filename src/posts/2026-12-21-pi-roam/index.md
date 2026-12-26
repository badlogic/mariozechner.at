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

<script>window.RS_ICONS = <%= roamIcons %>;</script>
<script><%= roamJs %></script>

<%= render("../../_partials/post-footer.html", { title, url }) %>
