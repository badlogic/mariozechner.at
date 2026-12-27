// Figures for the Pi Roam post, after Pi Roam's own tour ("Show me around"): each figure is a stage with one
// sentence and its caption per step, and a canvas whose items (places as boxes, things as squares, parties, wires)
// glide from one step's layout to the next. Plain DOM and SVG, no dependencies. Icons: Material Symbols (Apache-2.0),
// as Elanor ships them, inlined by the post as window.RS_ICONS.
(function () {
    "use strict";

    const ICONS = window.RS_ICONS || {};
    const SVG_NS = "http://www.w3.org/2000/svg";

    function icon(name) {
        const svg = document.createElementNS(SVG_NS, "svg");
        // An icon is its path, or "viewBox|path" where it isn't Material's usual box.
        const [box, d] = (ICONS[name] || ICONS.extension || "").includes("|") ? ICONS[name].split("|") : ["0 -960 960 960", ICONS[name] || ICONS.extension || ""];
        svg.setAttribute("viewBox", box);
        svg.setAttribute("aria-hidden", "true");
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", d);
        svg.append(path);
        return svg;
    }

    function el(tag, cls, text) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // A polyline through `points`, its corners rounded.
    function roundedPath(points, radius) {
        let d = `M${points[0][0]} ${points[0][1]}`;
        for (let i = 1; i < points.length - 1; i++) {
            const [px, py] = points[i - 1];
            const [cx, cy] = points[i];
            const [nx, ny] = points[i + 1];
            const inLen = Math.hypot(cx - px, cy - py);
            const outLen = Math.hypot(nx - cx, ny - cy);
            const r = Math.min(radius, inLen / 2, outLen / 2);
            const ax = cx - ((cx - px) / inLen) * r;
            const ay = cy - ((cy - py) / inLen) * r;
            const bx = cx + ((nx - cx) / outLen) * r;
            const by = cy + ((ny - cy) / outLen) * r;
            d += `L${ax} ${ay}Q${cx} ${cy} ${bx} ${by}`;
        }
        const last = points[points.length - 1];
        return d + `L${last[0]} ${last[1]}`;
    }

    // ---------------------------------------------------------------------------------------------
    // The stage: a card (sentence, caption), a canvas of items laid out per step, and Back / Next.

    function createStage(root, { width, height, steps, nav = true }) {
        const card = el("div", "rs-card");
        const sentence = el("div", "rs-sentence");
        const caption = el("div", "rs-caption");
        card.append(sentence, caption);
        const viewport = el("div", "rs-viewport");
        const canvas = el("div", "rs-canvas");
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        const wires = document.createElementNS(SVG_NS, "svg");
        wires.setAttribute("class", "rs-wires");
        wires.setAttribute("width", String(width));
        wires.setAttribute("height", String(height));
        canvas.append(wires);
        viewport.append(canvas);
        root.append(card, viewport);

        const back = el("button", "", "Back");
        const next = el("button", "rs-next", "Next");
        const dots = el("div", "rs-dots");
        if (nav && steps.length > 1) {
            const bar = el("div", "rs-nav");
            bar.append(back, dots, next);
            root.append(bar);
        }

        const nodes = new Map();
        let step = 0;
        let started = false;

        function fit() {
            const available = root.clientWidth - 24;
            const scale = Math.min(1, available / width);
            canvas.style.transform = `scale(${scale})`;
            viewport.style.width = `${width * scale}px`;
            viewport.style.height = `${height * scale}px`;
        }
        new ResizeObserver(fit).observe(root);
        fit();

        function setText(node, text) {
            if (node.textContent === text) return;
            node.textContent = text;
            node.classList.remove("rs-swap");
            void node.offsetWidth;
            node.classList.add("rs-swap");
        }

        function render() {
            const s = steps[step];
            setText(sentence, typeof s.sentence === "function" ? s.sentence() : s.sentence);
            setText(caption, typeof s.caption === "function" ? s.caption() : s.caption || "");
            const specs = s.layout();
            const seen = new Set();
            for (const spec of specs) {
                seen.add(spec.id);
                let node = nodes.get(spec.id);
                const fresh = node === undefined;
                if (fresh) {
                    node = make(spec);
                    nodes.set(spec.id, node);
                } else {
                    node.classList.remove("rs-leave");
                }
                update(node, spec, fresh);
            }
            for (const [id, node] of nodes) {
                if (seen.has(id) || node.classList.contains("rs-leave")) continue;
                node.classList.add("rs-leave");
                setTimeout(() => {
                    if (node.classList.contains("rs-leave")) {
                        node.remove();
                        nodes.delete(id);
                    }
                }, 450);
            }
            back.disabled = step === 0;
            next.textContent = step === steps.length - 1 ? "Start over" : "Next";
            dots.replaceChildren(
                ...steps.map((_, i) => {
                    const dot = el("i");
                    if (i === step) dot.dataset.on = "";
                    dot.addEventListener("click", () => go(i));
                    return dot;
                }),
            );
        }

        function make(spec) {
            if (spec.kind === "wire") {
                const path = document.createElementNS(SVG_NS, "path");
                path.setAttribute("class", "rs-wire");
                wires.append(path);
                return path;
            }
            const kinds = { box: "rs-box", square: "rs-sq", avatar: "rs-av", chip: "rs-chip", button: "rs-btn", text: "rs-text" };
            const node = el(spec.kind === "button" ? "button" : "div", `rs-item ${kinds[spec.kind]}`);
            node.addEventListener("click", () => node._spec && node._spec.onclick && node._spec.onclick());
            canvas.append(node);
            return node;
        }

        function update(node, spec, fresh) {
            node._spec = spec;
            if (spec.kind === "wire") {
                const d = roundedPath(spec.points, 7);
                node.setAttribute("d", d);
                if (spec.tone) node.dataset.tone = spec.tone;
                else delete node.dataset.tone;
                if (fresh && !reduced()) {
                    const length = node.getTotalLength();
                    node.style.strokeDasharray = `${length}`;
                    node.style.strokeDashoffset = `${length}`;
                    node.animate([{ strokeDashoffset: length }, { strokeDashoffset: 0 }], {
                        duration: 700,
                        delay: spec.delay || 250,
                        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                        fill: "forwards",
                    }).onfinish = () => {
                        node.style.strokeDasharray = "";
                        node.style.strokeDashoffset = "";
                    };
                }
                return;
            }
            const start = fresh && spec.from ? spec.from : spec;
            node.style.left = `${start.x}px`;
            node.style.top = `${start.y}px`;
            node.style.width = `${spec.w}px`;
            node.style.height = `${spec.h}px`;
            if (fresh && spec.from) {
                void node.offsetWidth;
                setTimeout(() => {
                    node.style.left = `${spec.x}px`;
                    node.style.top = `${spec.y}px`;
                }, spec.fly || 350);
            }
            if (fresh) {
                node.classList.add("rs-enter");
                node.style.animationDelay = `${spec.delay || 0}ms`;
            }
            if (spec.light) node.dataset.light = spec.light;
            else delete node.dataset.light;
            if (spec.tone) node.dataset.tone = spec.tone;
            else delete node.dataset.tone;
            if (spec.onclick) node.dataset.clickable = "";
            else delete node.dataset.clickable;
            if (spec.title) node.title = spec.title;
            else node.removeAttribute("title");
            const key = JSON.stringify([spec.kind, spec.icon, spec.label, spec.sub, spec.text, spec.badge, spec.color, spec.shape, spec.letter, spec.disabled]);
            if (node._key === key) return;
            node._key = key;
            switch (spec.kind) {
                case "box": {
                    const label = el("div", "rs-box-label", spec.label);
                    if (spec.sub) label.append(el("span", "", spec.sub));
                    node.replaceChildren(label);
                    break;
                }
                case "square": {
                    const parts = [spec.text !== undefined ? el("div", "rs-sq-num", spec.text) : icon(spec.icon)];
                    if (spec.badge) {
                        const badge = el("span", "rs-badge");
                        badge.dataset.badge = spec.badge;
                        badge.append(icon(spec.badge === "check" ? "check" : "visibility"));
                        parts.push(badge);
                    }
                    if (spec.label) parts.push(el("div", "rs-sq-name", spec.label));
                    node.replaceChildren(...parts);
                    break;
                }
                case "avatar": {
                    node.dataset.shape = spec.shape || "circle";
                    const face = el("div", "rs-av-face", spec.icon ? undefined : spec.letter);
                    if (spec.icon) face.append(icon(spec.icon));
                    face.style.width = `${spec.h}px`;
                    face.style.height = `${spec.h}px`;
                    face.style.background = `var(--rs-${spec.color})`;
                    const text = el("div", "rs-av-text", spec.label);
                    if (spec.sub) text.append(el("span", "", spec.sub));
                    node.replaceChildren(face, text);
                    break;
                }
                case "button":
                    node.textContent = spec.label;
                    node.disabled = !!spec.disabled;
                    break;
                default:
                    node.textContent = spec.text || spec.label || "";
            }
        }

        function go(index) {
            step = (index + steps.length) % steps.length;
            if (steps[step].enter) steps[step].enter();
            render();
        }

        back.addEventListener("click", () => go(step - 1));
        next.addEventListener("click", () => go(step + 1));

        // Sends a dot along a wire (`reverse`: from its end) in `ms`, resolving when it arrives.
        function pulse(id, reverse, tone, ms = 520) {
            const path = nodes.get(id);
            if (!path || path.classList.contains("rs-leave")) return Promise.resolve();
            const dot = document.createElementNS(SVG_NS, "circle");
            dot.setAttribute("class", "rs-dot");
            dot.setAttribute("r", "5");
            if (tone) dot.style.fill = `var(--rs-${tone})`;
            wires.append(dot);
            const length = path.getTotalLength();
            const duration = reduced() ? 1 : ms;
            return new Promise((resolve) => {
                const begin = performance.now();
                function frame(now) {
                    const t = Math.min(1, (now - begin) / duration);
                    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                    const point = path.getPointAtLength((reverse ? 1 - eased : eased) * length);
                    dot.setAttribute("cx", String(point.x));
                    dot.setAttribute("cy", String(point.y));
                    if (t < 1) requestAnimationFrame(frame);
                    else {
                        dot.remove();
                        resolve();
                    }
                }
                requestAnimationFrame(frame);
            });
        }

        function flash(id) {
            const node = nodes.get(id);
            if (!node || reduced()) return;
            node.animate(
                [{ boxShadow: "0 0 0 2px var(--rs-canvas), 0 0 0 5px var(--rs-blue)" }, { boxShadow: "0 0 0 2px transparent, 0 0 0 0 transparent" }],
                { duration: 600, easing: "ease-out" },
            );
        }

        // Plays the first step once the figure scrolls into view, so its arrival is seen.
        new IntersectionObserver(
            (entries, observer) => {
                if (!entries.some((e) => e.isIntersecting) || started) return;
                started = true;
                observer.disconnect();
                go(0);
            },
            { threshold: 0.35 },
        ).observe(root);

        return { render, pulse, flash, go };
    }

    // ---------------------------------------------------------------------------------------------
    // Figure 1: your Pi. Things, places, agents, people and groups, roles, capabilities.

    function initWorld(root) {
        const S = 40;
        const GLOBAL = [
            { id: "provider", icon: "key", name: "Anthropic", what: "model provider", ticks: [["Read", 1, "people"], ["Use", 1, "agents"], ["Configure", 4]] },
            { id: "machine", icon: "computer", name: "This device", what: "machine", ticks: [["Read", 1, "people"], ["Work", 1, "agents"]] },
            { id: "defaults", icon: "settings", name: "Session defaults", what: "settings", ticks: [["Read", 1], ["Edit", { people: 3, agents: 4 }]] },
            { id: "tools", icon: "terminal", name: "Coding tools", what: "settings", ticks: [["Read", 1], ["Edit", { people: 3, agents: 4 }]] },
            { id: "agentsmd", icon: "description", name: "AGENTS.md files", what: "settings", ticks: [["Read", 1], ["Edit", { people: 3, agents: 4 }]] },
            { id: "skills", icon: "build", name: "Skills", what: "settings", ticks: [["Read", 1], ["Edit", { people: 3, agents: 4 }]] },
        ];
        const PROJECT = [{ id: "instructions", icon: "edit-square", name: "How Mario writes", what: "instructions", ticks: [["Read", 1], ["Edit", { people: 3, agents: 4 }]] }];
        const SESSION = [
            { id: "draft", icon: "description", name: "draft.md", what: "document", ticks: [["Read", 1], ["Write", 2]] },
            { id: "widget", icon: "widgets", name: "Live counter", what: "widget", ticks: [["Read", 1], ["Write", 2]] },
        ];
        const PLACES = ["global", "project", "session"];
        const THING_PLACE = {};
        for (const t of GLOBAL) THING_PLACE[t.id] = 0;
        for (const t of PROJECT) THING_PLACE[t.id] = 1;
        for (const t of SESSION) THING_PLACE[t.id] = 2;
        const ALL = [...GLOBAL, ...PROJECT, ...SESSION];

        const parties = {
            mario: { name: "Mario", type: "person", owner: true, grants: {} },
            armin: { name: "Armin", type: "person", grants: { session: 2 } },
            cristina: { name: "Cristina", type: "person", grants: {} },
            earendil: { name: "Earendil", type: "group", members: ["armin", "cristina"], grants: { project: 1 } },
            agent: { name: "Pi", type: "agent", grants: { session: 3 } },
        };
        let selected = "armin";

        // A party's own role at one place: its grant there, or one of its groups'.
        function own(party, place) {
            let rung = party.grants[place] || 0;
            for (const g of Object.values(parties)) {
                if (g.type === "group" && g.members.some((m) => parties[m] === party)) rung = Math.max(rung, g.grants[place] || 0);
            }
            return rung;
        }
        function roleAt(party, index) {
            if (party.owner) return 4;
            let rung = 0;
            for (let i = 0; i <= index; i++) rung = Math.max(rung, own(party, PLACES[i]));
            return rung;
        }
        // Opened through the session: a role from below the thing's own place reaches it at most as a Participant.
        function roleOn(party, thing) {
            return Math.max(roleAt(party, THING_PLACE[thing.id]), Math.min(roleAt(party, 2), 2));
        }
        function granted(party, thing) {
            const rung = roleOn(party, thing);
            const who = party.type === "agent" ? "agents" : "people";
            return thing.ticks
                .filter(([, at, only]) => (!only || only === who) && rung >= (typeof at === "number" ? at : at[who]))
                .map(([name]) => name);
        }
        function badgeOf(party, thing) {
            const ticks = granted(party, thing);
            if (ticks.length === 0) return undefined;
            return ticks.some((t) => t !== "Read") ? "check" : "eye";
        }

        // Layout, in canvas pixels.
        const G = { x: 16, y: 14, w: 446, h: 392 };
        const P = { x: 32, y: 108, w: 414, h: 282 };
        const SS = { x: 48, y: 196, w: 382, h: 178 };
        const strip = (i) => ({ x: (700 - 280) / 2 + i * 48, y: 170 });
        const inGlobal = (i) => ({ x: 32 + i * 48, y: 46 });

        function things(phase, party) {
            const specs = [];
            const showCaps = phase >= 6 && party;
            const add = (t, pos, delay) => {
                const badge = showCaps ? badgeOf(party, t) : undefined;
                const ticks = showCaps ? granted(party, t) : [];
                specs.push({
                    id: t.id,
                    kind: "square",
                    icon: t.icon,
                    x: pos.x,
                    y: pos.y,
                    w: S,
                    h: S,
                    delay,
                    light: showCaps ? (badge ? (badge === "check" ? "active" : "on") : "dim") : "on",
                    badge,
                    label: phase >= 2 && THING_PLACE[t.id] > 0 ? t.name : undefined,
                    title: showCaps ? `${t.name} (${t.what}): ${ticks.length ? ticks.join(", ") : "nothing"}` : `${t.name} (${t.what})`,
                });
            };
            GLOBAL.forEach((t, i) => add(t, phase === 0 ? strip(i) : inGlobal(i), phase === 0 ? 120 + i * 110 : 0));
            if (phase >= 2) {
                add(PROJECT[0], { x: 48, y: 140 }, 500);
                add(SESSION[0], { x: 64, y: 228 }, 700);
                add(SESSION[1], { x: 144, y: 228 }, 800);
            }
            return specs;
        }

        function places(phase) {
            const specs = [];
            if (phase >= 1) specs.push({ id: "g", kind: "box", ...G, label: "Global", delay: 0 });
            if (phase >= 2) {
                specs.push({ id: "p", kind: "box", ...P, label: "mariozechner.at", sub: "project", delay: 150 });
                specs.push({ id: "s", kind: "box", ...SS, label: "Write the blog post", sub: "session", delay: 300 });
            }
            return specs;
        }

        function agent(phase, party) {
            if (phase < 3) return [];
            return [
                {
                    id: "agent",
                    kind: "avatar",
                    shape: "square",
                    icon: "smart-toy",
                    color: "coral",
                    x: 64,
                    y: 306,
                    w: 250,
                    h: S,
                    label: "Pi, the session's agent",
                    sub: phase >= 5 ? "Editor of its session" : "a party, like a person",
                    light: phase >= 6 ? (selected === "agent" ? "active" : "dim") : undefined,
                    onclick: phase >= 6 ? () => pick("agent") : undefined,
                    delay: 200,
                },
            ];
        }

        function people(phase) {
            if (phase < 4) return [];
            const light = (key) => (phase >= 6 ? (selected === key ? "active" : "dim") : undefined);
            const click = (key) => (phase >= 6 ? () => pick(key) : undefined);
            const roleSub = (key, plain) => (phase >= 5 ? plain : undefined);
            return [
                { id: "mario", kind: "avatar", letter: "M", color: "blue", x: 490, y: 30, w: 200, h: 36, label: "Mario", sub: roleSub("mario", "owner: Admin everywhere") || "owner", light: light("mario"), onclick: click("mario"), delay: 0 },
                { id: "earendil", kind: "avatar", shape: "square", icon: "group", color: "calamine", x: 490, y: 124, w: 200, h: 36, label: "Earendil", sub: roleSub("earendil", "Viewer of the project") || "a group", light: light("earendil"), onclick: click("earendil"), delay: 300 },
                { id: "armin", kind: "avatar", letter: "A", color: "coral", x: 518, y: 196, w: 180, h: 32, label: "Armin", sub: roleSub("armin", parties.armin.grants.session === 2 ? "Participant in the session" : "Viewer in the session") || "member", light: light("armin"), onclick: click("armin"), delay: 150 },
                { id: "cristina", kind: "avatar", letter: "C", color: "yellow", x: 518, y: 264, w: 180, h: 32, label: "Cristina", sub: "member", light: light("cristina"), onclick: click("cristina"), delay: 220 },
            ];
        }

        function lines(phase) {
            const specs = [];
            if (phase >= 4) {
                specs.push({ id: "m1", kind: "wire", tone: "faint", points: [[508, 160], [508, 212], [518, 212]], delay: 400 });
                specs.push({ id: "m2", kind: "wire", tone: "faint", points: [[508, 160], [508, 280], [518, 280]], delay: 450 });
            }
            if (phase >= 5) {
                specs.push({ id: "r-mario", kind: "wire", points: [[490, 48], [G.x + G.w, 48]], delay: 100 });
                specs.push({ id: "r-earendil", kind: "wire", points: [[490, 142], [P.x + P.w, 142]], delay: 250 });
                specs.push({ id: "r-armin", kind: "wire", points: [[534, 228], [534, 244], [476, 244], [476, 300], [SS.x + SS.w, 300]], delay: 400 });
            }
            return specs;
        }

        function pick(key) {
            selected = key;
            stage.render();
        }

        function capsCaption() {
            const party = parties[selected];
            const groups = { check: [], eye: [], none: [] };
            for (const t of ALL) {
                const ticks = granted(party, t);
                if (ticks.length === 0) groups.none.push(t.name);
                else if (ticks.some((x) => x !== "Read")) groups.check.push(`${t.name} (${ticks.filter((x) => x !== "Read").join(", ")})`);
                else groups.eye.push(t.name);
            }
            const parts = [];
            if (groups.check.length) parts.push(`changes or uses ${groups.check.join(", ")}`);
            if (groups.eye.length) parts.push(`reads ${groups.eye.length === ALL.length - groups.check.length ? "the rest" : groups.eye.join(", ")}`);
            if (!parts.length) parts.push("sees nothing here");
            const who = party.type === "agent" ? "The agent" : party.name;
            const extra =
                party.type === "agent"
                    ? " Settings need Admin for agents, so it can't rewrite its own prompt."
                    : selected === "armin"
                      ? " Through the session, things from above reach him at most as a Participant."
                      : "";
            return `${who} ${parts.join(" and ")}.${extra} Click another party.`;
        }

        const steps = [
            {
                sentence: "Your Pi is made of things.",
                caption: "A model provider, a machine, session defaults, coding tools, AGENTS.md files, skills. Each comes from a plugin.",
                layout: () => things(0),
            },
            {
                sentence: "Things live in places. Global is your first.",
                caption: "What lives in a place shapes the place and everything below it.",
                layout: () => [...places(1), ...things(1)],
            },
            {
                sentence: "Places nest.",
                caption: "A project in Global, a session in the project, each with things of its own. Global's things work in all of them.",
                layout: () => [...places(2), ...things(2)],
            },
            {
                sentence: "Every session has an agent.",
                caption: "The agent is a party, like a person. It can start subagents.",
                layout: () => [...places(3), ...things(3), ...agent(3)],
            },
            {
                sentence: "People join your Pi, and form groups.",
                caption: "You own your Pi. Others come in through an invite.",
                layout: () => [...places(4), ...things(4), ...agent(4), ...people(4), ...lines(4)],
            },
            {
                sentence: "Roles connect parties to places.",
                caption: "Viewer, Participant, Editor, Admin. A role at a place holds for everything below it.",
                layout: () => [...places(5), ...things(5), ...agent(5), ...people(5), ...lines(5)],
            },
            {
                sentence: "A role decides what each party may do.",
                caption: capsCaption,
                enter: () => (selected = "armin"),
                layout: () => [...places(6), ...things(6, parties[selected]), ...agent(6), ...people(6), ...lines(6)],
            },
        ];

        const stage = createStage(root, { width: 700, height: 420, steps });
    }

    // ---------------------------------------------------------------------------------------------
    // Figure 2: one counter on three hosts.

    function initHosts(root) {
        let count = 0;
        let arminCanCount = true;
        let agentLine = "";
        let busy = false;
        let step = 0;

        const PM = { x: 16, y: 20, w: 190, h: 150 };
        const PA = { x: 16, y: 200, w: 190, h: 150 };
        const SV = { x: 250, y: 110, w: 190, h: 150 };
        const WK = { x: 484, y: 110, w: 190, h: 150 };

        function counter(id, box, size) {
            return { id, kind: "square", text: String(count), x: box.x + 18, y: box.y + 42, w: size, h: size, light: "on", title: "Live counter" };
        }

        function layout(phase) {
            const specs = [
                { id: "sv", kind: "box", ...SV, label: "Server", sub: "your machine" },
                { id: "c-sv", kind: "square", text: String(count), x: SV.x + (SV.w - 56) / 2, y: SV.y + 44, w: 56, h: 56, light: "active", title: "The counter, stored once", delay: 200 },
            ];
            if (phase >= 1) {
                specs.push({ id: "pm", kind: "box", ...PM, label: "Page", sub: "Mario's laptop", delay: 0 });
                specs.push({ id: "pa", kind: "box", ...PA, label: "Page", sub: "Armin's phone", delay: 120 });
                specs.push({ ...counter("c-pm", PM, 44), delay: 250 });
                specs.push({ ...counter("c-pa", PA, 44), delay: 350 });
                specs.push({ id: "b-pm", kind: "button", label: "+1", x: PM.x + 76, y: PM.y + 52, w: 48, h: 26, onclick: () => count1("pm", "Mario"), delay: 300 });
                if (arminCanCount) specs.push({ id: "b-pa", kind: "button", label: "+1", x: PA.x + 76, y: PA.y + 52, w: 48, h: 26, onclick: () => count1("pa", "Armin"), delay: 300 });
                else specs.push({ id: "t-pa", kind: "text", text: "Viewer: no +1", x: PA.x + 76, y: PA.y + 57, w: 100, h: 18 });
                specs.push({ id: "w-pm", kind: "wire", points: [[PM.x + PM.w, PM.y + 70], [228, PM.y + 70], [228, SV.y + 60], [SV.x, SV.y + 60]], delay: 300 });
                specs.push({ id: "w-pa", kind: "wire", points: [[PA.x + PA.w, PA.y + 70], [228, PA.y + 70], [228, SV.y + 100], [SV.x, SV.y + 100]], delay: 400 });
            }
            if (phase >= 2) {
                specs.push({ id: "wk", kind: "box", ...WK, label: "Worker", sub: "the session's agent", delay: 0 });
                specs.push({ id: "ag", kind: "avatar", shape: "square", icon: "smart-toy", color: "coral", x: WK.x + 18, y: WK.y + 42, w: 40, h: 40, label: "", delay: 200 });
                specs.push({ id: "b-wk", kind: "button", label: "Ask Pi to count", x: WK.x + 66, y: WK.y + 49, w: 112, h: 26, onclick: agentCount, disabled: busy, delay: 300 });
                specs.push({ id: "t-wk", kind: "text", text: agentLine, x: WK.x + 16, y: WK.y + 86, w: WK.w - 28, h: 30 });
                specs.push({ id: "w-wk", kind: "wire", points: [[WK.x, WK.y + 80], [SV.x + SV.w, SV.y + 80]], delay: 300 });
            }
            if (phase >= 3) {
                const chip = (id, label, box, fromX, delay) => ({ id, kind: "chip", text: label, x: box.x + box.w - 86, y: box.y + box.h - 34, w: 72, h: 22, from: { x: fromX, y: -40 }, fly: 250 + delay, delay });
                specs.push(chip("f-sv", "server.ts", SV, SV.x + 60, 0));
                specs.push(chip("f-pm", "web.tsx", PM, 300, 150));
                specs.push(chip("f-pa", "web.tsx", PA, 300, 200));
                specs.push(chip("f-wk", "worker.ts", WK, 380, 300));
            }
            if (phase >= 4) {
                specs.push({ id: "b-role", kind: "button", label: arminCanCount ? "Make Armin a Viewer" : "Make Armin a Participant", x: PA.x, y: PA.y + PA.h + 14, w: 190, h: 28, onclick: toggleArmin });
            }
            return specs;
        }

        async function fanOut() {
            await Promise.all([stage.pulse("w-pm", true), stage.pulse("w-pa", true)]);
            stage.render();
            stage.flash("c-pm");
            stage.flash("c-pa");
        }

        async function count1(from, who) {
            await stage.pulse(`w-${from}`, false);
            count += 1;
            stage.render();
            stage.flash("c-sv");
            await fanOut();
        }

        async function agentCount() {
            if (busy) return;
            busy = true;
            const call = "tools.acme__counter__\n  counter__increment()";
            for (let i = 0; i <= call.length; i += 4) {
                agentLine = call.slice(0, i);
                stage.render();
                await wait(reduced() ? 0 : 18);
            }
            agentLine = call;
            stage.render();
            await stage.pulse("w-wk", false);
            count += 1;
            stage.render();
            stage.flash("c-sv");
            await Promise.all([fanOut(), stage.pulse("w-wk", true, "calamine")]);
            agentLine = call + " ✓";
            busy = false;
            stage.render();
        }

        async function toggleArmin() {
            arminCanCount = !arminCanCount;
            await stage.pulse("w-pa", true, "yellow");
            stage.render();
        }

        const steps = [
            {
                sentence: "The world lives on the server.",
                caption: "Your Pi's server runs on your machine and stores everything. Here: one counter.",
                layout: () => layout(0),
            },
            {
                sentence: "People reach it through the page.",
                caption: "A browser tab on a laptop or a phone. Press +1: the server counts, every page follows.",
                layout: () => layout(1),
            },
            {
                sentence: "Agents reach it through their worker.",
                caption: "Each session runs its agent in a worker. The agent gets tools, not a page.",
                layout: () => layout(2),
            },
            {
                sentence: "A plugin brings a piece for each host.",
                caption: "server.ts stores and implements the counter, web.tsx draws it, worker.ts gives the agent its tool.",
                layout: () => layout(3),
            },
            {
                sentence: "One counter, one set of rules, everyone live.",
                caption: () =>
                    arminCanCount
                        ? "Count anywhere, or ask the agent. Then make Armin a Viewer and watch his phone."
                        : "Armin is a Viewer now. His page lost Write the moment it was taken away: no +1.",
                layout: () => layout(4),
            },
        ];
        const stage = createStage(root, { width: 690, height: 400, steps });
    }

    // ---------------------------------------------------------------------------------------------
    // Figure 3: the plugins that ship with Pi Roam.

    const PLUGINS = [
        ["agent-to-agent", "forum", "Agent to agent", "A session's main agent messages, asks and stops other sessions' agents, and replies to those that wrote to it.", "swp"],
        ["auth", "key", "Sign-in methods", "Sign-in flows with external services.", "sp"],
        ["backup", "cloud", "Backup", "Backup targets, uploads and restore.", "swp"],
        ["canvas", "edit", "Canvas", "Shared boards people and agents sketch on together, live, with everyone's cursors.", "swp"],
        ["chrome", "menu", "Page frame", "The app switcher and tiles, the Plugins page, a person's settings, appearance and language.", "sp"],
        ["coding", "code", "Coding", "The coding app and its workspace kinds: projects and their sessions.", "swp"],
        ["commands", "keyboard", "Commands and keys", "Commands, the command palette and keyboard shortcuts.", "sp"],
        ["context", "history", "Context tools", "The agents' tools over their own context: search their earlier messages, hand off to a fresh context.", "swp"],
        ["control", "shapes", "Plugins", "The owner's view of plugins: their state, Apply and restart, for people and agents.", "swp"],
        ["debug", "info", "Session info", "A debugging view into a session: its conversations, prompt, tools and a trace of each run.", "wp"],
        ["docs", "description", "Docs", "Tells every agent what Pi Roam is, and lets it read the docs of Pi Roam and every plugin.", "swp"],
        ["environments", "computer", "Machines", "The machine interface and This device.", "swp"],
        ["files", "folder-open", "Files", "A machine's files from a session: browsing, previews, downloads and uploads.", "swp"],
        ["git", "call-split", "Git", "Git repositories for reviews: a branch's commits, the uncommitted changes, their diffs.", "s"],
        ["harness", "smart-toy", "Agent harness", "The agent's runtime on a session's worker: the kinds' tools and parts.", "swp"],
        ["home", "apps", "Home", "The home app: the intro, a new Pi's first run, apps, Global's things and models.", "sp"],
        ["host-bridge", "computer", "Desktop app bridge", "The page's side of the channel to the desktop apps.", "sp"],
        ["html-widgets", "code", "HTML widgets", "HTML widgets the agents write, every version kept, each in a sandboxed frame of its own.", "swp"],
        ["layout", "dock-to-right", "Pane layout", "The pane grid of a page: splits, chips and moving panes.", "p"],
        ["markdown-documents", "description", "Markdown documents", "Documents agents and people write, every version kept, comments sent to the session's agent.", "swp"],
        ["mcp", "lan", "MCP servers", "Model Context Protocol servers, their sign-ins and tools.", "swp"],
        ["mentions", "forum", "Mentions", "@ people, agents and things in the composer.", "wp"],
        ["model-tools", "auto-awesome", "Model tools", "The agents' image generation and classifier tools.", "swp"],
        ["onboarding", "auto-awesome", "Build your Pi", "The tour: a walk through your real Pi for its owners.", "sp"],
        ["ports", "lan", "Port forwards", "A program on a port of a machine, reached at an address of its own.", "swp"],
        ["preferences", "settings", "Preferences", "Personal values, their controls, and the sections plugins add to a person's settings.", "sp"],
        ["prompt", "edit-square", "Prompt", "What reaches the agents' prompt: instructions, AGENTS.md files, skills and prompt templates.", "swp"],
        ["providers", "key", "Model providers", "The model provider interface and its kinds.", "swp"],
        ["public-address", "public", "Public address", "The host names this Pi answers on besides localhost.", "swp"],
        ["radius", "cloud", "Radius", "The Pi's sign-in to Radius: models, machines and remote access.", "swp"],
        ["runner", "restart-alt", "Session runner", "Runs each session's worker as a process of its own.", "sw"],
        ["search", "search", "Session search", "Search over the sessions' transcripts.", "swp"],
        ["secrets", "lock", "Secrets", "Encrypted values and recovery keys.", "s"],
        ["sessions", "chat-bubble", "Sessions", "The session workspace kind and its agent.", "swp"],
        ["shell-env", "terminal", "Shell environment", "The login shell's environment on the server's machine.", "s"],
        ["sign-in", "person", "Sign-in", "Sign-ins by token, the owner's link and the invite page.", "s"],
        ["ssh", "terminal", "SSH hosts", "SSH hosts as machines.", "swp"],
        ["subagents", "smart-toy", "Subagents", "Subagents a session's agent starts.", "swp"],
        ["terminals", "terminal", "Terminals", "A session's terminals, with the agents' terminal tools.", "swp"],
        ["things", "folder", "Workspaces", "Settings, Share, the add, invite and move dialogs, people and groups.", "p"],
        ["tools", "terminal", "Coding tools", "The coding tools read, write, edit and bash.", "swp"],
        ["transcript", "forum", "Transcript", "A conversation's transcript and the composer.", "sp"],
        ["translations", "translate", "Translations", "The built-in plugins' texts in other languages.", ""],
        ["vcs", "call-split", "Version control", "A session's changes as a review, with comments between people and the agent.", "swp"],
    ];

    function initPlugins(root) {
        let host = "";
        let picked = null;
        const HOSTS = { s: "server", w: "worker", p: "page" };
        const S = 40;
        const COLS = 11;
        const x0 = (690 - (COLS * 48 - 8)) / 2;
        function layout() {
            const specs = PLUGINS.map(([name, ic, title, , hosts], i) => ({
                id: name,
                kind: "square",
                icon: ic,
                x: x0 + (i % COLS) * 48,
                y: 10 + Math.floor(i / COLS) * 48,
                w: S,
                h: S,
                delay: i * 25,
                light: picked && picked[0] === name ? "active" : host && !hosts.includes(host) ? "dim" : "on",
                title: `${title} (pi.${name})`,
                onclick: () => {
                    picked = PLUGINS[i];
                    stage.render();
                },
            }));
            [["", "All"], ["s", "Server"], ["w", "Worker"], ["p", "Page"]].forEach(([key, label], i) => {
                specs.push({
                    id: `f-${key || "all"}`,
                    kind: "button",
                    label: host === key ? `${label} ✓` : label,
                    x: 690 / 2 - 190 + i * 96,
                    y: 220,
                    w: 88,
                    h: 28,
                    onclick: () => {
                        host = key;
                        stage.render();
                    },
                    delay: 600,
                });
            });
            return specs;
        }
        const stage = createStage(root, {
            width: 690,
            height: 256,
            nav: false,
            steps: [
                {
                    sentence: "Everything is a plugin.",
                    caption: () => {
                        if (picked) {
                            const hosts = [...picked[4]].map((h) => HOSTS[h]).join(", ") || "no code, only texts";
                            return `${picked[2]}: ${picked[3]} (${hosts})`;
                        }
                        if (host) return `The ones with a piece on the ${HOSTS[host]}. Click a square to see what it does.`;
                        return `The ${PLUGINS.length} plugins Pi Roam ships with. Click a square to see what it does.`;
                    },
                    layout,
                },
            ],
        });
    }

    // ---------------------------------------------------------------------------------------------
    // Figure 4: how Chord works. Hosts, the server's document, references, objects per principal, a reload while a call
    // runs, a server restart. The code it shows is the tutorial's counter.

    function initChord(root) {
        const PM = { x: 16, y: 20, w: 180, h: 150 };
        const PA = { x: 16, y: 214, w: 180, h: 150 };
        const SV = { x: 236, y: 20, w: 248, h: 344 };
        const WK = { x: 514, y: 117, w: 170, h: 150 };
        const REFS = { pm: PM, pa: PA, wk: WK };
        const OBJ = { pm: "m", pa: "a", wk: "w" };

        let count;
        let seen;
        let arminWrites;
        let version;
        let busy;
        let down;
        let failing;
        let note;
        let reloadNote;
        let restartNote;
        let parked;
        function reset() {
            count = 3;
            seen = { pm: 3, pa: 3, wk: 3 };
            arminWrites = false;
            version = 1;
            busy = false;
            down = false;
            failing = false;
            note = { pm: "", pa: "", wk: "" };
            reloadNote = "";
            restartNote = "";
            parked = [];
        }
        reset();

        const stepOf = (v) => (v % 2 === 1 ? 1 : 10);
        const writes = (h) => h !== "pa" || arminWrites;

        function hosts(phase) {
            const specs = [
                { id: "sv", kind: "box", ...SV, label: "Server", sub: "your machine", light: down ? "dim" : undefined },
                { id: "pm", kind: "box", ...PM, label: "Page", sub: "Mario's laptop", delay: 120 },
                { id: "pa", kind: "box", ...PA, label: "Page", sub: "Armin's phone", delay: 200 },
                { id: "wk", kind: "box", ...WK, label: "Worker", sub: "Pi, an agent", delay: 280 },
            ];
            if (phase < 2) {
                const tone = "faint";
                specs.push({ id: "l-pm", kind: "wire", tone, points: [[PM.x + PM.w, 95], [SV.x, 95]], delay: 400 });
                specs.push({ id: "l-pa", kind: "wire", tone, points: [[PA.x + PA.w, 289], [SV.x, 289]], delay: 450 });
                specs.push({ id: "l-wk", kind: "wire", tone, points: [[WK.x, 192], [SV.x + SV.w, 192]], delay: 500 });
                specs.push({ id: "t-links", kind: "text", text: "links", x: 202, y: 100, w: 40, h: 16, delay: 600 });
            }
            return specs;
        }

        function data(phase) {
            if (phase < 1) return [];
            return [
                { id: "tally", kind: "square", icon: "memory", x: 336, y: 168, w: 48, h: 48, label: "Tally", light: down ? "dim" : "on", delay: 100 },
                { id: "doc", kind: "square", text: String(count), x: 336, y: 286, w: 48, h: 48, label: "document", light: "active", delay: 250, title: "The count document, in the server's store" },
                { id: "t-doc", kind: "wire", tone: down ? "dashed" : undefined, points: [[360, 216], [360, 286]], delay: 350 },
            ];
        }

        function references(phase) {
            if (phase < 2) return [];
            const specs = [];
            const showGrants = phase >= 3;
            const views = { m: [256, 75, "Mario"], a: [256, 269, "Armin"], w: [424, 172, "Pi"] };
            for (const [o, [x, y, who]] of Object.entries(views)) {
                const h = o === "m" ? "pm" : o === "a" ? "pa" : "wk";
                specs.push({
                    id: `c-${o}`,
                    kind: "square",
                    icon: "counter-1",
                    x,
                    y,
                    w: 40,
                    h: 40,
                    label: who,
                    light: down ? "dim" : "on",
                    badge: showGrants ? (writes(h) ? "check" : "eye") : undefined,
                    title: `${who}'s Counter`,
                    delay: 150,
                });
            }
            const wire = down ? "dashed" : undefined;
            specs.push({ id: "v-m", kind: "wire", tone: wire, points: [[296, 95], [360, 95], [360, 168]], delay: 300 });
            specs.push({ id: "v-a", kind: "wire", tone: wire, points: [[296, 289], [316, 289], [316, 200], [336, 200]], delay: 350 });
            specs.push({ id: "v-w", kind: "wire", tone: wire, points: [[424, 192], [384, 192]], delay: 400 });
            specs.push({ id: "r-pm", kind: "wire", tone: wire, points: [[PM.x + PM.w, 95], [256, 95]], delay: 450 });
            specs.push({ id: "r-pa", kind: "wire", tone: wire, points: [[PA.x + PA.w, 289], [256, 289]], delay: 500 });
            specs.push({ id: "r-wk", kind: "wire", tone: wire, points: [[WK.x, 192], [464, 192]], delay: 550 });
            for (const [h, box] of Object.entries(REFS)) {
                specs.push({
                    id: `ref-${h}`,
                    kind: "square",
                    text: String(seen[h]),
                    x: box.x + 16,
                    y: box.y + 44,
                    w: 44,
                    h: 44,
                    light: down ? "dim" : "on",
                    title: "A reference to the Counter",
                    delay: 200,
                });
                if (h === "wk") {
                    specs.push({ id: "b-wk", kind: "button", label: "Ask Pi", x: box.x + 72, y: box.y + 53, w: 80, h: 26, disabled: busy, onclick: () => count1("wk"), delay: 300 });
                } else if (writes(h)) {
                    specs.push({ id: `b-${h}`, kind: "button", label: "+1", x: box.x + 72, y: box.y + 53, w: 48, h: 26, disabled: busy, onclick: () => count1(h), delay: 300 });
                }
                const line = note[h] || (showGrants ? (writes(h) ? "may increment" : "read only") : writes(h) ? "live" : "live, read only");
                specs.push({ id: `n-${h}`, kind: "text", text: line, tone: /^(finished|increment\(\) on)/.test(line) ? "blue" : undefined, x: box.x + 16, y: box.y + 100, w: box.w - 24, h: 34 });
            }
            return specs;
        }

        function controls(phase) {
            const specs = [];
            if (phase === 3) {
                specs.push({ id: "b-role", kind: "button", label: arminWrites ? "Make Armin a guest" : "Make Armin a writer", x: PA.x, y: PA.y + PA.h + 14, w: 180, h: 28, onclick: toggleArmin });
            }
            if (phase >= 4) {
                const label = failing ? `counter v${version + 1} ✗` : `counter v${version}`;
                specs.push({ id: "chip", kind: "chip", text: label, tone: failing ? "coral" : version % 2 === 1 ? "blue" : "yellow", x: 396, y: 299, w: 80, h: 22, delay: 200, title: "The plugin's code on the server" });
            }
            if (phase === 4) {
                specs.push({ id: "b-reload", kind: "button", label: "Reload the plugin", x: WK.x, y: WK.y + WK.h + 20, w: WK.w, h: 28, disabled: busy, onclick: reload });
                specs.push({ id: "b-typo", kind: "button", label: "Reload with a typo", x: WK.x, y: WK.y + WK.h + 58, w: WK.w, h: 28, disabled: busy, onclick: typo });
            }
            if (phase === 5) {
                specs.push({ id: "b-restart", kind: "button", label: "Restart the server", x: WK.x, y: WK.y + WK.h + 20, w: WK.w, h: 28, disabled: busy || down, onclick: restart });
            }
            return specs;
        }

        const layout = (phase) => () => [...hosts(phase), ...data(phase), ...references(phase), ...controls(phase)];

        const FAST = 260;

        // Everyone's reference follows the server's commit: Tally, then each principal's object, then each host.
        async function fanOut() {
            await stage.pulse("t-doc", true, undefined, FAST);
            stage.flash("tally");
            await Promise.all(["m", "a", "w"].map((o) => stage.pulse(`v-${o}`, true, undefined, FAST)));
            await Promise.all(Object.keys(REFS).map((h) => stage.pulse(`r-${h}`, true, undefined, FAST)));
            for (const h of Object.keys(REFS)) seen[h] = count;
            stage.render();
            for (const h of Object.keys(REFS)) stage.flash(`ref-${h}`);
        }

        // A call from host `h`: to its principal's object, through Tally into the document, back to everyone.
        async function call(h, flight, step) {
            if (flight) await flight;
            else await stage.pulse(`r-${h}`, false, undefined, FAST);
            await stage.pulse(`v-${OBJ[h]}`, false, undefined, FAST);
            await stage.pulse("t-doc", false, undefined, FAST);
            count += step;
            stage.render();
            stage.flash("doc");
            await fanOut();
        }

        async function count1(h) {
            if (busy) return;
            if (down) {
                note[h] = "call parked";
                parked.push(h);
                stage.render();
                return;
            }
            busy = true;
            stage.render();
            if (h === "wk") {
                const text = "tools.counter__\n  increment()";
                for (let i = 0; i <= text.length; i += 3) {
                    note.wk = text.slice(0, i);
                    stage.render();
                    await wait(reduced() ? 0 : 16);
                }
                note.wk = text;
            }
            await call(h, undefined, stepOf(version));
            if (h === "wk") note.wk = "tools.counter__\n  increment() ✓";
            else note[h] = "";
            busy = false;
            stage.render();
        }

        async function toggleArmin() {
            arminWrites = !arminWrites;
            stage.render();
            stage.flash("c-a");
            await stage.pulse("r-pa", true, "yellow");
            stage.flash("ref-pa");
        }

        async function reload() {
            if (busy) return;
            busy = true;
            const old = version;
            note.pm = `increment() on v${old}`;
            reloadNote = "";
            stage.render();
            // Mario's call is on its way when the new code lands.
            const flight = stage.pulse("r-pm", false, "blue", reduced() ? 1 : 1500);
            await wait(reduced() ? 0 : 600);
            version += 1;
            stage.render();
            for (const id of ["tally", "c-m", "c-a", "c-w"]) stage.flash(id);
            await call("pm", flight, stepOf(old));
            note.pm = `finished on v${old}, +${stepOf(old)}`;
            reloadNote = `Mario's call finished on v${old}. Same document, same references, and v${version} counts by ${stepOf(version)}. Press +1.`;
            busy = false;
            stage.render();
        }

        async function typo() {
            if (busy) return;
            busy = true;
            failing = true;
            reloadNote = `The new factory threw while staging, so nothing changed. v${version} keeps running, and the reload report names the error.`;
            stage.render();
            await wait(reduced() ? 0 : 1600);
            failing = false;
            busy = false;
            stage.render();
        }

        async function restart() {
            if (busy || down) return;
            down = true;
            restartNote = "";
            for (const h of Object.keys(REFS)) note[h] = "loading, value kept";
            stage.render();
            // While it's down, +1 stays clickable: those calls park until the reference is live again.
            await wait(reduced() ? 0 : 2400);
            busy = true;
            down = false;
            stage.render();
            stage.flash("doc");
            await Promise.all(Object.keys(REFS).map((h) => stage.pulse(`r-${h}`, true, "calamine", 420)));
            for (const h of Object.keys(REFS)) note[h] = "live again";
            restartNote = "The server read the document back from its store, and every reference was held again.";
            busy = false;
            stage.render();
            const queued = parked.splice(0);
            for (const h of queued) {
                busy = true;
                await call(h, undefined, stepOf(version));
                note[h] = "parked call ran";
                busy = false;
                stage.render();
            }
            if (queued.length > 0) {
                restartNote = "Back with the document from its store. Every reference was held again, and the parked calls ran.";
                stage.render();
            }
        }

        const steps = [
            {
                sentence: "Every process and every screen is a host.",
                caption: "The server on your machine, a worker per agent session, every tab, terminal and phone app, each linked to the server.",
                enter: reset,
                layout: layout(0),
            },
            {
                sentence: "The server keeps the canonical data.",
                caption: "The Tally object owns a document in the server's store, a SQLite file. Nobody touches it but Tally.",
                layout: layout(1),
            },
            {
                sentence: "Everyone else holds a reference.",
                caption: "Each host asks for the Counter and gets a live reference to an object on the server. Press +1, or ask Pi.",
                layout: layout(2),
            },
            {
                sentence: "Objects exist per principal.",
                caption: () =>
                    arminWrites
                        ? "Armin's grant changed. His object was rebuilt, his reference rebound, and the +1 came with it."
                        : "Mario, Armin and Pi each have a Counter of their own. Armin is a guest, so his is granted nothing and has no increment.",
                layout: layout(3),
            },
            {
                sentence: "Reload the plugin while it runs.",
                caption: () => reloadNote || "Press Reload. Mario's call is still on its way when the new code lands.",
                enter: () => {
                    reloadNote = "";
                    note = { pm: "", pa: "", wk: "" };
                },
                layout: layout(4),
            },
            {
                sentence: "Restart the server.",
                caption: () =>
                    restartNote ||
                    (down
                        ? "The links dropped. References keep their last value and wait, calls made now are parked. Try +1."
                        : "A restart is a reload of everything, so let's do one."),
                enter: () => {
                    restartNote = "";
                    note = { pm: "", pa: "", wk: "" };
                },
                layout: layout(5),
            },
        ];
        const stage = createStage(root, { width: 700, height: 420, steps });
    }

    // ---------------------------------------------------------------------------------------------
    // Figure 5: the same edit in Cordis and in Chord. A counter service with a plugin that injects it, and a counter
    // object with a page's reference; save the file and see what each keeps.

    function initSave(root) {
        const L = { x: 16, y: 16, w: 326, h: 226 };
        const R = { x: 358, y: 16, w: 326, h: 226 };
        let value = 0;
        let badgeOn = true;
        let serviceOn = true;
        let count = 0;
        let seen = 0;
        let version = 1;
        let saves = 0;
        let busy = false;
        let left = "";
        let right = "";

        function layout() {
            return [
                { id: "l", kind: "box", ...L, label: "Cordis", sub: "one process" },
                { id: "r", kind: "box", ...R, label: "Chord", sub: "a server and a page", delay: 100 },
                { id: "l-chip", kind: "chip", text: `counter.ts v${version}`, tone: version % 2 === 1 ? "blue" : "yellow", x: L.x + 30, y: L.y + 36, w: 96, h: 20, delay: 200 },
                { id: "svc", kind: "square", text: serviceOn ? String(value) : "", x: L.x + 50, y: L.y + 66, w: 56, h: 56, label: "ctx.counter", light: serviceOn ? "active" : "dim", delay: 250 },
                { id: "badge", kind: "square", icon: "extension", x: L.x + 220, y: L.y + 72, w: 44, h: 44, label: "badge", light: badgeOn ? "on" : "dim", title: "A plugin with inject: ['counter']", delay: 300 },
                { id: "w-inject", kind: "wire", tone: badgeOn && serviceOn ? undefined : "dashed", points: [[L.x + 220, L.y + 94], [L.x + 106, L.y + 94]], delay: 350 },
                { id: "t-inject", kind: "text", text: "inject", x: L.x + 140, y: L.y + 76, w: 50, h: 16, delay: 400 },
                { id: "l-log", kind: "text", text: left, x: L.x + 16, y: L.y + 150, w: L.w - 28, h: 66 },
                { id: "rp", kind: "box", x: R.x + 14, y: R.y + 40, w: 92, h: 100, label: "Page", delay: 200 },
                { id: "ref", kind: "square", text: String(seen), x: R.x + 38, y: R.y + 74, w: 44, h: 44, light: "on", title: "The page's reference", delay: 300 },
                { id: "r-chip", kind: "chip", text: `counter v${version}`, tone: version % 2 === 1 ? "blue" : "yellow", x: R.x + 132, y: R.y + 46, w: 82, h: 20, delay: 200 },
                { id: "obj", kind: "square", icon: "counter-1", x: R.x + 151, y: R.y + 74, w: 44, h: 44, label: "Counter", light: "on", delay: 300 },
                { id: "doc", kind: "square", text: String(count), x: R.x + 246, y: R.y + 68, w: 56, h: 56, label: "document", light: "active", delay: 350 },
                { id: "w-ref", kind: "wire", points: [[R.x + 82, R.y + 96], [R.x + 151, R.y + 96]], delay: 400 },
                { id: "w-doc", kind: "wire", points: [[R.x + 195, R.y + 96], [R.x + 246, R.y + 96]], delay: 450 },
                { id: "r-log", kind: "text", text: right, x: R.x + 16, y: R.y + 150, w: R.w - 28, h: 66 },
                { id: "b-count", kind: "button", label: "+1 on both", x: 350 - 124, y: 256, w: 116, h: 30, disabled: busy, onclick: plus, delay: 500 },
                { id: "b-save", kind: "button", label: "Save the file", x: 350 + 8, y: 256, w: 116, h: 30, disabled: busy, onclick: save, delay: 550 },
            ];
        }

        async function plus() {
            if (busy) return;
            busy = true;
            value += 1;
            left = `counter.increment() // ${value}`;
            stage.render();
            stage.flash("svc");
            await stage.pulse("w-ref", false, undefined, 280);
            await stage.pulse("w-doc", false, undefined, 280);
            count += 1;
            stage.render();
            stage.flash("doc");
            await stage.pulse("w-doc", true, undefined, 280);
            await stage.pulse("w-ref", true, undefined, 280);
            seen = count;
            right = `counter.increment() // ${seen}`;
            busy = false;
            stage.render();
            stage.flash("ref");
        }

        async function save() {
            if (busy) return;
            busy = true;
            saves += 1;
            // Cordis: the old fiber is disposed, and with it every plugin that injected its service.
            serviceOn = false;
            badgeOn = false;
            left = "counter disposed\nbadge disposed, it injects counter";
            // Chord: the plugin's objects restart on the new code.
            version += 1;
            right = `demo.counter restarting on v${version}`;
            stage.render();
            stage.flash("obj");
            await wait(reduced() ? 0 : 900);
            value = 0;
            serviceOn = true;
            badgeOn = true;
            left = "counter disposed\nbadge disposed, it injects counter\nnew counter, badge applied, value 0";
            right = `demo.counter restarted on v${version}\ndocument kept, count ${count}\nreference still live, ${seen}`;
            busy = false;
            stage.render();
            stage.flash("svc");
            stage.flash("badge");
        }

        const stage = createStage(root, {
            width: 700,
            height: 296,
            nav: false,
            steps: [
                {
                    sentence: "The same counter, the same edit.",
                    caption: () =>
                        saves === 0
                            ? "Count a few times, then save the file."
                            : "Cordis started the counter and the plugin that injects it from a clean slate. Chord restarted the object, and the document and the page's reference stayed.",
                    layout,
                },
            ],
        });
    }

    const inits = { world: initWorld, hosts: initHosts, plugins: initPlugins, chord: initChord, save: initSave };
    for (const node of document.querySelectorAll("[data-rs]")) inits[node.dataset.rs](node);
})();
