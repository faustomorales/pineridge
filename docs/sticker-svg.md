# Editable sticker sheet

Open [student-stars-editable.svg](../public/stickers/student-stars-editable.svg) directly in Inkscape. This is a simplified vector redraw of the 25 stickers, with no embedded PNGs, linked images, clones, or font dependencies.

The document is US Letter portrait (8.5 × 11 inches), arranged in a 5 × 5 grid. Each sticker uses a 1.26-inch square workspace; its gold star and white border fit within that space. Rows are Van, Memory Verse, Prayer, Tutoring, and OKAY. Columns are Flowers, Animals, Sports, Space, and Ocean.

## Editing in Inkscape

Open the **Layers and Objects** panel. Each sticker has a named layer such as **Flowers — Memory Verse**. Expand it to find:

- **Star**: white cut border, gold five-point star, and highlight.
- **Theme decorations**: separately named groups for flowers, leaves, animals, sports equipment, space objects, sea life, and supporting accents.
- **Award symbol**: the van, Bible, praying hands, books/pencil, or heart/checkmark, with grouped components such as windows, wheels, pages, bookmark, cuffs, and pencil.

Select a group in the panel to move, scale, rotate, or recolor that decoration. Expand the group to select its individual paths and shapes, then use Inkscape's node and shape tools to change them. The drawings are independent: editing one sticker does not change another.

The **Paper — hide for transparent export** layer supplies the white background. Hide it when exporting with transparency. Save as Inkscape SVG to retain the layer names. Print at 100% scale to preserve physical dimensions.

## Source generator

`node scripts/generate-sticker-svg.mjs` recreates the initial vector sheet. Running it replaces the SVG, so save manually edited versions under a different name if you also want to retain the generated original. The generator embeds the repository's actual vector Greenhouse logo in each white van.
