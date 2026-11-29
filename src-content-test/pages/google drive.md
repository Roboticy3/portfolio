---
layout: ../layouts/MarkdownLayout.astro
title: "Google Drive Media"
description: "Checks that public Google Drive file links become media embeds"
---

These files live in a public Google Drive folder. The Markdown source uses ordinary image links to each file's sharing URL. Drive's own preview player is used for videos, so even large files that normally show a virus-scan warning can be played here.

![Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing)

A Google-native video uses a `docs.google.com/videos` URL in Drive's folder listing:

![Native Awesome Video](https://docs.google.com/videos/d/1CxQZOAOp9DTcGOLmDceJ056D0kjizCKphTS8ZWdndbY/edit?usp=drive_web)

The `<style>` marker sizes the iframe wrapper, just like a local game embed:

<style="width:50%;">![Sized Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing)

A folder URL is deliberately left alone because only single files are embedded:

![Folder](https://drive.google.com/drive/u/0/folders/1mjxf3y-525ORNelU7ZwC7u8OFFGwv9CU)
