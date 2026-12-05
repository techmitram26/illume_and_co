# Premium product images (v2)

Derived from each listing's primary `_01` image, as recorded in `Image_Source_Index.csv`. No new product sources were added. Every file is 1200 × 1200.

| File | What it is |
|---|---|
| `Il_XX_000_00_Cutout.png` | White studio background removed, transparent, product centred at a consistent size |
| `Il_XX_000_10_Studio.jpg` | Cut-out on an ivory gradient with a soft shadow |
| `Il_XX_000_11_Evening.jpg` | Cut-out on charcoal with a warm halo (a mood view; not a photo of the light switched on) |
| `Il_XX_000_12_Detail.jpg` | Close crop of the most detailed area |

- **91 products** have the full set: the 88 white-background studio shots, plus 3 source references that were clean product shots (Il_CH_014, Il_PL_010, Il_PL_016).
- **80 products** were skipped. Their only images are room scenes or framed brochure photos, so a clean cut-out isn't possible. They are listed in `_needs_studio_photos.csv`, and their existing images are left unchanged.

## Shopify import
- `../illume_premium_images_update_91_products.csv`: Handle + images only, for the 91 upgraded products. Gallery order: cut-out, room, studio, evening, detail, wide room.
- `../illume_all_171_products_premium_images_shopify.csv`: the full catalogue, with the new galleries for those 91.

The image URLs point to `raw.githubusercontent.com/techmitram26/illume_and_co/main/product_images_v2/…`. They only work once this folder is pushed to `main` and the repo is public. Shopify copies each image when you import, so GitHub is only needed during the import.
