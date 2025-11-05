figma.showUI(__html__, { width: 360, height: 550 });

// Capture debug logs to send to UI
const debugLogs = [];
function logDebug(message) {
  const timestamp = new Date().toLocaleTimeString();
  const logEntry = `[${timestamp}] ${message}`;
  debugLogs.push(logEntry);
  console.log(logEntry);
}

function rgbToHex(r, g, b) {
  const toHex = (n) => {
    const hex = Math.round(n * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function minifySvg(svgString) {
  return svgString
    // Remove line breaks and excessive whitespace
    .replace(/\n/g, '')
    .replace(/\r/g, '')
    // Clean up spacing around tags
    .replace(/>\s+</g, '><')
    // Clean up attribute spacing but preserve space between attributes
    .replace(/\s*=\s*/g, '=')
    // Remove extra spaces before closing >
    .replace(/\s+>/g, '>')
    // Clean up spaces after opening <
    .replace(/<\s+/g, '<')
    // Ensure single space between attributes
    .replace(/"\s+([a-zA-Z])/g, '" $1')
    .trim();
}

async function findLogoComponents() {
  try {
    // Load all pages to ensure we can access all components
    logDebug('Loading all pages...');
    await figma.loadAllPagesAsync();
    
    // Get only actual components (not instances) that start with "logo-"
    logDebug('Searching for logo components and variants across all pages...');
    
    // Find all COMPONENT and COMPONENT_SET nodes across the document
    const logoNodes = figma.root.findAll(node => {
      if (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') return false;
      if (!node.name) return false;
      const nodeName = node.name.toLowerCase();
      return nodeName.startsWith('logo-') || nodeName.startsWith('logo_');
    });
    
    const allLogoComponents = [];
    
    // Process each found node
    for (const node of logoNodes) {
      if (node.type === 'COMPONENT_SET') {
        // This is a component set with variants
        logDebug(`Found logo component set: "${node.name}" with ${node.children.length} variants`);
        
        // Add all variants
        for (const variant of node.children) {
          if (variant.type === 'COMPONENT') {
            const variantName = variant.name || 'default';
            logDebug(`Found variant: "${variantName}" in component set "${node.name}"`);
            
            // Create a custom object with the variant info
            allLogoComponents.push({
              node: variant,
              baseComponentName: node.name,
              variantName: variantName,
              type: 'VARIANT'
            });
          }
        }
      } else if (node.type === 'COMPONENT') {
        // This is a standalone component
        const parentName = node.parent && node.parent.name ? node.parent.name : 'unknown';
        logDebug(`Found standalone logo component: "${node.name}" (page: ${parentName})`);
        
        allLogoComponents.push({
          node: node,
          baseComponentName: node.name,
          variantName: null,
          type: 'STANDALONE'
        });
      }
    }
    
    logDebug(`Found ${allLogoComponents.length} total logo components and variants`);
    return allLogoComponents;
  } catch (error) {
    logDebug(`Error in findLogoComponents: ${error.message}`);
    return [];
  }
}

async function findIconComponents() {
  try {
    // Find all COMPONENT and COMPONENT_SET nodes for icons
    logDebug('Searching for icon components and variants across all pages...');
    
    const iconNodes = figma.root.findAll(node => {
      if (node.type !== 'COMPONENT' && node.type !== 'COMPONENT_SET') return false;
      if (!node.name) return false;
      const nodeName = node.name.toLowerCase();
      return nodeName.startsWith('icon-') || nodeName.startsWith('icon_') || 
             nodeName.startsWith('icons-') || nodeName.startsWith('icons_');
    });
    
    const allIconComponents = [];
    
    // Process each found node
    for (const node of iconNodes) {
      if (node.type === 'COMPONENT_SET') {
        // This is a component set with variants
        logDebug(`Found icon component set: "${node.name}" with ${node.children.length} variants`);
        
        // Add all variants
        for (const variant of node.children) {
          if (variant.type === 'COMPONENT') {
            const variantName = variant.name || 'default';
            logDebug(`Found variant: "${variantName}" in component set "${node.name}"`);
            
            allIconComponents.push({
              node: variant,
              baseComponentName: node.name,
              variantName: variantName,
              type: 'VARIANT'
            });
          }
        }
      } else if (node.type === 'COMPONENT') {
        // This is a standalone component
        const parentName = node.parent && node.parent.name ? node.parent.name : 'unknown';
        logDebug(`Found standalone icon component: "${node.name}" (page: ${parentName})`);
        
        allIconComponents.push({
          node: node,
          baseComponentName: node.name,
          variantName: null,
          type: 'STANDALONE'
        });
      }
    }
    
    logDebug(`Found ${allIconComponents.length} total icon components and variants`);
    return allIconComponents;
  } catch (error) {
    logDebug(`Error in findIconComponents: ${error.message}`);
    return [];
  }
}

async function findImportantLinks() {
  try {
    logDebug('Searching for Important Links page...');
    
    // Find the "Important Links" page
    const importantLinksPage = figma.root.children.find(page => 
      page.name.toLowerCase() === 'important links'
    );
    
    if (!importantLinksPage) {
      logDebug('No "Important Links" page found');
      return [];
    }
    
    logDebug(`Found "Important Links" page: ${importantLinksPage.name}`);
    
    // Find the "Links" object within the page
    const linksObject = importantLinksPage.findOne(node => 
      node.name.toLowerCase() === 'links'
    );
    
    if (!linksObject) {
      logDebug('No "Links" object found in Important Links page');
      return [];
    }
    
    logDebug(`Found "Links" object: ${linksObject.name}`);
    
    // Find all "Link" objects within the "Links" object
    const linkNodes = linksObject.findAll ? 
      linksObject.findAll(node => node.name.toLowerCase() === 'link') : 
      linksObject.children ? linksObject.children.filter(node => node.name.toLowerCase() === 'link') : [];
    
    const allLinks = [];
    
    for (const linkNode of linkNodes) {
      logDebug(`Processing link node: ${linkNode.name}`);
      
      // Find Label and URL fields within each Link
      const labelNode = linkNode.findOne ? linkNode.findOne(node => node.name.toLowerCase() === 'label') : null;
      const urlNode = linkNode.findOne ? linkNode.findOne(node => node.name.toLowerCase() === 'url') : null;
      
      // If we can't find using findOne, try children
      let label = '';
      let url = '';
      
      if (labelNode && labelNode.characters) {
        label = labelNode.characters;
      } else if (linkNode.children) {
        const labelChild = linkNode.children.find(child => child.name.toLowerCase() === 'label');
        if (labelChild && labelChild.characters) {
          label = labelChild.characters;
        }
      }
      
      if (urlNode && urlNode.characters) {
        url = urlNode.characters;
      } else if (linkNode.children) {
        const urlChild = linkNode.children.find(child => child.name.toLowerCase() === 'url');
        if (urlChild && urlChild.characters) {
          url = urlChild.characters;
        }
      }
      
      if (label && url) {
        allLinks.push({
          name: slugify(label),
          label: label,
          url: url
        });
        logDebug(`Found link: "${label}" -> "${url}"`);
      } else {
        logDebug(`Incomplete link data - Label: "${label}", URL: "${url}"`);
      }
    }
    
    logDebug(`Found ${allLinks.length} total important links`);
    return allLinks;
  } catch (error) {
    logDebug(`Error in findImportantLinks: ${error.message}`);
    return [];
  }
}

async function extractSvgFromNode(node) {
  try {
    logDebug(`Attempting to export ${node.name} (type: ${node.type})`);
    
    // Check if the node can be exported as SVG
    if (!node.exportAsync) {
      logDebug(`Node ${node.name} does not support export`);
      return null;
    }
    
    const svgString = await node.exportAsync({
      format: 'SVG_STRING'
    });
    
    // Check if SVG contains embedded base64 images (skip these)
    if (svgString.includes('data:image/') || svgString.includes('base64,')) {
      logDebug(`Skipping ${node.name} - contains embedded images`);
      return null;
    }
    
    const minified = minifySvg(svgString);
    logDebug(`Successfully exported ${node.name} (${minified.length} chars)`);
    return minified;
  } catch (error) {
    logDebug(`Failed to export SVG for node ${node.name} (${node.type}): ${error.message}`);
    return null;
  }
}

function generateLogoFilename(logoData) {
  if (logoData.type === 'VARIANT') {
    // For variants: logo-brand-full-color.svg, logo-brand-black.svg, etc.
    const baseName = slugify(logoData.baseComponentName);
    const variantName = slugify(logoData.variantName);
    return `${baseName}-${variantName}.svg`;
  } else {
    // For standalone components: logo-icon.svg
    return `${slugify(logoData.baseComponentName)}.svg`;
  }
}

function generateIconFilename(iconData) {
  if (iconData.type === 'VARIANT') {
    // For variants: icon-arrow-left.svg, icon-arrow-right.svg, etc.
    const baseName = slugify(iconData.baseComponentName);
    const variantName = slugify(iconData.variantName);
    return `${baseName}-${variantName}.svg`;
  } else {
    // For standalone components: icon-home.svg
    return `${slugify(iconData.baseComponentName)}.svg`;
  }
}

async function exportLogoAssets() {
  try {
    const logoComponents = await findLogoComponents();
    logDebug(`Found ${logoComponents.length} logo components and variants`);
    const assets = {};
    
    if (logoComponents.length === 0) {
      logDebug('No logo components found, returning null');
      return null;
    }

    // Send initial logo processing message
    if (logoComponents.length > 0) {
      figma.ui.postMessage({
        type: 'export-progress',
        progress: 65,
        current: `Processing ${logoComponents.length} logo component${logoComponents.length !== 1 ? 's' : ''}...`,
        total: 100
      });
      await delay(100); // Brief pause to show this message
    }

    // Process each component with progress tracking
    for (let i = 0; i < logoComponents.length; i++) {
      const logoData = logoComponents[i];
      
      const displayName = logoData.type === 'VARIANT' 
        ? `${logoData.baseComponentName} (${logoData.variantName})`
        : logoData.baseComponentName;
      
      logDebug(`Processing logo ${i + 1}/${logoComponents.length}: ${displayName}`);
      
      // Only send progress updates every few items or at key milestones
      if (i === 0 || i === Math.floor(logoComponents.length / 2) || i === logoComponents.length - 1) {
        const logoProgress = 65 + Math.round(((i + 1) / logoComponents.length) * 15);
        figma.ui.postMessage({
          type: 'export-progress',
          progress: logoProgress,
          current: `Exporting logos (${i + 1}/${logoComponents.length})...`,
          total: 100
        });
        // Add a small delay for milestone updates to feel more natural
        await delay(50);
      }
      
      const svgData = await extractSvgFromNode(logoData.node);
      if (svgData) {
        // Create a clean filename based on the component and variant
        const filename = generateLogoFilename(logoData);
        assets[filename] = svgData;
        logDebug(`Successfully exported ${filename} (${svgData.length} chars)`);
      }
      
      // Add a tiny delay between logo processing for larger sets
      if (logoComponents.length > 5 && i % 3 === 0) {
        await delay(25);
      }
    }

    logDebug(`Processed ${Object.keys(assets).length} logo assets`);
    return Object.keys(assets).length > 0 ? { logos: assets } : null;
  } catch (error) {
    logDebug(`Failed to export logo assets: ${error.message}`);
    return null;
  }
}

async function exportIconAssets() {
  try {
    const iconComponents = await findIconComponents();
    logDebug(`Found ${iconComponents.length} icon components and variants`);
    
    if (iconComponents.length === 0) {
      logDebug('No icon components found, returning null');
      return null;
    }

    // Categorize icons by their naming pattern
    const iconCategories = categorizeIcons(iconComponents);
    logDebug(`Categorized into ${Object.keys(iconCategories).length} icon sets`);

    // Send initial icon processing message
    const totalComponents = iconComponents.length;
    figma.ui.postMessage({
      type: 'export-progress',
      progress: 75,
      current: `Processing ${totalComponents} icon component${totalComponents !== 1 ? 's' : ''} in ${Object.keys(iconCategories).length} set${Object.keys(iconCategories).length !== 1 ? 's' : ''}...`,
      total: 100
    });
    await delay(100);

    const allIconAssets = {};
    let processedCount = 0;

    // Process each category
    for (const [categoryName, categoryIcons] of Object.entries(iconCategories)) {
      logDebug(`Processing icon category: "${categoryName}" with ${categoryIcons.length} icons`);
      const categoryAssets = {};

      for (let i = 0; i < categoryIcons.length; i++) {
        const iconData = categoryIcons[i];
        processedCount++;
        
        const displayName = iconData.type === 'VARIANT' 
          ? `${iconData.baseComponentName} (${iconData.variantName})`
          : iconData.baseComponentName;
        
        logDebug(`Processing icon ${processedCount}/${totalComponents}: ${displayName}`);
        
        // Send progress updates at key milestones
        if (processedCount === 1 || processedCount === Math.floor(totalComponents / 2) || processedCount === totalComponents) {
          const iconProgress = 75 + Math.round((processedCount / totalComponents) * 10);
          figma.ui.postMessage({
            type: 'export-progress',
            progress: iconProgress,
            current: `Exporting "${categoryName}" icons (${processedCount}/${totalComponents})...`,
            total: 100
          });
          await delay(50);
        }
        
        const svgData = await extractSvgFromNode(iconData.node);
        if (svgData) {
          // Create a clean filename based on the component and variant
          const filename = generateIconFilename(iconData);
          categoryAssets[filename] = svgData;
          logDebug(`Successfully exported ${filename} (${svgData.length} chars)`);
        }
        
        // Add a tiny delay between icon processing for larger sets
        if (totalComponents > 5 && processedCount % 3 === 0) {
          await delay(25);
        }
      }

      if (Object.keys(categoryAssets).length > 0) {
        allIconAssets[categoryName] = categoryAssets;
      }
    }

    logDebug(`Processed ${Object.keys(allIconAssets).length} icon categories with ${processedCount} total icons`);
    
    // Restructure the output based on the number of categories
    if (Object.keys(allIconAssets).length === 0) {
      return null;
    } else if (Object.keys(allIconAssets).length === 1) {
      // Single category - flatten it to just "icons"
      const singleCategory = Object.values(allIconAssets)[0];
      return { icons: singleCategory };
    } else {
      // Multiple categories - nest them under "icons"
      return { icons: allIconAssets };
    }
  } catch (error) {
    logDebug(`Failed to export icon assets: ${error.message}`);
    return null;
  }
}

function categorizeIcons(iconComponents) {
  const categories = {};
  
  for (const iconData of iconComponents) {
    const componentName = iconData.baseComponentName.toLowerCase();
    let categoryName;
    
    // Determine category based on naming rules
    if (componentName.startsWith('icons-') || componentName.startsWith('icons_')) {
      // Each icons-* component becomes its own separate category
      // Keep the full name as the category (e.g., "icons-navigation", "icons-social")
      categoryName = componentName.replace(/^icons[-_]/, 'icons-');
    } else if (componentName.startsWith('icon-') || componentName.startsWith('icon_')) {
      // All single icon-* components go into one "icons" collection
      categoryName = 'icons';
    } else {
      // Fallback for any other icon-like components
      categoryName = 'icons';
    }
    
    if (!categories[categoryName]) {
      categories[categoryName] = [];
    }
    
    categories[categoryName].push(iconData);
  }
  
  return categories;
}

async function exportImportantLinks() {
  try {
    const links = await findImportantLinks();
    logDebug(`Found ${links.length} important links`);
    
    if (links.length === 0) {
      logDebug('No important links found, returning null');
      return null;
    }

    // Send processing message
    figma.ui.postMessage({
      type: 'export-progress',
      progress: 85,
      current: `Processing ${links.length} important link${links.length !== 1 ? 's' : ''}...`,
      total: 100
    });
    await delay(100);

    // Convert to the expected format
    const linksObject = {};
    for (const link of links) {
      linksObject[link.name] = {
        label: link.label,
        url: link.url
      };
    }

    logDebug(`Processed ${Object.keys(linksObject).length} important links`);
    return Object.keys(linksObject).length > 0 ? { links: linksObject } : null;
  } catch (error) {
    logDebug(`Failed to export important links: ${error.message}`);
    return null;
  }
}

async function exportColorVariables() {
  try {
    // Get all variable collections first
    const collections = await figma.variables.getLocalVariableCollectionsAsync();
    logDebug(`Found ${collections.length} variable collections`);
    
    // Sort collections alphabetically since Figma API doesn't preserve UI order
    collections.sort((a, b) => a.name.localeCompare(b.name));
    logDebug(`Collections sorted alphabetically`);
    
    // Log detailed information about each collection
    for (let i = 0; i < collections.length; i++) {
      const collection = collections[i];
      logDebug(`Collection ${i + 1}: "${collection.name}" (ID: ${collection.id})`);
      logDebug(`  - Modes: ${collection.modes && collection.modes.length ? collection.modes.length : 0}`);
      if (collection.modes) {
        collection.modes.forEach((mode, modeIndex) => {
          logDebug(`    Mode ${modeIndex + 1}: "${mode.name}" (ID: ${mode.modeId})`);
        });
      }
    }
    
    const palette = [];
    let totalColorVariables = 0;

    // Get all color variables once for efficiency
    const allVariables = await figma.variables.getLocalVariablesAsync('COLOR');
    logDebug(`Found ${allVariables.length} total color variables`);
    
    // Log which collection each variable belongs to
    const variablesByCollection = {};
    for (const variable of allVariables) {
      const collectionId = variable.variableCollectionId;
      if (!variablesByCollection[collectionId]) {
        variablesByCollection[collectionId] = [];
      }
      variablesByCollection[collectionId].push(variable.name);
    }
    
    logDebug(`Variables grouped by collection:`);
    for (const [collectionId, variableNames] of Object.entries(variablesByCollection)) {
      const collection = collections.find(c => c.id === collectionId);
      const collectionName = collection ? collection.name : `Unknown (${collectionId})`;
      logDebug(`  - ${collectionName}: ${variableNames.length} variables [${variableNames.join(', ')}]`);
    }

    // Log the collection processing order
    logDebug(`Collection processing order:`);
    collections.forEach((collection, index) => {
      logDebug(`  ${index + 1}. "${collection.name}" (ID: ${collection.id})`);
    });

    // Process each collection in the order they appear in Figma
    for (const collection of collections) {
      logDebug(`Processing collection: "${collection.name}"`);
      
      // Filter color variables for this specific collection
      const collectionVariables = allVariables.filter(variable => 
        variable.variableCollectionId === collection.id
      );
      
      // Preserve variables in their original Figma order within each collection
      // Don't sort them - maintain the order from getLocalVariablesAsync
      // The API should return variables in their definition order within each collection
      logDebug(`Variables in "${collection.name}" collection order: [${collectionVariables.map(v => v.name).join(', ')}]`);
      
      logDebug(`Found ${collectionVariables.length} color variables in collection "${collection.name}"`);
      totalColorVariables += collectionVariables.length;

      for (const variable of collectionVariables) {
        // Get the default mode value (first mode in the collection)
        const defaultModeId = collection.modes && collection.modes.length > 0 ? collection.modes[0].modeId : null;
        const defaultValue = defaultModeId ? variable.valuesByMode[defaultModeId] : Object.values(variable.valuesByMode)[0];
        
        logDebug(`Processing variable "${variable.name}" with value type: ${typeof defaultValue}`);
        logDebug(`Value structure: ${JSON.stringify(defaultValue)}`);
        
        let finalColorValue = null;
        
        // Check if it's a direct color value
        if (defaultValue && typeof defaultValue === 'object' && 'r' in defaultValue) {
          finalColorValue = defaultValue;
          logDebug(`"${variable.name}" has direct color value`);
        }
        // Check if it's a variable reference/alias
        else if (defaultValue && typeof defaultValue === 'object' && 'type' in defaultValue && defaultValue.type === 'VARIABLE_ALIAS') {
          logDebug(`"${variable.name}" is a variable alias, resolving reference...`);
          try {
            const referencedVariable = figma.variables.getVariableById(defaultValue.id);
            if (referencedVariable) {
              logDebug(`Referenced variable: "${referencedVariable.name}"`);
              // Get the referenced variable's collection to find the right mode
              const referencedCollection = collections.find(c => c.id === referencedVariable.variableCollectionId);
              if (referencedCollection) {
                const referencedModeId = referencedCollection.modes && referencedCollection.modes.length > 0 ? referencedCollection.modes[0].modeId : null;
                const referencedValue = referencedModeId ? referencedVariable.valuesByMode[referencedModeId] : Object.values(referencedVariable.valuesByMode)[0];
                
                if (referencedValue && typeof referencedValue === 'object' && 'r' in referencedValue) {
                  finalColorValue = referencedValue;
                  logDebug(`Resolved "${variable.name}" to color from "${referencedVariable.name}": ${rgbToHex(referencedValue.r, referencedValue.g, referencedValue.b)}`);
                } else {
                  logDebug(`Referenced variable "${referencedVariable.name}" does not have a valid color value`);
                }
              } else {
                logDebug(`Could not find collection for referenced variable "${referencedVariable.name}"`);
              }
            } else {
              logDebug(`Could not resolve variable reference with ID: ${defaultValue.id}`);
            }
          } catch (error) {
            logDebug(`Error resolving variable reference for "${variable.name}": ${error.message}`);
          }
        }
        
        // If we have a final color value, add it to the palette
        if (finalColorValue && 'r' in finalColorValue) {
          const { r, g, b } = finalColorValue;
          const colorEntry = {
            slug: slugify(variable.name),
            color: rgbToHex(r, g, b),
            name: variable.name,
            collection: collection.name
          };
          
          // Check if the color has an alpha/opacity value
          if ('a' in finalColorValue && finalColorValue.a !== undefined && finalColorValue.a < 1) {
            // Round to 2 decimal places for clean output
            colorEntry.opacity = Math.round(finalColorValue.a * 100) / 100;
            logDebug(`Added color with opacity: "${variable.name}" (${rgbToHex(r, g, b)}, opacity: ${colorEntry.opacity}) from collection "${collection.name}"`);
          } else {
            logDebug(`Added color: "${variable.name}" (${rgbToHex(r, g, b)}) from collection "${collection.name}"`);
          }
          
          palette.push(colorEntry);
        } else {
          logDebug(`Skipped variable "${variable.name}" - could not resolve to a valid color value`);
        }
      }
    }

    logDebug(`Processed ${totalColorVariables} total color variables across ${collections.length} collections`);
    logDebug(`Final palette has ${palette.length} colors`);
    return palette.length > 0 ? { palette } : undefined;
  } catch (error) {
    logDebug(`Error exporting color variables: ${error.message}`);
    return undefined;
  }
}

async function exportTextStyles() {
  try {
  const textStyles = await figma.getLocalTextStylesAsync();
    logDebug(`Found ${textStyles.length} text styles`);
  const fontSizes = [];
  const fontFamilies = [];
  const processedFamilies = new Set();

  for (const style of textStyles) {
      // Extract font size with font family included
    if (typeof style.fontSize === 'number') {
        const fontSizeEntry = {
        slug: slugify(style.name),
        size: `${style.fontSize}px`,
        name: style.name
        };

        // Add font family to the font size entry if available
        if (style.fontName && typeof style.fontName === 'object' && 'family' in style.fontName) {
          fontSizeEntry.fontFamily = style.fontName.family;
        }

        // Add font weight if available
        if (style.fontName && typeof style.fontName === 'object' && 'style' in style.fontName) {
          const fontStyle = style.fontName.style;
          // Convert Figma font style names to CSS font-weight values
          if (fontStyle) {
            const weightMap = {
              'Thin': '100',
              'ExtraLight': '200', 
              'Extra Light': '200',
              'Light': '300',
              'Regular': '400',
              'Normal': '400',
              'Medium': '500',
              'SemiBold': '600',
              'Semi Bold': '600',
              'Bold': '700',
              'ExtraBold': '800',
              'Extra Bold': '800',
              'Black': '900',
              'Heavy': '900'
            };
            
            // Try exact match first
            if (weightMap[fontStyle]) {
              fontSizeEntry.fontWeight = weightMap[fontStyle];
            } 
            // Try case-insensitive match
            else {
              const normalizedStyle = fontStyle.toLowerCase();
              const foundWeight = Object.keys(weightMap).find(key => 
                key.toLowerCase() === normalizedStyle
              );
              if (foundWeight) {
                fontSizeEntry.fontWeight = weightMap[foundWeight];
              } else {
                // Fallback: extract numeric values or use the raw style name
                const numericMatch = fontStyle.match(/(\d+)/);
                if (numericMatch) {
                  fontSizeEntry.fontWeight = numericMatch[1];
                } else {
                  // Use the original style name as fallback
                  fontSizeEntry.fontWeight = fontStyle;
                }
              }
            }
            logDebug(`Font weight for ${style.name}: ${fontStyle} -> ${fontSizeEntry.fontWeight}`);
          }
        }

        // Add color if available - comprehensive color extraction
        logDebug(`Checking color for ${style.name}...`);
        logDebug(`Style structure: ${JSON.stringify(Object.keys(style))}`);
        
        let colorFound = false;
        
        // Method 1: Check for fillStyleId (color variable reference)
        if (style.fillStyleId && !colorFound) {
          logDebug(`fillStyleId found for ${style.name}: ${style.fillStyleId}`);
          try {
            const paintStyle = await figma.getStyleByIdAsync(style.fillStyleId);
            if (paintStyle && paintStyle.type === 'PAINT' && paintStyle.paints && paintStyle.paints.length > 0) {
              const paint = paintStyle.paints[0];
              logDebug(`PaintStyle structure for ${style.name}: ${JSON.stringify(paint)}`);
              
              if (paint.type === 'SOLID' && paint.color) {
                const r = Math.round(paint.color.r * 255);
                const g = Math.round(paint.color.g * 255);
                const b = Math.round(paint.color.b * 255);
                const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
                fontSizeEntry.color = hex;
                fontSizeEntry.colorVariable = `var(--${slugify(paintStyle.name)})`;
                logDebug(`Color from fillStyleId for ${style.name}: ${hex} (variable: ${paintStyle.name})`);
                colorFound = true;
              }
            }
          } catch (error) {
            logDebug(`Could not resolve fillStyleId for ${style.name}: ${error.message}`);
          }
        }
        
        // Method 2: Check for fills property 
        if (style.fills && style.fills.length > 0 && !colorFound) {
          const fill = style.fills[0];
          logDebug(`Fill structure for ${style.name}: ${JSON.stringify(fill)}`);
          
          if (fill.type === 'SOLID' && fill.color) {
            const r = Math.round(fill.color.r * 255);
            const g = Math.round(fill.color.g * 255);
            const b = Math.round(fill.color.b * 255);
            const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
            fontSizeEntry.color = hex;
            logDebug(`Solid color found in fills for ${style.name}: ${hex}`);
            colorFound = true;
          } else if (fill.boundVariables && fill.boundVariables.color) {
            logDebug(`Variable-bound color found in fills for ${style.name}`);
            try {
              const variableId = fill.boundVariables.color.id;
              const variable = figma.variables.getVariableById(variableId);
              if (variable && variable.name) {
                logDebug(`Variable name from fills: ${variable.name}`);
                fontSizeEntry.colorVariable = `var(--${slugify(variable.name)})`;
                
                const collection = figma.variables.getVariableCollectionById(variable.variableCollectionId);
                if (collection && collection.modes && collection.modes.length > 0) {
                  const modeId = collection.modes[0].modeId;
                  const value = variable.valuesByMode[modeId];
                  if (value && typeof value === 'object' && value.r !== undefined) {
                    const r = Math.round(value.r * 255);
                    const g = Math.round(value.g * 255);
                    const b = Math.round(value.b * 255);
                    const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
                    fontSizeEntry.color = hex;
                    logDebug(`Resolved variable color from fills for ${style.name}: ${hex}`);
                    colorFound = true;
                  }
                }
              }
            } catch (error) {
              logDebug(`Could not resolve variable color from fills for ${style.name}: ${error.message}`);
            }
          }
        }

        // Method 3: Check for paints property 
        if (style.paints && style.paints.length > 0 && !colorFound) {
          const paint = style.paints[0]; // Use first paint
          logDebug(`Paint structure for ${style.name}: ${JSON.stringify(paint)}`);
          
          if (paint.type === 'SOLID' && paint.color) {
            // Convert RGB to hex for solid colors
            const r = Math.round(paint.color.r * 255);
            const g = Math.round(paint.color.g * 255);
            const b = Math.round(paint.color.b * 255);
            const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
            fontSizeEntry.color = hex;
            logDebug(`Solid color found in paints for ${style.name}: ${hex}`);
            colorFound = true;
          } else if (paint.boundVariables && paint.boundVariables.color) {
            // Handle variable-bound colors
            logDebug(`Variable-bound color found in paints for ${style.name}`);
            try {
              const variableId = paint.boundVariables.color.id;
              const variable = figma.variables.getVariableById(variableId);
              if (variable && variable.name) {
                logDebug(`Variable name from paints: ${variable.name}`);
                fontSizeEntry.colorVariable = `var(--${slugify(variable.name)})`;
                
                const collection = figma.variables.getVariableCollectionById(variable.variableCollectionId);
                if (collection && collection.modes && collection.modes.length > 0) {
                  const modeId = collection.modes[0].modeId;
                  const value = variable.valuesByMode[modeId];
                  logDebug(`Variable value: ${JSON.stringify(value)}`);
                  if (value && typeof value === 'object' && value.r !== undefined) {
                    const r = Math.round(value.r * 255);
                    const g = Math.round(value.g * 255);
                    const b = Math.round(value.b * 255);
                    const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
                    fontSizeEntry.color = hex;
                    logDebug(`Resolved variable color from paints for ${style.name}: ${hex}`);
                    colorFound = true;
                  }
                }
              }
            } catch (error) {
              logDebug(`Could not resolve variable color from paints for ${style.name}: ${error.message}`);
            }
          }
        }
        
        // Method 4: Check for color property directly
        if (style.color && !colorFound) {
          logDebug(`Direct color property found for ${style.name}: ${JSON.stringify(style.color)}`);
          if (style.color.r !== undefined) {
            const r = Math.round(style.color.r * 255);
            const g = Math.round(style.color.g * 255);
            const b = Math.round(style.color.b * 255);
            const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
            fontSizeEntry.color = hex;
            logDebug(`Direct color converted for ${style.name}: ${hex}`);
            colorFound = true;
          }
        }
        
        if (!colorFound) {
          logDebug(`No color found for ${style.name} - checked fillStyleId, fills, paints, and color properties`);
        }

        // Add text transform if available
        if (style.textCase && style.textCase !== 'ORIGINAL') {
          switch (style.textCase) {
            case 'UPPER':
              fontSizeEntry.textTransform = 'uppercase';
              break;
            case 'LOWER':
              fontSizeEntry.textTransform = 'lowercase';
              break;
            case 'TITLE':
              fontSizeEntry.textTransform = 'capitalize';
              break;
            case 'SMALL_CAPS':
              fontSizeEntry.fontVariant = 'small-caps';
              break;
          }
        }

        // Add letter spacing if available (always as percentage)
        if (style.letterSpacing && style.letterSpacing.value !== 0) {
          if (style.letterSpacing.unit === 'PIXELS') {
            // Convert pixels to percentage based on font size
            const percentValue = (style.letterSpacing.value / style.fontSize) * 100;
            fontSizeEntry.letterSpacing = `${Math.round(percentValue * 100) / 100}%`;
          } else if (style.letterSpacing.unit === 'PERCENT') {
            fontSizeEntry.letterSpacing = `${Math.round(style.letterSpacing.value * 100) / 100}%`;
          }
        }

        // Add line height if available
        if (style.lineHeight && style.lineHeight.unit !== 'AUTO') {
          if (style.lineHeight.unit === 'PIXELS') {
            fontSizeEntry.lineHeight = `${style.lineHeight.value}px`;
          } else if (style.lineHeight.unit === 'PERCENT') {
            // Round to 1-2 decimal places for clean values
            const lineHeightValue = style.lineHeight.value / 100;
            const rounded = Math.round(lineHeightValue * 100) / 100;
            fontSizeEntry.lineHeight = `${rounded}`;
          }
        }

        fontSizes.push(fontSizeEntry);
      }

      // Extract font family for separate fontFamilies array
    if (style.fontName && typeof style.fontName === 'object' && 'family' in style.fontName) {
      const family = style.fontName.family;
      if (!processedFamilies.has(family)) {
        processedFamilies.add(family);
        fontFamilies.push({
          slug: slugify(family),
          fontFamily: family,
          name: family
        });
      }
    }
  }

  const typography = {};
  
  if (fontSizes.length > 0) {
    typography.fontSizes = fontSizes;
  }
  
  if (fontFamilies.length > 0) {
    typography.fontFamilies = fontFamilies;
  }

    logDebug(`Processed ${fontSizes.length} font sizes and ${fontFamilies.length} font families`);
  return Object.keys(typography).length > 0 ? typography : undefined;
  } catch (error) {
    logDebug(`Error exporting text styles: ${error.message}`);
    return undefined;
  }
}

// Helper function to add realistic delays for better UX
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function generateThemeJson() {
  logDebug('Starting theme.json generation...');
  
  // Show initial progress with small delay to feel realistic
  figma.ui.postMessage({
    type: 'export-progress',
    progress: 10,
    current: 'Loading pages and analyzing document...',
    total: 100
  });
  await delay(200); // Small delay to show this step

  // Export color variables first
  figma.ui.postMessage({
    type: 'export-progress',
    progress: 20,
    current: 'Exporting color variables...',
    total: 100
  });
  const colorSettings = await exportColorVariables();
  await delay(150); // Brief pause after colors
  
  // Export text styles
  figma.ui.postMessage({
    type: 'export-progress',
    progress: 40,
    current: 'Exporting text styles...',
    total: 100
  });
  const typographySettings = await exportTextStyles();
  await delay(150); // Brief pause after typography
  
  // Export logo assets (this will send its own progress updates)
  figma.ui.postMessage({
    type: 'export-progress',
    progress: 60,
    current: 'Finding logo components...',
    total: 100
  });
  await delay(100); // Brief pause before logo processing
  const logoAssets = await exportLogoAssets();

  // Export icon assets
  figma.ui.postMessage({
    type: 'export-progress',
    progress: 75,
    current: 'Finding icon components...',
    total: 100
  });
  await delay(100); // Brief pause before icon processing
  const iconAssets = await exportIconAssets();

  // Export important links
  figma.ui.postMessage({
    type: 'export-progress',
    progress: 85,
    current: 'Finding important links...',
    total: 100
  });
  await delay(100); // Brief pause before links processing
  const importantLinks = await exportImportantLinks();

  // Final assembly
  figma.ui.postMessage({
    type: 'export-progress',
    progress: 90,
    current: 'Assembling final JSON...',
    total: 100
  });
  await delay(100); // Brief pause before completion

  logDebug(`Export results: colors=${!!colorSettings}, typography=${!!typographySettings}, logos=${!!logoAssets}, icons=${!!iconAssets}, links=${!!importantLinks}`);

  const themeJson = {
    version: 2,
    settings: {}
  };

  if (colorSettings) {
    themeJson.settings.color = colorSettings;
    logDebug('Added color settings');
  }

  if (typographySettings) {
    themeJson.settings.typography = typographySettings;
    logDebug('Added typography settings');
  }

  // Add custom assets section (WP will ignore this, but our tools can use it)
  if (logoAssets || iconAssets || importantLinks) {
    themeJson.assets = {};
    
    if (logoAssets) {
      themeJson.assets.logos = logoAssets.logos;
      logDebug('Added logo assets');
    }
    
    if (iconAssets) {
      // iconAssets always has a single "icons" property now
      themeJson.assets.icons = iconAssets.icons;
      
      // Count how many sets are nested (if any)
      const iconContent = iconAssets.icons;
      if (typeof iconContent === 'object' && iconContent !== null) {
        const firstKey = Object.keys(iconContent)[0];
        if (firstKey && firstKey.startsWith('icons-')) {
          // Multiple sets nested under icons
          const setCount = Object.keys(iconContent).length;
          logDebug(`Added icons with ${setCount} nested sets: ${Object.keys(iconContent).join(', ')}`);
        } else {
          // Single flat collection
          const iconCount = Object.keys(iconContent).length;
          logDebug(`Added ${iconCount} icons in single collection`);
        }
      }
    }
    
    if (importantLinks) {
      themeJson.assets.links = importantLinks.links;
      logDebug('Added important links');
    }
  }

  // Complete
  figma.ui.postMessage({
    type: 'export-progress',
    progress: 100,
    current: 'Export complete!',
    total: 100
  });

  logDebug(`Final theme.json structure: ${JSON.stringify(Object.keys(themeJson))}`);
  return themeJson;
}

// Custom JSON stringifier that uses single quotes for SVG values
function customStringify(obj, space) {
  const jsonString = JSON.stringify(obj, null, space);
  
  // Replace SVG values: convert all quotes within SVG strings to single quotes
  return jsonString.replace(/"(<svg.*?<\/svg>)"/g, (match, svgContent) => {
    // Convert all escaped double quotes to single quotes within the SVG
    const cleanSvg = svgContent.replace(/\\"/g, "'");
    return `"${cleanSvg}"`; // Keep outer double quotes for valid JSON
  });
}

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'export-theme') {
    try {
      // Clear previous logs
      debugLogs.length = 0;
      
      const themeJson = await generateThemeJson();
      figma.ui.postMessage({
        type: 'theme-exported',
        data: themeJson,
        debugLogs: [...debugLogs]
      });
    } catch (error) {
      logDebug(`Export error: ${error.message}`);
      figma.ui.postMessage({
        type: 'export-error',
        error: error.message,
        debugLogs: [...debugLogs]
      });
    }
  }

  if (msg.type === 'close-plugin') {
    figma.closePlugin();
  }
};