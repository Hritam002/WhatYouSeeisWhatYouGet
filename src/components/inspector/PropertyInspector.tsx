import React, { useState, useCallback } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { ComponentRegistry } from '@/registry/ComponentRegistry';
import { ColorPicker } from './ColorPicker';
import { ChevronDown, ChevronRight, Type, Layout, Palette, Smartphone, Tablet, Monitor, X } from 'lucide-react';
import { getEffectiveStyles, isStyleOverridden, getStyleSource } from '@/utils/responsive';
import type { Breakpoint } from '@/types/editor';

const FONT_FAMILIES = [
  'Arial', 'Georgia', 'Helvetica', 'Inter', 'Merriweather',
  'Montserrat', 'Open Sans', 'Playfair Display', 'Roboto',
  'Lato', 'Poppins', 'system-ui', 'serif',
];

const TEXT_ALIGN_OPTIONS = [
  { label: 'Left', value: 'left' },
  { label: 'Center', value: 'center' },
  { label: 'Right', value: 'right' },
  { label: 'Justify', value: 'justify' },
];

const DISPLAY_OPTIONS = [
  { label: 'Block', value: 'block' },
  { label: 'Flex', value: 'flex' },
  { label: 'Inline', value: 'inline' },
  { label: 'Inline-block', value: 'inline-block' },
  { label: 'None', value: 'none' },
];

const FLEX_DIRECTION_OPTIONS = [
  { label: 'Row', value: 'row' },
  { label: 'Column', value: 'column' },
];

interface SectionProps {
  label: string;
  icon: React.ReactNode;
  defaultExpanded?: boolean;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ label, icon, defaultExpanded = true, children }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  return (
    <div className="border-b border-slate-100">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 w-full px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
      >
        {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        {icon}
        {label}
      </button>
      {expanded && <div className="px-3 pb-3 space-y-2">{children}</div>}
    </div>
  );
};

interface FieldProps {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  type?: 'text' | 'number' | 'select';
  options?: { label: string; value: string }[];
  placeholder?: string;
  suffix?: string;
}

const Field: React.FC<FieldProps> = ({ label, value, onChange, type = 'text', options, placeholder, suffix }) => {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-500 w-[72px] flex-shrink-0">{label}</span>
      {type === 'select' && options ? (
        <select
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 bg-white"
        >
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      ) : type === 'number' ? (
        <div className="flex items-center flex-1">
          <input
            type="number"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
          {suffix && <span className="text-xs text-slate-400 ml-1">{suffix}</span>}
        </div>
      ) : (
        <input
          type="text"
          value={String(value)}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400"
        />
      )}
    </div>
  );
};

const CollapsibleGroup: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-800 py-1"
      >
        {open ? <ChevronDown size={10} /> : <ChevronRight size={10} />}
        {title}
      </button>
      {open && <div className="ml-2 space-y-1">{children}</div>}
    </div>
  );
};

const BP_ICONS: Record<Breakpoint, React.ReactNode> = {
  desktop: <Monitor size={12} />,
  tablet: <Tablet size={12} />,
  mobile: <Smartphone size={12} />,
};

export const PropertyInspector: React.FC = () => {
  const pageTree = useEditorStore(s => s.pageTree);
  const selectedIds = useEditorStore(s => s.selectedIds);
  const updateNodeProps = useEditorStore(s => s.updateNodeProps);
  const updateNodeStyles = useEditorStore(s => s.updateNodeStyles);
  const pageSettings = useEditorStore(s => s.pageSettings);
  const setPageSettings = useEditorStore(s => s.setPageSettings);
  const breakpoint = useEditorStore(s => s.breakpoint);
  const setNodeResponsiveStyle = useEditorStore(s => s.setNodeResponsiveStyle);
  const removeNodeResponsiveStyle = useEditorStore(s => s.removeNodeResponsiveStyle);

  const selectedNode = selectedIds.length === 1
    ? (() => {
        function findNode(node: typeof pageTree, id: string): typeof node | null {
          if (node.id === id) return node;
          for (const child of node.children) {
            const found = findNode(child, id);
            if (found) return found;
          }
          return null;
        }
        return findNode(pageTree, selectedIds[0]);
      })()
    : null;

  const isResponsive = breakpoint !== 'desktop';

  const handleStyleChange = useCallback((key: string, value: string | number) => {
    if (!selectedNode) return;
    if (breakpoint === 'desktop') {
      updateNodeStyles(selectedNode.id, { [key]: value });
    } else {
      setNodeResponsiveStyle(selectedNode.id, breakpoint, { [key]: value });
    }
  }, [selectedNode, breakpoint, updateNodeStyles, setNodeResponsiveStyle]);

  const handleRemoveOverride = useCallback((key: string) => {
    if (!selectedNode || !isResponsive) return;
    removeNodeResponsiveStyle(selectedNode.id, breakpoint, [key]);
  }, [selectedNode, breakpoint, isResponsive, removeNodeResponsiveStyle]);

  const handlePropChange = useCallback((key: string, value: unknown) => {
    if (selectedNode) {
      updateNodeProps(selectedNode.id, { [key]: value });
    }
  }, [selectedNode, updateNodeProps]);

  // Strip px suffix from style values for number inputs
  const pxValue = (val: string | number | undefined | null, fallback: number): number => {
    if (val === undefined || val === null) return fallback;
    const str = String(val);
    const num = parseInt(str.replace(/px$/i, ''), 10);
    return isNaN(num) ? fallback : num;
  };

  const pxChange = (key: string) => (v: string) => {
    handleStyleChange(key, v.endsWith('px') ? v : `${v}px`);
  };

  if (!selectedNode) {
    // Page-level settings when no element is selected
    return (
      <div className="h-full flex flex-col bg-white border-l border-slate-200">
        <div className="px-4 py-3 border-b border-slate-100">
          <h2 className="text-sm font-semibold text-slate-700">Page Settings</h2>
        </div>
        <div className="flex-1 overflow-y-auto editor-scrollbar">
          <div className="p-3 space-y-3">
            <Field
              label="Canvas Width"
              value={pageSettings.canvasWidth}
              onChange={(v) => setPageSettings({ canvasWidth: Number(v) })}
              type="number"
              suffix="px"
            />
            <ColorPicker
              label="Background"
              value={pageSettings.backgroundColor}
              onChange={(v) => setPageSettings({ backgroundColor: v })}
            />
          </div>
        </div>
      </div>
    );
  }

  const def = ComponentRegistry[selectedNode.type];
  const effectiveStyles = getEffectiveStyles(selectedNode, breakpoint);

  // Wrap a field to show responsive override status
  const ResponsiveField: React.FC<{
    label: string;
    value: string | number;
    onChange: (v: string) => void;
    type?: 'text' | 'number' | 'select';
    options?: { label: string; value: string }[];
    placeholder?: string;
    suffix?: string;
    styleKey: string;
  }> = ({ styleKey, onChange: fieldOnChange, ...fieldProps }) => {
    const overridden = isResponsive && isStyleOverridden(selectedNode, styleKey, breakpoint);
    const source = isResponsive ? getStyleSource(selectedNode, styleKey, breakpoint) : 'base';

    // Show the effective value in the field when overridden
    const displayValue = isResponsive && source !== 'base'
      ? String(effectiveStyles[styleKey] ?? fieldProps.value)
      : fieldProps.value;

    return (
      <div className="relative">
        <div className="flex items-center gap-1">
          {overridden && (
            <button
              onClick={() => handleRemoveOverride(styleKey)}
              className="text-blue-500 hover:text-blue-700 flex-shrink-0"
              title={`Remove ${breakpoint} override`}
            >
              <X size={10} />
            </button>
          )}
          <div className="flex-1">
            <Field {...fieldProps} value={displayValue} onChange={fieldOnChange} />
          </div>
        </div>
        {isResponsive && source !== 'base' && (
          <div className="flex items-center gap-0.5 mt-0.5 ml-[76px]">
            {BP_ICONS[source]}
            <span className="text-[10px] text-blue-500 font-medium">
              {source} override
            </span>
          </div>
        )}
        {isResponsive && source === 'base' && (
          <div className="flex items-center gap-0.5 mt-0.5 ml-[76px]">
            <div className="w-2.5 h-2.5 rounded-full border border-slate-300 flex items-center justify-center">
              <div className="w-1 h-1 rounded-full bg-slate-300" />
            </div>
            <span className="text-[10px] text-slate-400">
              Click to add {breakpoint} override
            </span>
          </div>
        )}
      </div>
    );
  };

  // Responsive header banner
  const ResponsiveBanner: React.FC = () => {
    if (!isResponsive) return null;
    return (
      <div className="px-3 py-2 bg-blue-50 border-b border-blue-100">
        <div className="flex items-center gap-1.5 text-xs text-blue-700">
          {BP_ICONS[breakpoint]}
          <span className="font-medium capitalize">{breakpoint}</span>
          <span className="text-blue-500">— editing responsive overrides</span>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col bg-white border-l border-slate-200">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100">
        <h2 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
          {selectedNode.type}
          {isResponsive && (
            <span className="text-[10px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded font-medium capitalize">
              {breakpoint}
            </span>
          )}
        </h2>
        <p className="text-xs text-slate-400 truncate mt-0.5">{selectedNode.id}</p>
      </div>

      <ResponsiveBanner />

      {/* Props section */}
      {def && def.propDefinitions.length > 0 && (
        <div className="border-b border-slate-100">
          <Section label="Content" icon={<Type size={12} />}>
            {def.propDefinitions.map((propDef) => (
              <Field
                key={propDef.name}
                label={propDef.label}
                value={String(selectedNode.props[propDef.name] ?? propDef.defaultValue)}
                onChange={(v) => handlePropChange(propDef.name, v)}
                type={propDef.type === 'select' ? 'select' : 'text'}
                options={propDef.options}
              />
            ))}
          </Section>
        </div>
      )}

      {/* Typography */}
      <Section label="Typography" icon={<Type size={12} />}>
        <ResponsiveField
          label="Font"
          value={String(selectedNode.styles.fontFamily || 'Inter')}
          onChange={(v) => handleStyleChange('fontFamily', v)}
          type="select"
          options={FONT_FAMILIES.map(f => ({ label: f, value: f }))}
          styleKey="fontFamily"
        />
        <ResponsiveField
          label="Size"
          value={pxValue(selectedNode.styles.fontSize, 16)}
          onChange={pxChange('fontSize')}
          type="number"
          suffix="px"
          styleKey="fontSize"
        />
        <ResponsiveField
          label="Weight"
          value={String(selectedNode.styles.fontWeight || '400')}
          onChange={(v) => handleStyleChange('fontWeight', v)}
          type="select"
          options={[
            { label: '100', value: '100' },
            { label: '200', value: '200' },
            { label: '300', value: '300' },
            { label: '400', value: '400' },
            { label: '500', value: '500' },
            { label: '600', value: '600' },
            { label: '700', value: '700' },
            { label: '800', value: '800' },
            { label: '900', value: '900' },
          ]}
          styleKey="fontWeight"
        />
        <ColorPicker
          label="Color"
          value={String(effectiveStyles.color || '#000000')}
          onChange={(v) => handleStyleChange('color', v)}
        />
        <ResponsiveField
          label="Align"
          value={String(selectedNode.styles.textAlign || 'left')}
          onChange={(v) => handleStyleChange('textAlign', v)}
          type="select"
          options={TEXT_ALIGN_OPTIONS}
          styleKey="textAlign"
        />
        <ResponsiveField
          label="Line H."
          value={String(selectedNode.styles.lineHeight || '1.5')}
          onChange={(v) => handleStyleChange('lineHeight', v)}
          styleKey="lineHeight"
        />
        <ResponsiveField
          label="Spacing"
          value={pxValue(selectedNode.styles.letterSpacing, 0)}
          onChange={pxChange('letterSpacing')}
          type="number"
          suffix="px"
          styleKey="letterSpacing"
        />
      </Section>

      {/* Layout */}
      <Section label="Layout" icon={<Layout size={12} />}>
        <ResponsiveField
          label="Display"
          value={String(selectedNode.styles.display || 'block')}
          onChange={(v) => handleStyleChange('display', v)}
          type="select"
          options={DISPLAY_OPTIONS}
          styleKey="display"
        />
        {effectiveStyles.display === 'flex' && (
          <>
            <ResponsiveField
              label="Direction"
              value={String(selectedNode.styles.flexDirection || 'column')}
              onChange={(v) => handleStyleChange('flexDirection', v)}
              type="select"
              options={FLEX_DIRECTION_OPTIONS}
              styleKey="flexDirection"
            />
            <ResponsiveField
              label="Align"
              value={String(selectedNode.styles.alignItems || 'flex-start')}
              onChange={(v) => handleStyleChange('alignItems', v)}
              type="select"
              options={[
                { label: 'Start', value: 'flex-start' },
                { label: 'Center', value: 'center' },
                { label: 'End', value: 'flex-end' },
                { label: 'Stretch', value: 'stretch' },
              ]}
              styleKey="alignItems"
            />
            <ResponsiveField
              label="Justify"
              value={String(selectedNode.styles.justifyContent || 'flex-start')}
              onChange={(v) => handleStyleChange('justifyContent', v)}
              type="select"
              options={[
                { label: 'Start', value: 'flex-start' },
                { label: 'Center', value: 'center' },
                { label: 'End', value: 'flex-end' },
                { label: 'Between', value: 'space-between' },
                { label: 'Around', value: 'space-around' },
              ]}
              styleKey="justifyContent"
            />
            <ResponsiveField
              label="Gap"
              value={pxValue(selectedNode.styles.gap, 0)}
              onChange={pxChange('gap')}
              type="number"
              suffix="px"
              styleKey="gap"
            />
          </>
        )}
        <ResponsiveField
          label="Width"
          value={String(selectedNode.styles.width || 'auto')}
          onChange={(v) => handleStyleChange('width', v)}
          styleKey="width"
        />
        <ResponsiveField
          label="Height"
          value={String(selectedNode.styles.height || 'auto')}
          onChange={(v) => handleStyleChange('height', v)}
          styleKey="height"
        />
        <CollapsibleGroup title="Padding">
          <ResponsiveField
            label="Top"
            value={pxValue(selectedNode.styles.paddingTop, 0)}
            onChange={pxChange('paddingTop')}
            type="number"
            suffix="px"
            styleKey="paddingTop"
          />
          <ResponsiveField
            label="Right"
            value={pxValue(selectedNode.styles.paddingRight, 0)}
            onChange={pxChange('paddingRight')}
            type="number"
            suffix="px"
            styleKey="paddingRight"
          />
          <ResponsiveField
            label="Bottom"
            value={pxValue(selectedNode.styles.paddingBottom, 0)}
            onChange={pxChange('paddingBottom')}
            type="number"
            suffix="px"
            styleKey="paddingBottom"
          />
          <ResponsiveField
            label="Left"
            value={pxValue(selectedNode.styles.paddingLeft, 0)}
            onChange={pxChange('paddingLeft')}
            type="number"
            suffix="px"
            styleKey="paddingLeft"
          />
        </CollapsibleGroup>
        <CollapsibleGroup title="Margin">
          <ResponsiveField
            label="Top"
            value={pxValue(selectedNode.styles.marginTop, 0)}
            onChange={pxChange('marginTop')}
            type="number"
            suffix="px"
            styleKey="marginTop"
          />
          <ResponsiveField
            label="Right"
            value={pxValue(selectedNode.styles.marginRight, 0)}
            onChange={pxChange('marginRight')}
            type="number"
            suffix="px"
            styleKey="marginRight"
          />
          <ResponsiveField
            label="Bottom"
            value={pxValue(selectedNode.styles.marginBottom, 0)}
            onChange={pxChange('marginBottom')}
            type="number"
            suffix="px"
            styleKey="marginBottom"
          />
          <ResponsiveField
            label="Left"
            value={pxValue(selectedNode.styles.marginLeft, 0)}
            onChange={pxChange('marginLeft')}
            type="number"
            suffix="px"
            styleKey="marginLeft"
          />
        </CollapsibleGroup>
      </Section>

      {/* Appearance */}
      <Section label="Appearance" icon={<Palette size={12} />}>
        <ColorPicker
          label="Bg Color"
          value={String(effectiveStyles.backgroundColor || 'transparent')}
          onChange={(v) => handleStyleChange('backgroundColor', v)}
        />
        <ResponsiveField
          label="Border"
          value={String(selectedNode.styles.border || 'none')}
          onChange={(v) => handleStyleChange('border', v)}
          styleKey="border"
        />
        <ResponsiveField
          label="Radius"
          value={pxValue(selectedNode.styles.borderRadius, 0)}
          onChange={pxChange('borderRadius')}
          type="number"
          suffix="px"
          styleKey="borderRadius"
        />
        <ResponsiveField
          label="Opacity"
          value={selectedNode.styles.opacity !== undefined ? Number(selectedNode.styles.opacity) : 100}
          onChange={(v) => handleStyleChange('opacity', v)}
          type="number"
          styleKey="opacity"
        />
      </Section>
    </div>
  );
};
