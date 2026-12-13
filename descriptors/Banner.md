# Initial Prototype
Orange waves effect.

Build a "banner", an orange (#EC7931) rectangle by an array of style/Orange Wave
sticking to the top of the page. The height of the rectangle depends on the vertical
resolution of the page.
As the user scrolls, translate the wave so it looks like it's moving infinitely.
As the user scrolls away from the top of the page, minimize the banner so just the wave remains visible.
As the user scrolls to the top of the page, maximize the banner so the orange rectangle becomes visible again.

Draw the banner behind all text content, and across the whole page (center
column and sidebar)

# First Loop
The banner should minimize at the same "speed" as the user's scrolling. 10 px
of scrolling should cause 10 px of minimization.

Column text (e.g. text content, as opposed to links to other sections of the page
and the title), should be shifted down below the maximized banner, and should
draw behind the banner so the waves "consume" it as I scroll.

Sidebar content should also be drawn behind the banner.

I should be able to tag paragraphs or media elements in markdown with <style="..">
or some other tag to change their ordering and make them draw above the banner.

# Second Loop
The <above-banner> tag does not work under a <rotate> tag. 

```md
<rotate>
 - <above-banner> Doesn't Work


<above-banner><rotate>
 - Breaks the rotate logic.
```

The <above-banner> tag should work on paragraphs.

```md
<above-banner> Doesn't draw above banner.
```

Additionally, page
titles from the page metadata should draw above the banner, and should not be shifted down along with
the rest of the text content.

# Third Loop
A document starting with 
```md
---
...
---

<above-banner> ...
<above-banner> ...

...
```

..should not shift its first few paragraphs, those tagged with <above-banner> of text content out of the way of the
banner. The first non-above element found should be shifted, causing all
subsequent elements to shift down too.

Example: page with a title image

```md
---
title: ""
---

<above-banner>![image](media-content-test/examples.svg)
<above-banner># Cold Open

text
...
```

Currently, this text is shifted down. Additionally, the <above-banner> on the
header breaks the header.

The expected behavior with the above snippet is that the first two elements, at
the top of the document, land above the banner, then the first non-above element,
"text", is pushed down to not overlap with the extended banner, and draws below
the banner. Since the first two elements are above the banner and no elements
precede them, there is no reason to push them down and they should be positioned
normally.

# Fourth Loop
The banner spacer element in content does not shrink to account for <above-banner>
elements before it.

Index pages are not recieving a banner spacer element, leading to hidden text.
Push the text on index pages down just like 