import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import {
  searchLocations,
  tryResolveLocation,
  type LocationSuggestion,
} from '../lib/locationSearch';

interface LocationAutocompleteProps {
  label: string;
  helperTag?: string;
  placeholder: string;
  value: string;
  allowEmpty?: boolean;
  onChange: (nextValue: string) => void;
}

export function LocationAutocomplete({
  label,
  helperTag,
  placeholder,
  value,
  allowEmpty = false,
  onChange,
}: LocationAutocompleteProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [inputValue, setInputValue] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const suggestions = useMemo(() => searchLocations(inputValue, 10), [inputValue]);
  const resolved = useMemo(() => tryResolveLocation(inputValue), [inputValue]);

  function commitSelection(item: LocationSuggestion) {
    setInputValue(item.queryValue);
    onChange(item.queryValue);
    setIsOpen(false);
  }

  return (
    <div
      className="vm-field vm-autocomplete"
      ref={containerRef}
      onBlur={(e) => {
        if (!e.relatedTarget || !e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsOpen(false);
        }
      }}
    >
      <label className="vm-label" htmlFor={inputId}>
        <span>{label}</span>
        {helperTag && <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{helperTag}</span>}
      </label>

      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-autocomplete="list"
        className="vm-input"
        placeholder={placeholder}
        value={inputValue}
        onFocus={() => setIsOpen(true)}
        onChange={(e) => {
          const next = e.target.value;
          setInputValue(next);
          setHighlightIdx(0);
          setIsOpen(true);
          if (allowEmpty && next.trim() === '') {
            onChange('');
          } else if (tryResolveLocation(next)) {
            onChange(next);
          }
        }}
        onBlur={(e) => {
          if (allowEmpty && inputValue.trim() === '') {
            onChange('');
          } else if (tryResolveLocation(inputValue)) {
            onChange(inputValue.trim());
          }
          if (!e.relatedTarget || !containerRef.current?.contains(e.relatedTarget as Node)) {
            setIsOpen(false);
          }
        }}
        onKeyDown={(e) => {
          if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            setIsOpen(true);
            return;
          }
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlightIdx((idx) => (suggestions.length ? (idx + 1) % suggestions.length : 0));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightIdx((idx) =>
              suggestions.length ? (idx - 1 + suggestions.length) % suggestions.length : 0,
            );
          } else if (e.key === 'Enter' && isOpen && suggestions[highlightIdx]) {
            e.preventDefault();
            commitSelection(suggestions[highlightIdx]!);
          } else if (e.key === 'Escape') {
            setIsOpen(false);
          }
        }}
      />

      {resolved ? (
        <div
          className="mono"
          style={{
            fontSize: '0.75rem',
            color: resolved.wideLongitudeWarning ? 'var(--vermilion-ink)' : 'var(--ink-muted)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.4rem',
            alignItems: 'center',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Check size={14} strokeWidth={1.5} aria-hidden="true" />
            <span title={`${resolved.lat.toFixed(4)}°N, ${resolved.lon.toFixed(4)}°E`}>
              {resolved.canonicalName}
            </span>
          </span>
          {resolved.post2025Name && (
            <span className="vm-badge" style={{ fontSize: '0.75rem', padding: '0.1rem 0.45rem' }}>
              Tên mới: {resolved.post2025Name}
            </span>
          )}
          {resolved.wideLongitudeWarning && (
            <span
              className="vm-badge vm-badge-vermilion"
              style={{ fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
            >
              <AlertTriangle size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Khu vực khá rộng — bạn nên chọn rõ Quận/Huyện để tính giờ chuẩn hơn</span>
            </span>
          )}
        </div>
      ) : inputValue.trim() !== '' ? (
        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--vermilion-ink)' }}>
          Chưa khớp chính xác — hãy chọn một địa danh trong danh sách gợi ý
        </div>
      ) : null}

      {isOpen && suggestions.length > 0 && (
        <ul id={listboxId} role="listbox" className="vm-autocomplete-list">
          {suggestions.map((item, idx) => (
            <li key={item.id} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={idx === highlightIdx}
                className={`vm-autocomplete-item ${idx === highlightIdx ? 'highlighted' : ''}`}
                style={{
                  width: '100%',
                  minHeight: '44px',
                  border: 'none',
                  background: idx === highlightIdx ? 'var(--bg-recessed)' : 'transparent',
                  textAlign: 'left',
                }}
                onMouseEnter={() => setHighlightIdx(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  commitSelection(item);
                }}
                onClick={() => commitSelection(item)}
              >
                <div className="vm-autocomplete-row" style={{ width: '100%' }}>
                  <span className="vm-autocomplete-name">{item.displayName}</span>
                  <span className="vm-badge" style={{ fontSize: '0.75rem' }}>
                    {item.badgeLabel}
                  </span>
                </div>
                <span className="vm-autocomplete-meta">{item.subtitle}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
