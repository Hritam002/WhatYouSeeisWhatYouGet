import type { EditorNode, Breakpoint } from '@/types/editor';

/**
 * Computes the effective styles for a node at a given breakpoint.
 * Desktop uses base styles only.
 * Tablet merges: base styles + tablet overrides.
 * Mobile merges: base styles + tablet overrides + mobile overrides.
 */
export function getEffectiveStyles(
  node: EditorNode,
  breakpoint: Breakpoint
): Record<string, string | number> {
  if (breakpoint === 'desktop') {
    return { ...node.styles };
  }

  const base = { ...node.styles };
  const rs = node.responsiveStyles;

  // Apply tablet overrides on top of base
  if (rs?.tablet) {
    Object.assign(base, rs.tablet);
  }

  // Apply mobile overrides on top of tablet
  if (breakpoint === 'mobile' && rs?.mobile) {
    Object.assign(base, rs.mobile);
  }

  return base;
}

/**
 * Returns the overridden styles for a node at a specific breakpoint,
 * or undefined if no overrides exist.
 */
export function getBreakpointOverrides(
  node: EditorNode,
  breakpoint: Breakpoint
): Record<string, string | number> | undefined {
  if (breakpoint === 'desktop') return undefined;
  return node.responsiveStyles?.[breakpoint];
}

/**
 * Checks if a specific style key is overridden at a given breakpoint.
 */
export function isStyleOverridden(
  node: EditorNode,
  styleKey: string,
  breakpoint: Breakpoint
): boolean {
  if (breakpoint === 'desktop') return false;
  const overrides = node.responsiveStyles?.[breakpoint];
  return overrides ? styleKey in overrides : false;
}

/**
 * Gets the source breakpoint for a style value.
 * Returns the breakpoint where the value was actually set.
 * E.g., if fontSize is overridden on tablet but not mobile, and we're on mobile,
 * it returns 'tablet' (the effective source).
 */
export function getStyleSource(
  node: EditorNode,
  styleKey: string,
  breakpoint: Breakpoint
): 'base' | Breakpoint {
  if (breakpoint === 'mobile') {
    if (node.responsiveStyles?.mobile?.[styleKey] !== undefined) return 'mobile';
  }
  if (breakpoint === 'mobile' || breakpoint === 'tablet') {
    if (node.responsiveStyles?.tablet?.[styleKey] !== undefined) return 'tablet';
  }
  return 'base';
}
