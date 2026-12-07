# Illume v2: Shopify OS 2.0 theme

Modern, premium theme for Illume & Co. The palette is ivory, espresso and muted gold, with motion and 3D depth. It uses no outside JavaScript libraries.

## Install
1. Shopify admin → **Online Store → Themes → Add theme → Upload zip file** → choose `../illume_v2.zip`.
2. Click **Customize** to preview it before you publish.

To rebuild the zip after you make edits (run from the repo root):
```bash
cd illume_v2 && rm -f ../illume_v2.zip && zip -rq ../illume_v2.zip assets config layout locales sections snippets templates -x '*.DS_Store'
```

## Homepage sections (all can be added, removed and reordered in the editor)
| Section | Effect |
|---|---|
| Hero · 3D floating | Product cut-outs float in layers that follow the mouse (or phone tilt), with a breathing gold aura, a rotating badge and split-text headline reveal |
| Marquee | Large serif words that skew with scroll speed |
| Category tiles · 3D | Tiles tilt in 3D with glare and zoom; each links by collection or product type |
| Featured products | 3D tilt cards with a hover image swap and quick add |
| Light switch | Day/evening toggle plus warm, neutral and cool colour-temperature preview on a room photo |
| 3D product orbit | Drag or swipe a 3D ring of products; it rotates on its own |
| Rooms · horizontal scroll | A pinned section that scrolls sideways through rooms (each links by product tag) |
| Animated numbers | Count-up stats from live store data: all products, products with a tag or product type, a collection, number of product types or collections (or a fixed number) |
| Image with text | Parallax image with a WhatsApp booking button |
| Rich text, Contact form | General content |

## Product page
- Gallery tilts in 3D. Swipe on mobile.
- **Preview lit** toggles a glow on the product image.
- **Light colour** picker appears on products tagged `3-in-1 CCT`. It saves to the order line as `Light colour`.
- Sticky add-to-bag bar, a WhatsApp "Ask a lighting expert" button, and collapsible tabs.

## Setup checklist
- **Logo:** Theme settings → Brand. If no logo is set, the theme uses the bundled Illume & Co SVG logos (brass on light, gold on dark) and the brass emblem as favicon.
- **Menus:** the header uses `main-menu` (nested links become a mega menu). The footer uses `footer`. If the main menu is empty, the header shows built-in category links.
- **Filters:** install or turn on Shopify **Search & Discovery** and add filters (Product type, Tag, Price). The collection filter drawer picks them up automatically.
- **Motion:** Theme settings → Motion & 3D. All motion turns off for visitors whose device is set to reduce motion.
- Default images bundled in `assets/`: 6 room JPEGs and 4 product cut-outs as transparent WebP (all 1200 × 1200). Replace them with images you pick in the editor.
- Tag and product-type counts in Animated numbers look at the first 250 products.

## Brief setup (ILLUME.pdf)
**Collections:** the six collections use these handles (already created in the store). The menu, homepage and Architects page link to them, and fall back to product-type pages until they exist.
| Collection | Handle | Suggested rule |
|---|---|---|
| Wall Lights | `wall-lights` | Type = Wall Lights |
| Chandeliers | `chandeliers` | Type = Chandeliers |
| Pendant Lights | `pendant` | Type = Pendant Lights |
| Ceiling Lights | `ceiling-lights` | Type = Ceiling Lights |
| Table Lamps | `table-lamps` | Type = Table Lamps |
| Fans & Fan Lights | `fans-fandelier` | Type = Fandelier, Fans or Fan (any condition) |

**Pages:** create these pages and pick the template.
| Page | Handle | Template |
|---|---|---|
| Our Story | `about-us` | `about` |
| Projects / Inspiration | `projects` | `projects` |
| For Architects & Designers | `architects-designers` | `architects` |
| Contact | `contact` | `contact` |

**Menu:** until `main-menu` has links, the header shows the brief's menu: Shop Lighting (six categories), Our Story, Projects / Inspiration, For Architects & Designers, Contact.

**Purchase or enquiry:** tag a product `enquiry` to replace Add to cart with "Enquire About This Product". Out-of-stock products also switch to enquiry (Product page section setting). Every product page has an enquiry form that sends the product name, product code (SKU) and URL.

**Specifications:** filled from product metafields when present: `custom.brand`, `custom.material`, `custom.finish`, `custom.dimensions`, `custom.light_source`, `custom.colour_temperature`, `custom.specifications`. Nothing is shown when a field is empty.

**Tracking:** product, project and contact forms publish `product_enquiry`, `project_enquiry` and `contact_enquiry` through `Shopify.analytics.publish` and `dataLayer`.

**Projects:** add only approved photos of real installations in the Project gallery section.
