---
layout: ../layouts/MarkdownLayout.astro
title: "Google Drive Media"
description: "Checks that public Google Drive file links become media embeds"
---

This video is hosted in a public Google Drive folder. The Markdown source uses an ordinary image link to the file's sharing URL:

![Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing)

The `<style>` marker also works on Drive media. This is the same file, sized to half width:

<style="width:50%;">![Sized Awesome Video](https://drive.google.com/file/d/1Fxw7uMU3qeuvJpwKv6aWrNsSEL4BFwlP/view?usp=sharing)

A folder URL is deliberately left alone because only single files are embedded:

![Folder](https://drive.google.com/drive/u/0/folders/1mjxf3y-525ORNelU7ZwC7u8OFFGwv9CU)
