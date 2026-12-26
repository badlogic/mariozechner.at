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

It's been a while since I wrote a blog post. So here I am, about seven months later, talking about a new thing we built at [Earendil](https://earendil.com).

It's called Pi Roam. We call it an experimental agentic operating system, which is a fancy way of saying: you run your own server on your own machine, and you and your agents use it together from a browser, on your desktop and on your phone. Your data stays on your machine. Your agents work on your machines. And the people you invite get exactly as much of it as you give them.

<!-- TODO Mario: the why. My guess below, rewrite in your words. -->
pi, the coding agent, lives in a terminal. One person, one machine, one session at a time. That's great for coding, and I'm not going to stop using it. But I kept wanting things a terminal can't give me. I want to check on my agents from my phone while I'm at the playground. I want to hand a session to Armin and have him poke at it while my agent keeps working. I want my agents to make things other than code: a document I can comment on, a little widget, a board we sketch on together. And I don't want to give all of that to some cloud.

So we built Pi Roam. It took a while. Roam wasn't built in a day.

This post is about the ideas behind it. Conceptually, Pi Roam is very simple, and most of this post is me trying to convince you of that, with a few toys you can click on along the way.

## The world is simple

Pi Roam's world consists of five concepts.

**Places.** Pi Roam calls them workspaces. The top one is called Global. Below it are workspaces of different kinds, like a project in the Coding app. And a session, the thing you chat with an agent in, is a place too.

**Things.** A thing is one item of some kind, and it lives in a place. A Markdown document is a thing. So is an HTML widget, a board, an SSH host, your sign-in to a model provider, the instructions that go into the agents' prompt, or a set of skills. Some things are content you use where they live. Others are configuration, which shapes the place they live in and everything below it. Put the coding tools in Global, and every session below gets them. Override them in a project, and only that project's sessions get something else.

**Persons and groups.** You own your Pi. Other people join through an invite and sign in. People can be put in groups.

**Agents.** Every session has a main agent, and that agent can start subagents. An agent is a party, just like a person.

**Roles.** Persons, groups and agents get a role at a place or on a thing: Viewer, Participant, Editor or Admin. A role at a place holds for everything below it.

And here's the trick: whatever a person can do, an agent can usually do as well. Make a document, edit it, share a widget, configure a machine. There's no separate API for agents and no separate permission system. The only thing that stops a person or an agent from doing something is their role.

What a role lets you do is defined by each kind of thing. I call these capabilities (the code calls them ticks, don't ask). A document has Read and Write. A model provider has Read for people, Use for agents, and Configure for its Admins. A place has Make, Rename, Move and Share. Each capability says from which role up you get it. And some say something different for people and agents: a person who is Editor of a project may edit its instructions, but an agent needs Admin for that. Otherwise a session's agent could rewrite its own prompt.

This is easier to show than to explain. Here's a tiny Pi, built step by step, the way the tour in Pi Roam builds yours.

<div class="rs" data-rs="world"></div>
<p class="rs-figcaption">A tiny Pi, step by step. On the last step, click a party to see what it may do.</p>

Two rules fall out of this that are worth spelling out.

First, a session's agent is Editor of its own session, and everything that comes from above reaches it at most as a Participant. So it can write the draft and make new things in its session, it can use the model provider and work on the machine you gave it, but it can't reconfigure your Pi behind your back. It only sees and changes what people gave it.

Second, the same is true for people. Invite Armin to one session as a Participant, and he can chat with the agent and edit the documents in it. He can't touch your project's settings, and he doesn't see your other sessions.

## The tour

<!-- TODO Mario: screenshots or a video of the tour. -->
Pi Roam comes with a tour that explains these basics on your real Pi. It's called "Show me around" and walks you through it in twelve steps. Pi needs a model to work, so you add a model provider. Your model needs somewhere to work, so you get This device, the computer your Pi runs on. Then the session defaults, the coding tools, AGENTS.md files and skills. Each of them is a thing, and each one flies into its place in a little box that is your Pi.

Then the box gets a session, which is a place too, inside Global. The session gets an agent, which is a thing too. The agent makes something for you. You share it. And finally you open your Pi on your phone.

By the end you've seen the whole world: things, places, people, agents, roles. That's all there is.

## Inherently multiplayer

Pi Roam isn't a single user app with sharing bolted on. Every thing is live for everyone who has it open: you in two tabs, you on your phone, Armin on his laptop, and the agents. When the agent edits a document, you see the edit as it happens. When Armin comments on it, the agent gets the comment. When you change Armin's role, his page follows at once: the edit button disappears the moment you take Write away.

Agents are just more participants in that world, following the same rules. That's what makes this work. You don't need a "collaboration mode", because there's no other mode.

## Hosts

So where does this world live? On the server, in the sense that that's where its data is stored. Your Pi's server runs on your machine and keeps everything there.

But nobody touches the server directly. A person interacts with the world through the page, the browser tab. An agent interacts with the world through its worker, a process of its own per session that runs the agent. Pi Roam calls the server, the page and the worker hosts.

A plugin that adds a kind of thing contributes to each host it needs:

- `server.ts` runs once per Pi as trusted code. It stores the thing's data and implements what can be done with it.
- `web.tsx` runs in each tab, as the person. It renders the thing and lets the person interact with it.
- `worker.ts` runs in each session's worker, as its agent. It gives the agent tools to interact with the thing.

Take an HTML widget, the kind of thing an agent writes for you: a chart, a form, a small tool. Its HTML and its state are stored on the server. The page renders it in a sandboxed frame. When you click something in it, the state on the server changes, and everyone else who has it open sees the change. And the agent gets tools to make widgets, read their state and change them. One thing, three hosts, the same data.

Here's the smallest example I can think of: a counter. Click +1 on any page, or ask the agent to count. Then make Armin a Viewer and see what happens to his phone.

<div class="rs" data-rs="hosts"></div>
<p class="rs-figcaption">One counter, three hosts. The agent holds nothing: its tool opens the counter for the call, as the agent, with the capability it needs.</p>

### A counter in four files

This is what that counter looks like as a Pi Roam plugin. First the contract, the kind of thing: its state, its method, and its capabilities. Every host imports it.

```ts
// contract.ts
import { editor, int, method, participant, str, viewer, type IdOf } from "@earendil-works/pi-roam/v1";
import { messages } from "./messages.ts";
import { counterPlugin } from "./plugin.ts";

export const CounterView = counterPlugin.view("counter");

export const CounterKind = counterPlugin.thing("counter", {
  version: 1,
  make: { atLeast: editor },
  state: { count: int() },
  methods: { increment: method() },
  ticks: {
    read: { label: messages.message("tickRead"), gives: ["count"], atLeast: viewer },
    write: { label: messages.message("tickWrite"), gives: ["read", "increment"], atLeast: participant },
  },
});

export type CounterId = IdOf<typeof CounterKind>;
export const CounterId = str<CounterId>();
```

Read gives the count and comes with Viewer. Write gives Read plus the increment, and comes with Participant. That's the whole permission model of the counter.

The server stores the count and implements the kind. Note what's missing: no check of who's calling. By the time `increment` runs, Pi Roam has already decided that the caller may.

```ts
// server.ts
import { defineFacet, int } from "@earendil-works/pi-roam/v1";
import { thingServer } from "@earendil-works/pi-roam/v1/server";
import { CounterKind } from "./contract.ts";
import { counterPlugin } from "./plugin.ts";

const Count = counterPlugin.thingValue(CounterKind, "count", { version: 1, schema: int(), empty: 0 });

export default defineFacet((host) => {
  thingServer(host, CounterKind, {
    values: [Count],
    implement: ({ thing, self }) => {
      const count = Count.at(self, thing);
      return {
        count: () => count.value,
        increment: (ctx) => count.update((n) => n + 1, ctx),
      };
    },
  });
});
```

The page renders the count, and a +1 button for those who may count. `held.data` is live: when anyone increments, every page re-renders. `held.can.write` is live too: take Write away and it becomes `undefined`, and the button goes.

<div class="code-preview">

```tsx
// web.tsx
import { Button, Stack, Text } from "@earendil-works/elanor-react";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { AddIcon, ErrorLine, type ThingViewProps, thingPage, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { CounterKind, CounterView } from "./contract.ts";
import { messages } from "./messages.ts";

export default defineFacet((_host, self) => {
  thingPage(self, CounterKind, {
    title: messages.message("kindTitle"),
    icon: AddIcon,
    views: [{ id: CounterView, title: messages.message("view"), area: "main", component: CounterScreen, read: ["count"] }],
  });
  self.contribute(Translations, messages.translations);
});

function CounterScreen({ held }: ThingViewProps<typeof CounterKind, ["count"]>) {
  const { count } = held.data;
  const write = held.can.write; // undefined without Write
  const action = useAction(held);
  const { t } = useMessages(messages);
  return (
    <Stack gap="small">
      <Text>{count}</Text>
      {write !== undefined && (
        <Button pending={action.pending} onClick={() => action.run((ctx) => write.increment(ctx))}>
          {t("increment")}
        </Button>
      )}
      <ErrorLine text={action.error} />
    </Stack>
  );
}
```

</div>

And the worker gives the agent a tool. The tool opens the counter for its call, as the agent, asking for Write. If the agent's role doesn't give it Write, the call is refused, and the agent is told what it may do instead.

```ts
// worker.ts
import { defineFacet, obj } from "@earendil-works/pi-roam/v1";
import { chord } from "@earendil-works/pi-roam/v1/worker";
import { answered, defineTool, getThingWith, thingTools } from "@earendil-works/pi-roam/v1/worker/harness";
import { CounterId, CounterKind } from "./contract.ts";

export default defineFacet((_host, self) => {
  thingTools(self, CounterKind, {
    description: "Counters: numbers people and agents count up.",
    tools: () => [
      defineTool({
        name: "increment",
        description: "Adds one to a counter you may count (`counter` from pi__things__workspace__things).",
        parameters: obj({ counter: CounterId }),
        structuredOutputSchema: obj({}),
        execute: async ({ counter }, _api, context) => {
          await chord(async (ctx) => (await getThingWith(CounterKind, counter, "write", ctx)).increment(ctx), context);
          return answered({});
        },
      }),
    ],
  });
});
```

Add a `plugin.json` with a name and a description, and a `messages.ts` with the texts people read, and that's a plugin. Every Pi that installs it gets a counter people and agents can make, share and count with, live, on desktop and phone, with roles deciding who may do what.

## Apps

What fills the page is an app. Pi Roam comes with two: Home, where you start, with a tile per app, and Coding, with your projects, their sessions and their settings. Plugins add more.

A place picks the app it opens with. So a workspace doesn't have to be a coding project. It can be a team space, a family thing, a game lab for your kid. Same world underneath: places, things, people, agents and roles. Just a different way of looking at it.

Here's one I built for my kid: a game lab. He talks to a robot, the robot makes games for him, and he plays them. It's a plugin, and it's made of nothing but the five concepts.

A game lab is a workspace of its own kind, and it opens with its own app. It's made with a handful of things: the robot (its settings, its games, and which game is on the child's screen right now), the robot rules (instructions for the agent that I, the parent, can edit), the coding tools with every tool switched off (the robot gets no files and no shell), and a speech service, so my kid can talk to the robot instead of typing. And it gets one session, the robot, where the agent lives.

<figure>
<img src="media/gamelab-things.png" loading="lazy" style="max-width: 300px; display: block; margin: 0 auto;">
<figcaption>A game lab in the sidebar: its session (Robot) and its things. Another 26 come down from above, and two from above are disabled here.</figcaption>
</figure>

The app looks different depending on who's reading it, and that's decided by roles. My kid is a Participant of the lab. He sees a round robot face with two glowing eyes that follow his voice, and his games as big buttons. Tap one, and it fills the screen.

<figure>
<img src="media/gamelab-child.png" loading="lazy">
<figcaption>The child's view: a game the robot made, the robot small in the corner as the way back.</figcaption>
</figure>

I'm an Editor of the lab, so I get the parent view: the conversation between my kid and the robot, the games he made, what's on his screen right now, and the robot's settings. I can play a game myself, put one on his screen, undo the robot's last change to a game, or hide one.

<figure>
<img src="media/gamelab-parent.png" loading="lazy">
<figcaption>The parent view: the robot's session on the left, the games on the right, and which one is on the child's screen.</figcaption>
</figure>

The robot itself is just the session's agent with a few tools from the plugin: make a game, change it, undo, put it on the screen, read its errors. It talks to my kid in short sentences and hands the actual building to a subagent, so when he interrupts it mid-sentence (he always does), only the talking stops, not the build. The games are self-contained HTML pages, each in a sandboxed frame that can load a few libraries from a CDN and can't send anything anywhere.

<!-- TODO Mario: phone video of the game lab. -->

## Everything is a plugin

Beyond a small base, everything in Pi Roam is a plugin: the apps, the kinds of things, the agents' tools and prompt, the machines agents work on, the model providers. Even the tour and the sign-in. Here are the plugins that ship with it, and which hosts each of them contributes to.

<div class="rs" data-rs="plugins"></div>

You can install other plugins from npm, a git repository or a folder. And since agents can do what people can do, your agent can write a plugin for you and load it into your running Pi, without a restart. No rebuild, no redeploy. You ask for a thing, the agent builds it, it shows up.

<!-- TODO Mario: the Discord bot and the Gondolin machine as examples, once they're done. -->

## Under the hood

Two pieces carry most of the weight. I'll write about each of them separately at some point.

**Chord** builds applications out of objects that live in several processes, the server, the workers and the browser tabs, and keep running while their plugins are reloaded. Everyone gets a live reference to an object, never the object itself, and every call carries who is calling. That's where both the multiplayer and the roles come from.

**Durable** is the agent's runtime. Conversations, model turns, tool calls and the agent's own state are committed to storage before anything is shown. If a worker dies mid-turn, it picks up where it stopped.

## Machines, and your Pi anywhere

Agents work on machines: This device, an SSH host, or a machine connected through Radius. A session picks its machine and folder, and can switch. I'm writing this post with an agent that just switched from my server to my laptop, where it runs the blog's build and gives me a live preview in a browser tab.

<!-- TODO Mario: Radius, remote access, sharing with people outside your network. -->

## In closing

<!-- TODO Mario: where it's at, how to get it, what's next. -->
Pi Roam is experimental. Things will break and change. But the world underneath is small: places, things, persons and groups, agents, and roles. Everything else is plugins on three hosts.

<script>window.RS_ICONS = <%= roamIcons %>;</script>
<script><%= roamJs %></script>

<%= render("../../_partials/post-footer.html", { title, url }) %>
