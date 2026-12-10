import React from 'react';
import {
  X,
  RotateCcw,
  Plus,
  Minus,
  Eye,
  Palette,
  Type,
  Sliders,
} from 'lucide-react';
import {
  FONT_OPTIONS,
  THEME_PRESETS,
  DEFAULT_A11Y_SETTINGS,
} from '../constants/accessibility';

function StepperControl({
  label,
  value,
  unit = '',
  min,
  max,
  step,
  onChange,
  format = (v) => v,
}) {
  const decrease = () => onChange(Math.max(min, Number((value - step).toFixed(3))));
  const increase = () => onChange(Math.min(max, Number((value + step).toFixed(3))));

  return (
    <div style={{ marginBottom: '1rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '0.35rem',
          fontSize: '0.92rem',
          fontWeight: 600,
        }}
      >
        <span>{label}</span>
        <span style={{ color: 'var(--accent-color)', fontWeight: 700 }}>
          {format(value)}
          {unit}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <button
          type="button"
          onClick={decrease}
          aria-label={`Decrease ${label}`}
          style={btnStyle}
        >
          <Minus size={16} />
        </button>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={label}
          style={{ flex: 1, accentColor: 'var(--accent-color)', cursor: 'pointer' }}
        />
        <button
          type="button"
          onClick={increase}
          aria-label={`Increase ${label}`}
          style={btnStyle}
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}

const btnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '34px',
  height: '34px',
  borderRadius: '8px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-alt-color)',
  color: 'var(--text-color)',
  cursor: 'pointer',
};

export function AccessibilityPanel({ isOpen, onClose, settings, setSettings }) {
  if (!isOpen) return null;

  const update = (patch) => setSettings((prev) => ({ ...prev, ...patch }));
  const updateCustomColor = (key, val) =>
    setSettings((prev) => ({
      ...prev,
      customColors: { ...prev.customColors, enabled: true, [key]: val },
    }));

  return (
    <aside
      aria-label="Accessibility and Reading Settings"
      style={{
        position: 'fixed',
        top: 0,
        right: 0,
        bottom: 0,
        width: 'min(400px, 94vw)',
        background: 'var(--surface-color)',
        color: 'var(--text-color)',
        borderLeft: '2px solid var(--border-color)',
        boxShadow: '-8px 0 30px rgba(0, 0, 0, 0.25)',
        zIndex: 60,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          padding: '1rem 1.25rem',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Sliders size={20} color="var(--accent-color)" />
          <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--heading-color)' }}>
            Reading & Accessibility
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings panel"
          style={{
            ...btnStyle,
            width: '36px',
            height: '36px',
          }}
        >
          <X size={18} />
        </button>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
        {/* Font Family */}
        <section style={{ marginBottom: '1.5rem' }}>
          <div style={sectionHeaderStyle}>
            <Type size={17} />
            <span>Font Family (Eye Focus & Clarity)</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {FONT_OPTIONS.map((font) => {
              const active = settings.fontId === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => update({ fontId: font.id })}
                  style={{
                    textAlign: 'left',
                    padding: '0.65rem 0.85rem',
                    borderRadius: '10px',
                    border: active
                      ? '2px solid var(--accent-color)'
                      : '1px solid var(--border-color)',
                    background: active ? 'var(--surface-alt-color)' : 'var(--bg-color)',
                    color: 'var(--text-color)',
                    cursor: 'pointer',
                    fontFamily: font.value,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{font.label}</div>
                  <div
                    style={{
                      fontSize: '0.78rem',
                      color: 'var(--muted-color)',
                      marginTop: '0.15rem',
                    }}
                  >
                    {font.description}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Spacing & Size */}
        <section style={{ marginBottom: '1.5rem' }}>
          <div style={sectionHeaderStyle}>
            <Sliders size={17} />
            <span>Size & Spacing</span>
          </div>
          <StepperControl
            label="Font Size"
            value={settings.fontSize}
            unit="px"
            min={14}
            max={34}
            step={1}
            onChange={(fontSize) => update({ fontSize })}
          />
          <StepperControl
            label="Line Height"
            value={settings.lineHeight}
            min={1.2}
            max={2.8}
            step={0.05}
            format={(v) => v.toFixed(2)}
            onChange={(lineHeight) => update({ lineHeight })}
          />
          <StepperControl
            label="Letter Spacing"
            value={settings.letterSpacing}
            unit="em"
            min={-0.02}
            max={0.2}
            step={0.01}
            format={(v) => v.toFixed(2)}
            onChange={(letterSpacing) => update({ letterSpacing })}
          />
          <StepperControl
            label="Word Spacing"
            value={settings.wordSpacing}
            unit="em"
            min={0}
            max={0.4}
            step={0.02}
            format={(v) => v.toFixed(2)}
            onChange={(wordSpacing) => update({ wordSpacing })}
          />
          <StepperControl
            label="Paragraph Spacing"
            value={settings.paragraphSpacing}
            unit="em"
            min={0.8}
            max={2.6}
            step={0.1}
            format={(v) => v.toFixed(1)}
            onChange={(paragraphSpacing) => update({ paragraphSpacing })}
          />
          <StepperControl
            label="Page Width"
            value={settings.maxWidth}
            unit="ch"
            min={45}
            max={105}
            step={5}
            onChange={(maxWidth) => update({ maxWidth })}
          />
        </section>

        {/* Color & Contrast */}
        <section style={{ marginBottom: '1.5rem' }}>
          <div style={sectionHeaderStyle}>
            <Palette size={17} />
            <span>Color & Contrast</span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.5rem',
              marginBottom: '1rem',
            }}
          >
            {THEME_PRESETS.map((theme) => {
              const active = !settings.customColors.enabled && settings.themeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() =>
                    setSettings((prev) => ({
                      ...prev,
                      themeId: theme.id,
                      customColors: {
                        ...prev.customColors,
                        enabled: false,
                        bg: theme.bg,
                        text: theme.text,
                        heading: theme.heading,
                        accent: theme.accent,
                      },
                    }))
                  }
                  style={{
                    padding: '0.6rem 0.7rem',
                    borderRadius: '10px',
                    border: active
                      ? '2px solid var(--accent-color)'
                      : '1px solid var(--border-color)',
                    background: theme.bg,
                    color: theme.text,
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span
                      style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '50%',
                        background: theme.accent,
                        display: 'inline-block',
                        flexShrink: 0,
                      }}
                    />
                    <span>{theme.name}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              padding: '0.85rem',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-color)',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontWeight: 600,
                fontSize: '0.9rem',
                marginBottom: '0.75rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={settings.customColors.enabled}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    customColors: { ...prev.customColors, enabled: e.target.checked },
                  }))
                }
              />
              <span>Use Custom Colors</span>
            </label>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.65rem',
              }}
            >
              {[
                ['bg', 'Background'],
                ['text', 'Body Text'],
                ['heading', 'Headings'],
                ['accent', 'Accent / Links'],
              ].map(([key, label]) => (
                <label
                  key={key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                    gap: '0.4rem',
                  }}
                >
                  <span>{label}</span>
                  <input
                    type="color"
                    value={settings.customColors[key]}
                    onChange={(e) => updateCustomColor(key, e.target.value)}
                    style={{
                      width: '36px',
                      height: '28px',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      background: 'transparent',
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        </section>

        {/* Eye Focus Aids */}
        <section style={{ marginBottom: '1.5rem' }}>
          <div style={sectionHeaderStyle}>
            <Eye size={17} />
            <span>Eye Focus Aids</span>
          </div>
          <label style={toggleRowStyle}>
            <div>
              <div style={{ fontWeight: 600 }}>Reading Ruler</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted-color)' }}>
                Highlights the line your cursor is on
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.readingRuler}
              onChange={(e) => update({ readingRuler: e.target.checked })}
            />
          </label>

          <label style={toggleRowStyle}>
            <div>
              <div style={{ fontWeight: 600 }}>Contrast Boost</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted-color)' }}>
                Bolder text weight and stronger borders
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.contrastBoost}
              onChange={(e) => update({ contrastBoost: e.target.checked })}
            />
          </label>

          <label style={toggleRowStyle}>
            <div>
              <div style={{ fontWeight: 600 }}>Focus Mode</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted-color)' }}>
                Hide the chapter sidebar while reading
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.focusMode}
              onChange={(e) => update({ focusMode: e.target.checked })}
            />
          </label>
        </section>

        <button
          type="button"
          onClick={() => setSettings(DEFAULT_A11Y_SETTINGS)}
          style={{
            width: '100%',
            padding: '0.75rem',
            borderRadius: '10px',
            border: '1px solid var(--border-color)',
            background: 'var(--surface-alt-color)',
            color: 'var(--text-color)',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
        >
          <RotateCcw size={16} />
          <span>Reset to Accessible Defaults</span>
        </button>
      </div>
    </aside>
  );
}

const sectionHeaderStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.45rem',
  fontWeight: 700,
  fontSize: '0.95rem',
  color: 'var(--heading-color)',
  marginBottom: '0.75rem',
};

const toggleRowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '0.65rem 0.75rem',
  borderRadius: '10px',
  border: '1px solid var(--border-color)',
  background: 'var(--bg-color)',
  marginBottom: '0.5rem',
  cursor: 'pointer',
};
