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
- Plan (Mario): finish the four paragraphs of "Chord, stealing from the best" first. Then explain bottom up, one thing at a time: Chord's primitives (use the many examples in packages/chord/test/examples; an agent that knows Chord drafts little code examples), then the things-and-workspaces layer Pi Roam built on top (things, workspaces/places, registries; everything in Pi Roam is that), each with comparisons to Cordis.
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

Chord is a package in the [pi repository](https://github.com/earendil-works/pi/tree/main/packages/chord) that lets you build apps from hot-reloadable plugins distributed across multiple hosts. When I slopped together Pi Mobile at Disneyland, Chord was largely experimental and not in its final form.

Chord and Pi Roam are obviously not without peers. While I was busy working on pi-durable all summer, a lot of cool people built their own takes on malleable agents. My internet friend [Sawyer Hood](https://x.com/sawyerhood) built [bb](https://getbb.app), an agentic IDE that builds itself. [Tianyi Cui](https://x.com/tianyi) and his team at DeepSeek built [DeepSeek Harness](https://www.deepseek.com/en/harness) (DSH for short) on top of [Cordis](https://github.com/cordiverse/cordis), which is the closest to Chord overall.

Both projects are seriously impressive, and I dug deep into how they work. Under the hood, they're quite different beasts from Chord and Pi Roam. More on that below. First, the people.

I got to know Sawyer through his work on his browser agent, [Do Browser](https://dobrowser.io), while I was building my own, [Sitegeist](https://sitegeist.ai). We mostly interacted through Twitter and Twitter DMs, and shared some insights into the new, exciting space of browser agents, which is now all but dead. Sawyer then went on to build the magnificent bb.

[Armin](https://lucumr.pocoo.org) and I had the good fortune to have a call with [Tianyi Cui](https://x.com/tianyi), where we exchanged war stories. What pi was for malleable TUI coding agents, DeepSeek Harness became for GUI agents. We hope to collaborate more in the future.

<figure>
<img src="media/tianyi-armin.jpeg" loading="lazy" style="max-width: 480px; display: block; margin: 0 auto;">
<figcaption>Armin: "DSH is definitely very inspiring :)" Tianyi: "Pi has always inspired us too! DSH ❤️ Pi"</figcaption>
</figure>

In an extremely competitive industry like ours, it's refreshing to meet people like Tianyi and Sawyer, who share the same goal as us, making this technology work for as many people as possible, as openly as possible. The animosity and closed-offness of a few big players is not how this industry should work, especially if we believe the grand vision of the industry, where we all become post-economic creatures, shepherded by godlike machine intelligence.

Everything is a remix. Just like DSH was inspired by pi, we draw inspiration from projects and people we feel are our peers, and not just technologically. So thanks to Tianyi and team, and to Sawyer, for sharing in the open and collaborating, instead of made-up animosity, walled gardens and bad marketing stunts.

### How Chord works

A host, in our lingo, is a process on some machine, a web page, a TUI or a mobile app. A central server coordinates the hosts and stores the canonical data. That data is synchronized to all connected hosts, so everybody sees the same world, and everybody mutates it through the server.

That's easier to show than to explain, so let's build a counter, bottom up. Everything below is real code that I ran or type-checked against Chord's source while writing this, and the [examples](https://github.com/earendil-works/pi/tree/main/packages/chord/test/examples) in the repository go deeper on every topic.

Everything in a Chord app is an object, and every object has a type, called a contract. A contract is plain data that every host can import. Here's one with a piece of state and a method:

```ts
import { allow, constant, createHost, defineDocument, defineFacet, hostKind, int, local, method, obj, remote } from "@earendil-works/chord";

type P = { kind: "person"; id: string } | { kind: "server" }; // who calls, more on that below
const Server = hostKind("server");

const Tally = local("demo.tally", {
  version: 1,
  params: {},
  members: { count: int(), add: method() },
});
```

`local` means the object is only used on the host it lives on. Empty `params` means there's exactly one per host. The schemas are JSON Schema underneath, so Chord checks every call against them.

An object keeps its data in documents. A document is a named JSON value you change in transactions. With `persist: true` it goes into the host's store, a SQLite file, and outlives the process.

```ts
const Count = defineDocument("count", {
  schema: obj({ n: int() }),
  version: 1,
  initial: () => ({ n: 0 }),
  persist: true,
  checkpointWhen: (_value, _ops, { deltasSinceBase }) => deltasSinceBase >= 100,
});
```

Changes are stored as deltas, and every hundredth one as a fresh base.

A facet is a plugin's code for one kind of host. It says which types it serves and how to build their objects.

```ts
const counter = defineFacet<P>((host) => {
  host.serve(Tally, (_params, self) => {
    const doc = self.document(Count);
    return {
      count: self.derive([doc], ([d]) => d.n),
      add: async (ctx) => {
        await doc.change((d) => void d.n++, ctx);
        return null;
      },
    };
  });
});
```

The factory only declares. It's synchronous and opens nothing, and Chord activates the object once someone asks for it. That's what lets Chord run the factory again when the code changes. `count` is a derive, recomputed whenever the document changes.

Now we need a host to run the facet on, the server.

```ts
import { openStore, sqliteBackend } from "@earendil-works/chord";
import { BACKGROUND_CONTEXT as ctx } from "@earendil-works/chord/context";
import { openNodeSqliteDatabase } from "@earendil-works/chord/sqlite/node";

const store = await openStore(sqliteBackend(await openNodeSqliteDatabase("pi.db")), ctx);
const server = createHost<P>({ address: Server(), principal: { kind: "server" }, store, onError: console.error });
await server.load([{ name: "counter", facet: counter }], ctx);

const tally = await server.get(Tally, {}, ctx);
await tally.add(ctx);
console.log(tally.count.value); // 1
```

`get` never hands you the object. You get a reference, live once `get` resolves, and it keeps the object alive until you release it. Every call takes a `ctx`, which carries cancellation and telemetry.

So far, that's one process. For a browser tab to use the counter, it needs a contract that's `remote` and says which host its objects live on.

```ts
const Counter = remote("demo.counter", {
  version: 1,
  params: {},
  hostAddress: () => Server(),
  state: { count: int() },
  methods: { increment: method() },
  ticks: { write: { gives: ["increment"] } },
});
```

A tick is a right an object can grant. This one, `write`, gives the `increment` method. The server facet serves `Counter` next to `Tally`, as a thin view over it, and an admission decides what each caller gets.

```ts
host.serve(
  Counter,
  (_params, _principal, _admitted, self) => {
    const tally = self.get(Tally, {});
    return { count: tally.count, increment: (ctx) => tally.add(ctx) };
  },
  {
    admit: (_params, principal) =>
      constant(principal.kind === "person" && principal.id === "armin" ? allow({}) : allow({ granted: ["write"] })),
  },
);
```

The page is a host too. It has no address, since nobody can send a request to a browser tab. It connects to the server and asks.

```ts
import { webSocketLink } from "@earendil-works/chord";

const page = createHost<P>({ onError: console.error });
page.connect(webSocketLink(new WebSocket("/chord")), { principal: { kind: "server" } }, ctx);
await page.load([], ctx);

const counter = await page.get(Counter, {}, ctx);
await counter.increment?.(ctx);
console.log(counter.count.value); // 2, and it follows every commit on the server
```

Who the page is isn't the page's to say. The server authenticated the WebSocket when it came in and stamped that principal on the link, with `server.accept(link, { principal: { kind: "person", id: "mario" } }, ctx)`. Every call from that page carries it.

That principal is part of the object's identity. Mario and Armin each get a `Counter` of their own on the server, and so does every other principal, like the agent in its worker. All of them read the one `Tally`. A reference only has the members its grant gives, which is why `increment` is optional in the types. With one page signed in as Mario and one as Armin:

```ts
mario.increment; // a function
armin.increment; // undefined, and a forged call fails with forbidden at the server
```

Here the admission is a constant. In Pi Roam it's a derive over the roles in the store, so when I make Armin an Editor, his object is rebuilt, his reference rebinds and the button shows up, while his page stays open. Taking access away entirely is `host.revoke`, which ends that principal's objects and closes their links.

A plugin is a folder with one facet per kind of host it runs on. The server, each session's worker, every tab and every terminal load the facets of their kind.

```text
plugins/counter/
  contract.ts   Tally and Counter, imported by every facet
  server.ts     serves them
  web.tsx       a panel in every browser tab
  tui.ts        a line in every terminal
  worker.ts     a tool for each session's agent
```

The web facet can be React. `useHold` holds a reference while the component is mounted, and `useLive` gives it back while it's live, with exactly the members this person was granted.

```tsx
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { useHold, useLive, useWatch } from "@earendil-works/chord/react";

function CounterPanel() {
  const counter = useLive(useHold(Counter, {}));
  const count = useWatch(counter?.count);
  const increment = counter?.increment;
  return (
    <button disabled={increment === undefined} onClick={() => increment?.(BACKGROUND_CONTEXT)}>
      {count ?? "…"}
    </button>
  );
}

export default defineFacet((_host, self) => {
  self.contribute(Panels, { title: "Counter", Component: CounterPanel }); // Panels: a registry of the app's
});
```

Now change `d.n++` to `d.n += 10` and save. The server rebuilds the plugin, a few milliseconds of esbuild, and rolls it out host by host. On each host, that's a reload.

```ts
const report = await server.reload([{ name: "counter", facet: counterV2 }], ctx);
// report.objects: demo.tally restarted, demo.counter restarted twice (Mario's and Armin's)
```

Every live object of the plugin restarts on the new code. Everything that isn't code survives. The document is still there, the links stay up, and Mario's and Armin's references never notice, except that the counter now counts by ten. A call that was running when the reload landed finishes on the old code, and the calls after it wait for the new one. If the new code throws, the old code keeps running and the report says why. What doesn't survive is whatever lived in the old code's memory. So state goes into documents and tables, a component's `useState` goes into `usePageState`, and things like a file watcher close and open again.

Here's all of it in one place. Click through, count, make Armin a writer, reload the plugin in the middle of a call, and restart the server.

<div class="rs" data-rs="chord"></div>
<p class="rs-figcaption">The tutorial's counter on four hosts. From the third step on, everything is clickable.</p>

That's Chord. In Pi Roam you never write the wiring above. Its base code starts the server, a worker per session, the routes between them, sign-in and the plugin watcher. Every thing, workspace and agent in Pi Roam is built from these pieces.

### Chord vs. Cordis

[Cordis](https://github.com/cordiverse/cordis) is the work of [Shigma](https://github.com/shigma), and DeepSeek Harness is Cordis all the way down. The model adapter, the tool registry, the session log, even the agent loop are Cordis plugins. DSH carries its own copy, `@deepseek-ai/cordis` 4.3.0, which is upstream's 4.0.0-rc.12 plus a meticulously logged list of backports and patches. Shigma himself syncs upstream changes into it. It's a pin, not a fork in anger.

Chord and Cordis start from the same idea. An app is a composition of plugins, and a plugin's effects belong to the runtime, so unloading a plugin cleans up after it without its author ever writing an uninstall path. In Chord, `host.serve` and `self.contribute` are those effects. In Cordis, everything is built on one primitive, and it's a lovely one.

```ts
ctx.effect(() => {
  const timer = setInterval(() => console.log("tick"), 1000);
  return () => clearInterval(timer);
});
```

Every registration comes with its own undo, and Cordis runs the undos when the plugin goes, in reverse order where order matters. There's a lot more in Cordis I admire.

- **Services by name.** A plugin declares `inject: ["counter"]` and waits until somebody provides `ctx.counter`. Load order falls out of the dependencies, and a plugin missing one simply waits, pending, until it shows up.
- **Events as middleware.** A `waterfall` listener gets a `next()` and wraps every listener after it, a `bail` stops at the first listener that answers. DSH runs its tool pipeline and its policies on these.
- **Isolation.** `ctx.isolate("shell")` gives part of the plugin tree its own instance of a service, so two groups can each see a differently configured `shell`.
- **Configuration in place.** A plugin can take a new configuration without restarting, and when a provider changes, only the dependents whose dependency actually changed start again.
- **HMR on save.** A plugin's fiber knows everything the plugin did, so replacing a module is a dispose and a load. No accept boundaries to annotate.

Where we differ is what we wanted to build on top. Cordis composes one process, and it's marvelous at that. Pi Roam is one app spread over a server, a worker per session and every screen that's connected, used by several people and their agents at once, with data that has to outlive every version of the code. So let's put a tiny counter through four things that happen in Pi Roam every day. Here it is in Cordis. The Chord one is the tutorial's.

```ts
class Counter extends Service {
  value = 0;
  constructor(ctx: Context) {
    super(ctx, "counter");
  }
  increment() {
    return ++this.value;
  }
}

const badge = Object.assign(
  (ctx: Context) => {
    console.log("badge: apply, counter at", ctx.counter.value);
    ctx.effect(() => () => console.log("badge: disposed"));
  },
  { inject: ["counter"] },
);
```

**You save the file.** In Cordis, HMR disposes the counter's fiber, and every plugin that injected `counter` goes with it. Then everything loads again on the new code. I counted twice, then did what HMR does on save, which is disposing the old fiber and loading the plugin again.

```text
badge: apply, counter at 0
value 2
badge: disposed
badge: apply, counter at 0
value after reload 0
```

That's by design, and a good design. A clean slate is always consistent, needs no migration code and works for any plugin. The Cordis paper is upfront about the trade-off. A component's own in-memory state survives a reload only if it lives in a longer-lived dependency. DSH builds on this carefully. It recomposes the plugin tree when you install or update a plugin in its Plugin Manager or change the profile. Watching source files is opt-in, and the headless, SDK and ACP bundles turn the HMR entry off by default. A replacement that fails to start stays down until its files are fixed.

In Chord, the count isn't the code's. It's in a document, so a reload restarts the objects on the new code and leaves the document, the links and the references alone. Calls that are running finish on the old code, and a broken build keeps the old code running. That's how Pi Roam ships every plugin change, including the ones an agent makes to your running Pi while you watch. The price is discipline. Factories are synchronous and only declare, state lives in documents and tables and never in a closure, and values you hand to Chord are never mutated.

<div class="rs" data-rs="save"></div>
<p class="rs-figcaption">Count, then save. Cordis's counter starts fresh along with the plugin that injects it. Chord's object restarts, its document and the page's reference stay.</p>

**You open it in a browser.** Cordis lives in one process. To go further, each process runs a Cordis context of its own and something links them over RPC, a pattern the Cordis paper describes as a service broker. DSH does exactly that. The browser runs a second Cordis app with its own plugin tree, and DSH's own layer, Typert, connects it to the Node host. A host service marks the methods the browser may call, and a build step generates a typed client.

```ts
// DSH, on the host
class CounterService extends TypertRemoteService {
  value = 0;
  constructor(ctx: Context) {
    super(ctx, "counter");
  }
  @Remote("increment")
  increment() {
    return ++this.value;
  }
}

// DSH, in the browser's Cordis app
await ctx.remote.counter.increment();
```

It's typed end to end, and it works well. Live data needs a stream method or an event on top, and the browser's plugins have a loading mechanism of their own.

In Chord, the page is a host of the same app. It asks for the same contract the server serves and gets a live reference, so `counter.count.value` is the server's count, always. When the link drops, references keep their last value, calls wait, and everything is held again once the page reconnects. A web facet reloads in place too. The page fetches the one script that changed and keeps what's on screen.

**Armin joins.** `ctx.counter` doesn't know who's calling. Cordis does have access control, but it's about code. `inject` is a capability a plugin asks for, and interception can hand one plugin a read-only view of a service. People aren't Cordis's business, so DSH adds them in its gateway. Every call names its peer. The owner is never checked, and for anyone else the gateway asks `ctx.remoteAccess.decide()`, against roles and bindings the app's packages register. On top of that, the experimental Liveshare shares a session with colleagues through a separately deployed relay, with viewing or bounded writing as tiers.

In Chord, the principal is part of the object's identity, as in the tutorial. Mario, Armin and Pi each get their own `Counter`, the admission decides what each one is granted, and a reference only has what its grant gives. Admissions are live, so a role change rebuilds Armin's object while his page stays open, and `host.revoke` ends his objects and closes his links. The agent is a principal like any person, so the same rules hold for Pi. That's where Pi Roam's sharing and roles come from.

**A year later.** Cordis leaves persistence and versioning to the app. DSH built its own storage packages, schema-checked records in versioned units, on JSON files or SQLite. Chord comes with a store, with documents and tables that commit in the same transactions, live queries, and persisted jobs that resume after a crash. Every contract, document and table carries a version. A provider keeps serving older consumers through `accepts`, tables migrate with `evolveTable`, and a tab still running last week's code keeps working, or waits with a visible "contract mismatch" instead of getting wrong data.

None of this makes Cordis any less of an achievement. Its reversible effects are the cleanest take on plugin lifecycles I've seen, and DSH shows how far you can push it. For composing a process, it's exactly right. We wanted one more step, one app across many hosts, many people and many years, and that step is Chord.

<script>window.RS_ICONS = <%= roamIcons %>;</script>
<script><%= roamJs %></script>

<%= render("../../_partials/post-footer.html", { title, url }) %>
