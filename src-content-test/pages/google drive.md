---
layout: ../layouts/MarkdownLayout.astro
title: "Google Drive Media"
description: "Checks that public Google Drive file links become media embeds"
---

These files live in a public Google Drive folder. The Markdown source uses ordinary image links to each file's sharing URL. Drive's own preview player is used for videos, so even large files that normally show a virus-scan warning can be played here.

![Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing)

The `<style>` marker sizes the iframe wrapper, just like a local game embed:

<style="width:50%;">![Sized Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing)

Two Drive videos on one line sit side by side at equal height:

![Left Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing) ![Right Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing)

Drive video, image, and audio can share a row:

![Row Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing) ![Row image](/media-content-test/example.svg) ![Row audio](/media-content-test/critikal.mp3)

A folder URL is deliberately left alone because only single files are embedded:

![Folder](https://drive.google.com/drive/u/0/folders/1mjxf3y-525ORNelU7ZwC7u8OFFGwv9CU)
