---
layout: ../layouts/MarkdownLayout.astro
title: "Banner"
description: "Banner layering and leading above-banner content tests"
date: "2026-11-24"
---

<above-banner>![Title image](/style/Orange%20Box%20100x100.svg)
<above-banner># Cold Open

The image and the heading above should sit at the top of the document, over the
banner. This paragraph is the first ordinary block, so it starts below the
maximized banner; everything after it follows in normal flow.

<above-banner> This whole paragraph draws above the banner.

## Rotate with an above-banner option

<rotate>
 - <above-banner> Rotate option above the banner
 - ![Second rotate option](/media-content-test/example.svg)

## Lifted rotate

<above-banner><rotate>
 - ![Lifted rotate option](/media-content-test/example.svg)

## Ordinary content

More text that draws behind the banner.
