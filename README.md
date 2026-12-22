# geantrindade.github.io

Personal site. Plain HTML, CSS and JavaScript, no build step.

- `index.html`: all content. To add a publication, copy an `<li>` in the Publications section.
- `css/site.css`: styles; colors are the variables at the top.
- `js/topology.js`: hero animation.
- `cv/index.html`: the CV. Edit the text here; the PDF is generated from this page by the "Download as PDF" button.
- `css/cv.css`: CV styles, including the A4 print layout.

A new job or publication goes in both `index.html` and `cv/index.html`.

Preview locally with `python3 -m http.server` and open http://localhost:8000.
