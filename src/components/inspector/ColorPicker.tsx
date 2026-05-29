import React, { useState, useCallback } from 'react';

interface ColorPickerProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ value, onChange, label }) => {
  const [inputValue, setInputValue] = useState(value);

  const handleHexChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newVal = e.target.value;
    setInputValue(newVal);
    if (/^#[0-9a-fA-F]{6}$/.test(newVal) || /^#[0-9a-fA-F]{3}$/.test(newVal) || /^#[0-9a-fA-F]{8}$/.test(newVal)) {
      onChange(newVal);
    }
  }, [onChange]);

  const handleBlur = useCallback(() => {
    if (!/^#[0-9a-fA-F]{3,8}$/.test(inputValue)) {
      setInputValue(value);
    }
  }, [inputValue, value]);

  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-xs text-slate-500 min-w-[60px]">{label}</span>}
      <input
        type="color"
        value={value || '#000000'}
        onChange={(e) => {
          onChange(e.target.value);
          setInputValue(e.target.value);
        }}
        className="color-picker-input flex-shrink-0"
      />
      <input
        type="text"
        value={inputValue}
        onChange={handleHexChange}
        onBlur={handleBlur}
        className="flex-1 px-2 py-1 text-xs border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-400 font-mono"
        placeholder="#000000"
      />
    </div>
  );
};
