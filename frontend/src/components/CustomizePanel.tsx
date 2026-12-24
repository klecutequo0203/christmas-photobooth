import React, { useState } from 'react';
import {
  BorderStyle,
  BrushMode,
  CaptionFont,
  CustomizeState,
  DEFAULT_CUSTOMIZE,
  ExportSize,
  StickerCategory,
  StickerDef,
  StickerTint,
} from '../types/photobooth';
import { FRAME_STYLES, PHOTO_PRESETS } from '../engine/palettes';
import { IG_FILTERS } from '../engine/igFilters';
import { SmoothSlider } from './SmoothSlider';

interface CustomizePanelProps {
  customize: CustomizeState;
  stickers: StickerDef[];
  previewPhotoUrl?: string;
  canUndo: boolean;
  onChange: (patch: Partial<CustomizeState>) => void;
  onLetItSnow: () => void;
  onClearDecorations: () => void;
  onUndo: () => void;
  onResetAll: () => void;
  onAddSticker: (stickerId: string) => void;
  onBackToPhotos: () => void;
  onPrint: () => void;
}

type StudioTab = 'look' | 'decor' | 'export';

const FONT_OPTIONS: { id: CaptionFont; label: string; className: string }[] = [
  { id: 'script', label: 'Italic', className: 'font-serif italic text-[15px]' },
  { id: 'serif', label: 'Serif', className: 'font-serif text-[14px]' },
  { id: 'y2k', label: 'Y2K', className: 'font-display font-bold text-[11px] uppercase' },
  { id: 'mono', label: 'Mono', className: 'font-mono text-[10px] uppercase' },
];

const TINT_OPTIONS: { id: StickerTint; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'white', label: 'White' },
  { id: 'chrome', label: 'Chrome' },
  { id: 'ice', label: 'Ice' },
  { id: 'black', label: 'Ink' },
];

const SIZE_OPTIONS: { id: ExportSize; label: string; dims: string; desc: string }[] = [
  { id: 'strip', label: 'Original Cut', dims: 'As framed', desc: 'Authentic booth print ratio' },
  { id: 'square', label: 'Square Post', dims: '1080×1080', desc: 'Centered on archival backdrop' },
  { id: 'story', label: 'Story Card', dims: '1080×1920', desc: 'Ready for IG / TikTok stories' },
];

export const CustomizePanel: React.FC<CustomizePanelProps> = ({
  customize,
  stickers,
  previewPhotoUrl,
  canUndo,
  onChange,
  onLetItSnow,
  onClearDecorations,
  onUndo,
  onResetAll,
  onAddSticker,
  onBackToPhotos,
  onPrint,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('look');
  const [stickerCat, setStickerCat] = useState<'all' | StickerCategory>('all');
  const visibleStickers =
    stickerCat === 'all' ? stickers : stickers.filter((s) => s.category === stickerCat);
  const originalPreset = PHOTO_PRESETS.find((p) => p.id === 'original');
  const filmPresets = PHOTO_PRESETS.filter((p) => p.id !== 'original');

  return (
    <aside className="studio-panel w-full max-w-[428px] lg:h-[81vh] flex flex-col overflow-hidden">
      {/* Soft Frosted Studio Header */}
      <div className="px-5 pt-4 pb-3.5 border-b border-[#122e66]/10 bg-white/55">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-serif italic font-semibold text-[28px] leading-none text-[#152038]">
              Customise
            </h2>
            <p className="mono-label text-[9px] text-ink-muted mt-1 whitespace-nowrap">
              Studio Editor
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onLetItSnow}
              className="btn-outline px-2.5 py-1.5 text-[10.5px] flex items-center gap-1"
            >
              <img
                src="/api/assets/stickers/y2k-halftone-sparkle.png"
                alt=""
                className="w-3 h-3 object-contain"
              />
              Snow+
            </button>
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="btn-outline px-2.5 py-1.5 text-[10.5px]"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={onResetAll}
              className="btn-outline px-2.5 py-1.5 text-[10.5px]"
            >
              Reset
            </button>
          </div>
        </div>

        {/* Sleek Recessed Glass Tab Tray */}
        <div className="ui-segment-tray grid grid-cols-3 gap-1">
          {([
            { id: 'look', label: 'Look' },
            { id: 'decor', label: 'Stickers' },
            { id: 'export', label: 'Export' },
          ] as { id: StudioTab; label: string }[]).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 text-[11.5px] ${
                  isActive ? 'ui-segment-active' : 'ui-segment-idle'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Active Tab Body */}
      <div className="flex-1 overflow-y-auto thin-scroll px-5 py-4 space-y-5">
        {activeTab === 'look' && (
          <>
            {/* Original (No FX) + 9 Photographic Film Presets (balanced 3×3 grid) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[9.5px] text-ink-muted">Photo Presets</span>
                <span className="font-mono text-[9px] text-ink-muted/75">
                  Original + {filmPresets.length} looks
                </span>
              </div>

              {originalPreset && (
                <button
                  type="button"
                  onClick={() => onChange(originalPreset.patch)}
                  className={`w-full rounded-[11px] px-2.5 py-2 flex items-center justify-between gap-2.5 transition-all border ${
                    customize.photoPreset === originalPreset.id
                      ? 'border-[#1746ad] bg-[#eef4ff] shadow-[0_4px_12px_rgba(23,70,173,0.16)]'
                      : 'border-[#122e66]/10 bg-white/80 hover:border-[#1746ad]/45 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-10 h-6 rounded-[6px] border border-black/10 shrink-0 shadow-inner"
                      style={{ background: originalPreset.swatch }}
                    />
                    <div className="text-left min-w-0">
                      <span className="font-sans font-semibold text-[10.5px] text-[#152038] leading-tight block">
                        {originalPreset.label}
                      </span>
                      <span className="font-sans text-[9px] text-ink-muted block truncate">
                        {originalPreset.subtitle}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`rounded-full font-mono text-[8.5px] px-2 py-0.5 shrink-0 ${
                      customize.photoPreset === originalPreset.id
                        ? 'bg-[#0f3a9a] text-white'
                        : 'bg-[#e7eef8] text-ink-muted'
                    }`}
                  >
                    {customize.photoPreset === originalPreset.id ? 'Active' : 'Natural'}
                  </span>
                </button>
              )}

              <div className="grid grid-cols-3 gap-2">
                {filmPresets.map((preset) => {
                  const active = customize.photoPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChange(preset.patch)}
                      className={`rounded-[11px] p-1.5 text-center transition-all border ${
                        active
                          ? 'border-[#1746ad] bg-[#eef4ff] shadow-[0_4px_12px_rgba(23,70,173,0.16)] -translate-y-0.5'
                          : 'border-[#122e66]/10 bg-white/80 hover:border-[#1746ad]/45 hover:bg-white'
                      }`}
                    >
                      <div
                        className="w-full h-8 rounded-[7px] mb-1.5 border border-black/5 shadow-inner"
                        style={{ background: preset.swatch }}
                      />
                      <span className="font-sans font-semibold text-[9.5px] text-[#152038] leading-tight block truncate">
                        {preset.label}
                      </span>
                      <span className="font-sans text-[8.5px] text-ink-muted block truncate">
                        {preset.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Classic Instagram Photo Filters (live preview thumbnails) */}
            <div className="space-y-2.5 border-t border-[#122e66]/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[9.5px] text-ink-muted">Instagram Filters</span>
                <span className="font-mono text-[9px] text-ink-muted/75">
                  {IG_FILTERS.find((f) => f.id === customize.igFilter)?.label ?? 'Normal'}
                </span>
              </div>

              <div className="flex gap-2 overflow-x-auto max-w-full pb-1 thin-scroll -mx-1 px-1">
                {IG_FILTERS.map((f) => {
                  const active = customize.igFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          igFilter: f.id,
                          ...(f.id !== 'none' ? { photoPreset: 'original' } : {}),
                        })
                      }
                      className="flex flex-col items-center gap-1 shrink-0 focus:outline-none group"
                    >
                      <div
                        className={`w-14 h-14 rounded-[10px] overflow-hidden border-[1.5px] transition-all bg-[#e8eef7] ${
                          active
                            ? 'border-[#1746ad] shadow-[0_3px_10px_rgba(23,70,173,0.22)] scale-[1.03]'
                            : 'border-[#122e66]/12 group-hover:border-[#1746ad]/45'
                        }`}
                      >
                        {previewPhotoUrl ? (
                          <img
                            src={previewPhotoUrl}
                            alt={f.label}
                            className="w-full h-full object-cover"
                            style={{ filter: f.previewCss }}
                          />
                        ) : (
                          <div
                            className="w-full h-full bg-gradient-to-br from-[#2d62c8] via-[#d7e6f9] to-[#f4d4c6]"
                            style={{ filter: f.previewCss }}
                          />
                        )}
                      </div>
                      <span
                        className={`font-sans text-[9.5px] whitespace-nowrap ${
                          active ? 'font-semibold text-[#0f3a9a]' : 'text-ink-muted'
                        }`}
                      >
                        {f.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {customize.igFilter !== 'none' && (
                <SmoothSlider
                  label="Strength"
                  value={customize.igFilterStrength}
                  min={0}
                  max={100}
                  defaultValue={100}
                  suffix="%"
                  onChange={(v) => onChange({ igFilterStrength: v })}
                />
              )}
            </div>

            {/* 6 Reference-Learned Frame Styles */}
            <div className="space-y-2.5 border-t border-[#122e66]/10 pt-4">
              <span className="mono-label text-[9.5px] text-ink-muted block">Frame Style</span>
              <div className="grid grid-cols-3 gap-2">
                {FRAME_STYLES.map((st) => {
                  const active = customize.frameStyle === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          frameStyle: st.id,
                          ...(st.id === 'cyanotype' ? { paletteId: 'winter-blue' } : {}),
                          ...(st.id === 'white-stamp' ? { borderStyle: 'stamp' } : {}),
                        })
                      }
                      className={`rounded-[11px] p-1.5 text-center transition-all border ${
                        active
                          ? 'border-[#1746ad] bg-[#eef4ff] shadow-[0_4px_12px_rgba(23,70,173,0.15)]'
                          : 'border-[#122e66]/10 bg-white/80 hover:border-[#1746ad]/45 hover:bg-white'
                      }`}
                    >
                      <div
                        className="w-full h-7 rounded-[6px] border border-black/10 mb-1"
                        style={{ background: st.previewCss }}
                      />
                      <span className="font-sans font-medium text-[10px] text-[#152038] leading-tight block truncate">
                        {st.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Smooth LUT Sliders */}
            <div className="space-y-2.5 border-t border-[#122e66]/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[9.5px] text-ink-muted">Adjustments</span>
                <span className="font-mono text-[9px] text-ink-muted/75">dbl-click resets</span>
              </div>
              <SmoothSlider
                label="Density"
                value={customize.colorDensity}
                min={0}
                max={100}
                defaultValue={DEFAULT_CUSTOMIZE.colorDensity}
                suffix="%"
                onChange={(v) => onChange({ colorDensity: v })}
              />
              <SmoothSlider
                label="Exposure"
                value={customize.exposure}
                min={-50}
                max={50}
                defaultValue={DEFAULT_CUSTOMIZE.exposure}
                bipolar
                onChange={(v) => onChange({ exposure: v })}
              />
              <SmoothSlider
                label="Contrast"
                value={customize.contrast}
                min={-50}
                max={50}
                defaultValue={DEFAULT_CUSTOMIZE.contrast}
                bipolar
                onChange={(v) => onChange({ contrast: v })}
              />
              <SmoothSlider
                label="Paper"
                value={customize.paper}
                min={0}
                max={100}
                defaultValue={DEFAULT_CUSTOMIZE.paper}
                onChange={(v) => onChange({ paper: v })}
              />
              <SmoothSlider
                label="Frost"
                value={customize.frost}
                min={0}
                max={100}
                defaultValue={DEFAULT_CUSTOMIZE.frost}
                onChange={(v) => onChange({ frost: v })}
              />
              <SmoothSlider
                label="Glow"
                value={customize.glow}
                min={0}
                max={100}
                defaultValue={DEFAULT_CUSTOMIZE.glow}
                onChange={(v) => onChange({ glow: v })}
              />
            </div>

            {/* Edge Toggle */}
            <div className="grid grid-cols-[64px_1fr] items-center gap-2 border-t border-[#122e66]/10 pt-4">
              <span className="mono-label text-[10px] text-ink-muted">Edge</span>
              <div className="ui-segment-tray grid grid-cols-2 gap-1">
                {(['straight', 'stamp'] as BorderStyle[]).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onChange({ borderStyle: style })}
                    className={`py-1.5 text-[11px] ${
                      customize.borderStyle === style ? 'ui-segment-active' : 'ui-segment-idle'
                    }`}
                  >
                    {style === 'straight' ? 'Straight' : 'Stamp Cut'}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'decor' && (
          <>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[9.5px] text-ink-muted">Y2K Brush FX</span>
                <button
                  type="button"
                  onClick={onClearDecorations}
                  className="font-sans text-[11px] font-medium text-ink-muted hover:text-[#0f3a9a] transition-colors"
                >
                  Clear all
                </button>
              </div>
              <div className="ui-segment-tray grid grid-cols-3 gap-1">
                {(['off', 'snow', 'sparkles'] as BrushMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChange({ brushMode: mode })}
                    className={`py-1.5 text-[11px] capitalize ${
                      customize.brushMode === mode ? 'ui-segment-active' : 'ui-segment-idle'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              {customize.brushMode !== 'off' && (
                <SmoothSlider
                  label="Size"
                  value={customize.brushSize}
                  min={12}
                  max={60}
                  defaultValue={DEFAULT_CUSTOMIZE.brushSize}
                  onChange={(v) => onChange({ brushSize: v })}
                />
              )}
            </div>

            <div className="space-y-2 border-t border-[#122e66]/10 pt-4">
              <span className="mono-label text-[9.5px] text-ink-muted block">Sticker Tint</span>
              <div className="ui-segment-tray grid grid-cols-5 gap-0.5">
                {TINT_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChange({ stickerTint: t.id })}
                    className={`py-1 text-[10px] ${
                      customize.stickerTint === t.id ? 'ui-segment-active' : 'ui-segment-idle'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#122e66]/10 pt-4">
              <div className="flex items-center justify-between gap-2">
                <span className="mono-label text-[9.5px] text-ink-muted">Assets</span>
                <div className="flex flex-wrap gap-1">
                  {(['all', 'halftone', 'cyber', 'comic', 'character'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setStickerCat(cat)}
                      className={`rounded-full font-sans text-[10px] font-medium px-2.5 py-0.5 transition-all capitalize ${
                        stickerCat === cat
                          ? 'bg-[#0f3a9a] text-white shadow-sm'
                          : 'bg-[#e7eef8]/80 text-[#465775] hover:bg-[#dce6f5]'
                      }`}
                    >
                      {cat === 'character' ? 'Snoopy' : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1.5 max-h-[214px] overflow-y-auto thin-scroll pr-1">
                {visibleStickers.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    title={st.name}
                    onClick={() => onAddSticker(st.id)}
                    className="aspect-square rounded-[10px] border border-[#122e66]/10 bg-white/85 hover:border-[#1746ad] hover:bg-white hover:shadow-sm transition-all p-1.5 flex items-center justify-center"
                  >
                    <img
                      src={st.imageUrl}
                      alt={st.name}
                      className="max-w-full max-h-full object-contain pointer-events-none"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-[#122e66]/10 pt-4">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[9.5px] text-ink-muted">Caption</span>
                <label className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={customize.showDateStamp}
                    onChange={(e) => onChange({ showDateStamp: e.target.checked })}
                    className="accent-[#0f3a9a] rounded"
                  />
                  <span className="font-sans text-[11px] text-ink-muted">Date stamp</span>
                </label>
              </div>
              <input
                type="text"
                value={customize.caption}
                maxLength={60}
                placeholder="Merry Christmas 🎄"
                onChange={(e) => onChange({ caption: e.target.value })}
                className="w-full rounded-[10px] border border-[#122e66]/18 bg-white px-3.5 py-2 text-[16px] sm:text-sm text-ink shadow-inner focus:outline-none focus:border-[#1746ad] focus:ring-2 focus:ring-[#1746ad]/15"
              />
              <div className="grid grid-cols-4 gap-1.5">
                {FONT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ captionFont: opt.id })}
                    className={`rounded-[9px] border py-1.5 px-1 transition-all ${opt.className} ${
                      customize.captionFont === opt.id
                        ? 'border-[#1746ad] bg-[#eef4ff] text-[#0f3a9a] shadow-sm'
                        : 'border-[#122e66]/12 bg-white/80 text-ink-muted hover:border-[#1746ad]/40'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {activeTab === 'export' && (
          <div className="space-y-2.5">
            <span className="mono-label text-[9.5px] text-ink-muted block">Output Format</span>
            {SIZE_OPTIONS.map((opt) => {
              const active = customize.exportSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ exportSize: opt.id })}
                  className={`w-full rounded-[12px] border p-3.5 text-left transition-all flex items-center justify-between gap-3 ${
                    active
                      ? 'border-[#1746ad] bg-[#eef4ff] shadow-[0_4px_14px_rgba(23,70,173,0.14)]'
                      : 'border-[#122e66]/12 bg-white/80 hover:border-[#1746ad]/45'
                  }`}
                >
                  <div>
                    <div className="font-sans font-semibold text-sm text-[#152038]">
                      {opt.label}
                    </div>
                    <div className="font-sans text-xs text-ink-muted mt-0.5">{opt.desc}</div>
                  </div>
                  <span
                    className={`rounded-full font-mono text-[9.5px] px-2.5 py-1 ${
                      active
                        ? 'bg-[#0f3a9a] text-white'
                        : 'bg-[#e7eef8] text-ink-muted'
                    }`}
                  >
                    {opt.dims}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Pinned Frosted Bottom Actions */}
      <div className="px-5 py-3.5 border-t border-[#122e66]/10 bg-white/65 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onBackToPhotos}
          className="btn-outline py-2.5 px-4 text-[12px]"
        >
          ← Edit photos
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="btn-solid py-2.5 px-4 text-[12px]"
        >
          Print photo →
        </button>
      </div>
    </aside>
  );
};
