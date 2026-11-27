---
layout: ../layouts/MarkdownLayout.astro
title: ""
description: "Personal site and notes"
---

<above-banner>![\[Game goes here\]](aa)
<above-banner># Welcome to my personal page

To the side is a software development resume, but this is also a place where you
can play games I've made, or book me as a jazz pianist or tutor.

The site's development will definitely be work-in-progress for a while. I prefer
to call this an "evolving landscape". I'll be treating it
like one of my game projects, with little secrets and surprised all over the
place.

As a game developer, I like make experiences out of unusual and surprising
systems. As a programmer, I like to make said systems and make them work.

As a tutor, I use the game design experience to find what makes students tick,
and design exercises that appeal to their interests, as much as the subject asks
them to step out of their comfort zone.

As a pianist, I like blues and old jazz the most, but I also play a lot of latin,
and I'll definitely be posting all my Danilo Perez charts here.

# Welcome to my personal page (for programmers)
The central conceit of this site is that it uses a custom extended markdown
syntax powered by remark and astro. The build chain compiles the markdown to
ugly, ugly html, then embeds it into astro components to render them on screen.

Custom tags allow me to embed images, videos, and html out of line or inline, and use custom styling on those elements.
Along with some other features I add when I get bored.
The main advantage is avoiding html and css, which are simply less egonomic than markdown
and overly for keeping simple articles. I've also been using markdown to write
personal notes for years, both via github and obsidian. This way, I can import
some of those notes directly.

The main page and sidebar took two afternoons between work and tutoring to set up with Big Pickle.
Like most vibecoded projects, it seems to work pretty well. 
Alongside this, I am doing a no-AI project with lexers and asts, so my hope is
to come back to remark when that project is done and learn how it works.

As for the exact degree of AI use. You can rest easy knowing AI was not even
permitted to touch the content of this page. Using a custom build flag, the website switches to running in "--test" mode
when an agent is working on it, which hosts a completely different set of
"test content" for the purposes of abusing the custom markdown format. Using
opencode2's new-ish permissions system, the agent can't even read the actual
page content or media. Much less edit it. All content of the page was produced
by myself.

All text and code of this website is Copyright Pablo Ibarz all rights reserved.
