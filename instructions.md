# WordPress Theme JSON Exporter - Instructions

## What the Plugin Scrapes

This Figma plugin automatically extracts design tokens and assets from your Figma file to generate a `brand.json` file (WordPress-compatible `theme.json` file) plus extended assets.

### Design Tokens (Standard WordPress theme.json)
- **Color Variables**: All local color variables in your Figma file
- **Typography**: Text styles including font sizes, families, colors, line heights, letter spacing, and text transforms

### Extended Assets (Custom additions)
- **Logo Components**: SVG components named starting with `logo-` or `logo_`
- **Icon Components**: SVG components named starting with `icon-`, `icon_`, `icons-`, or `icons_`
- **Important Links**: Links from a page named "Important Links" containing a "Links" object with "Link" items

## How to Name Your Components

### For Logos
- **Single logos**: `logo-brand`, `logo-icon`, etc.
- **Logo variants**: Create a component set named `logo-brand` with variants like `Full Color`, `Black`, `White`
- **File output**: `logo-brand-full-color.svg`, `logo-brand-black.svg`, etc.

### For Icons
- **Single icons**: `icon-home`, `icon-arrow`, etc.
- **Icon sets**: `icons-navigation`, `icons-social` (each becomes a separate set)
- **Icon variants**: Create component sets with different states/sizes
- **File output**: `icon-home.svg`, `icons-navigation-menu.svg`, etc.

### For Important Links
1. Create a page named "Important Links"
2. Add a frame/object named "Links"
3. Inside, create multiple objects named "Link"
4. Each Link should contain:
   - A text element named "Label" 
   - A text element named "URL"

## Usage
1. Open the plugin in your Figma file
2. Click "START EXPORT" 
3. Wait for the export to complete
4. Download or copy the generated `theme.json`

The exported file will be ready to use in your WordPress theme!
