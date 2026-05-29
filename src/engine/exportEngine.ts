import type { EditorNode } from '@/types/editor';
import { ComponentRegistry } from '@/registry/ComponentRegistry';

function styleToString(styles: Record<string, string | number>): string {
  return Object.entries(styles)
    .map(([key, value]) => {
      const cssKey = key.replace(/([A-Z])/g, '-$1').toLowerCase();
      return `${cssKey}: ${value};`;
    })
    .join('\n    ');
}

function generateCSS(pageTree: EditorNode): string {
  let baseCSS = '';
  const tabletCSS: string[] = [];
  const mobileCSS: string[] = [];

  function walk(node: EditorNode) {
    const className = `.node-${node.id.substring(0, 8)}`;

    // Base styles (desktop)
    if (Object.keys(node.styles).length > 0) {
      baseCSS += `${className} {\n    ${styleToString(node.styles)}\n  }\n\n`;
    }

    // Tablet overrides
    if (node.responsiveStyles?.tablet && Object.keys(node.responsiveStyles.tablet).length > 0) {
      tabletCSS.push(`${className} {\n    ${styleToString(node.responsiveStyles.tablet)}\n  }`);
    }

    // Mobile overrides
    if (node.responsiveStyles?.mobile && Object.keys(node.responsiveStyles.mobile).length > 0) {
      mobileCSS.push(`${className} {\n    ${styleToString(node.responsiveStyles.mobile)}\n  }`);
    }

    node.children.forEach(walk);
  }

  walk(pageTree);

  let responsiveCSS = '';
  if (tabletCSS.length > 0) {
    responsiveCSS += `\n  /* Tablet styles */\n  @media (max-width: 1023px) {\n    ${tabletCSS.join('\n\n    ')}\n  }\n`;
  }
  if (mobileCSS.length > 0) {
    responsiveCSS += `\n  /* Mobile styles */\n  @media (max-width: 639px) {\n    ${mobileCSS.join('\n\n    ')}\n  }\n`;
  }

  return baseCSS + responsiveCSS;
}

function generateHTML(node: EditorNode, depth: number = 0): string {
  const def = ComponentRegistry[node.type];
  const indent = '  '.repeat(depth + 1);
  const className = `node-${node.id.substring(0, 8)}`;
  const styleAttr = Object.keys(node.styles).length > 0 ? ` class="${className}"` : '';

  if (!def) {
    return `${indent}<div${styleAttr}>Unknown: ${node.type}</div>`;
  }

  switch (node.type) {
    case 'Text': {
      const tag = (node.props.tag as string) || 'p';
      const content = (node.props.content as string) || '';
      return `${indent}<${tag}${styleAttr}>${escapeHtml(content)}</${tag}>`;
    }
    case 'Button': {
      const label = (node.props.label as string) || 'Button';
      return `${indent}<button${styleAttr}>${escapeHtml(label)}</button>`;
    }
    case 'Image': {
      const src = (node.props.src as string) || '';
      const alt = (node.props.alt as string) || '';
      return `${indent}<img src="${escapeAttr(src)}" alt="${escapeAttr(alt)}"${styleAttr} />`;
    }
    case 'Container':
    default: {
      const children = node.children
        .map(child => generateHTML(child, depth + 1))
        .join('\n');
      const tag = def?.isContainer ? 'div' : 'div';
      return `${indent}<${tag}${styleAttr}>\n${children}\n${indent}</${tag}>`;
    }
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttr(str: string): string {
  return str.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function exportToHTML(pageTree: EditorNode): string {
  const css = generateCSS(pageTree);
  const body = generateHTML(pageTree);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Exported Page</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Roboto:wght@300;400;500;700&display=swap" rel="stylesheet" />
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      -webkit-font-smoothing: antialiased;
    }

${css}
  </style>
</head>
<body>
${body}
</body>
</html>`;
}

export function exportToJSON(pageTree: EditorNode): string {
  return JSON.stringify(pageTree, null, 2);
}

export function validateJSON(json: string): { valid: boolean; error?: string; tree?: EditorNode } {
  try {
    const tree = JSON.parse(json) as EditorNode;

    // Basic validation
    if (!tree.id || !tree.type) {
      return { valid: false, error: 'Missing required fields: id, type' };
    }

    // Validate all nodes have required fields
    function validateNode(node: EditorNode): string | null {
      if (!node.id) return 'Node missing id';
      if (!node.type) return `Node ${node.id} missing type`;
      if (!Array.isArray(node.children)) return `Node ${node.id} children must be an array`;
      for (const child of node.children) {
        const err = validateNode(child);
        if (err) return err;
      }
      return null;
    }

    const err = validateNode(tree);
    if (err) return { valid: false, error: err };

    return { valid: true, tree };
  } catch (e) {
    return { valid: false, error: `Invalid JSON: ${(e as Error).message}` };
  }
}
