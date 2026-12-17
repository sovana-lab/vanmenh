import { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { fetchLocations } from '../lib/apiClient';
import type { LocationCandidate, ResolvedLocationViewModel } from '../types/viewModels';

interface LocationAutocompleteProps {
  label: string;
  labelHelp?: React.ReactNode;
  helperTag?: string;
  placeholder: string;
  value: string;
  allowEmpty?: boolean;
  onChange: (nextValue: string) => void;
}

export function LocationAutocomplete({
  label,
  labelHelp,
  helperTag,
  placeholder,
  value,
  allowEmpty = false,
  onChange,
}: LocationAutocompleteProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  const lastPropValueRef = useRef(value);

  const [inputValue, setInputValue] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [suggestions, setSuggestions] = useState<LocationCandidate[]>([]);
  const [resolved, setResolved] = useState<ResolvedLocationViewModel | null>(null);
  const [hasFetchedForQuery, setHasFetchedForQuery] = useState(false);

  useEffect(() => {
    lastPropValueRef.current = value;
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

  useEffect(() => {
    const trimmed = inputValue.trim();
    if (!isOpen && trimmed === '') {
      abortRef.current?.abort();
      setSuggestions([]);
      setResolved(null);
      setHasFetchedForQuery(false);
      return;
    }

    const seq = ++seqRef.current;
    const delayMs = isOpen && trimmed.length > 0 ? 25 : 0;

    const timer = window.setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      void fetchLocations(inputValue, 10, controller.signal)
        .then((res) => {
          if (seq !== seqRef.current || controller.signal.aborted) return;
          setSuggestions(res.items);
          setResolved(res.resolved ?? null);
          setHasFetchedForQuery(true);
          if (res.resolved && trimmed !== '' && trimmed !== lastPropValueRef.current.trim()) {
            lastPropValueRef.current = trimmed;
            onChange(trimmed);
          }
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (seq !== seqRef.current) return;
          setHasFetchedForQuery(true);
        });
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [inputValue, isOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!isOpen || !listboxRef.current) return;
    const activeOpt = listboxRef.current.querySelectorAll<HTMLElement>('[role="option"]')[highlightIdx];
    if (activeOpt && typeof activeOpt.scrollIntoView === 'function') {
      activeOpt.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightIdx, isOpen]);

  function commitSelection(item: LocationCandidate) {
    lastPropValueRef.current = item.queryValue;
    setInputValue(item.queryValue);
    setResolved({
      matchedBy: item.kind,
      query: item.queryValue,
      canonicalName: item.canonicalName ?? item.displayName,
      province63Code: null,
      province63Name: null,
      post2025Id: null,
      post2025Name: item.post2025Name ?? null,
      districtCode: null,
      districtName: null,
      latMicroDeg: Math.round(item.lat * 1_000_000),
      lonMicroDeg: Math.round(item.lon * 1_000_000),
      lat: item.lat,
      lon: item.lon,
      tzZone: null,
      koppenZone: null,
      wideLongitudeWarning: Boolean(item.wideLongitudeWarning),
      lonSpanDeg: 0,
    });
    onChange(item.queryValue);
    setIsOpen(false);
  }

  return (
    <div
      className={`vm-field vm-autocomplete${labelHelp ? ' vm-profile-field-with-help' : ''}`}
      ref={containerRef}
      onBlur={(e) => {
        if (!e.relatedTarget || !e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsOpen(false);
        }
      }}
    >
      {labelHelp ? (
        <div className="vm-profile-field-label flex items-center gap-1.5">
          <label className="vm-label flex-1" htmlFor={inputId}>
            <span>{label}</span>
            {helperTag && (
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                {helperTag}
              </span>
            )}
          </label>
          {labelHelp}
        </div>
      ) : (
        <label className="vm-label" htmlFor={inputId}>
          <span>{label}</span>
          {helperTag && (
            <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
              {helperTag}
            </span>
          )}
        </label>
      )}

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
          setHasFetchedForQuery(false);
          if (allowEmpty && next.trim() === '') {
            setResolved(null);
            lastPropValueRef.current = '';
            onChange('');
          }
        }}
        onBlur={(e) => {
          if (allowEmpty && inputValue.trim() === '') {
            lastPropValueRef.current = '';
            onChange('');
          } else if (resolved && inputValue.trim() !== '') {
            const trimmed = inputValue.trim();
            if (trimmed !== lastPropValueRef.current.trim()) {
              lastPropValueRef.current = trimmed;
              onChange(trimmed);
            }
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
              style={{
                fontSize: '0.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
              }}
            >
              <AlertTriangle size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>Khu vực khá rộng — bạn nên chọn rõ Quận/Huyện để tính giờ chuẩn hơn</span>
            </span>
          )}
        </div>
      ) : inputValue.trim() !== '' && hasFetchedForQuery ? (
        <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--vermilion-ink)' }}>
          Chưa khớp chính xác — hãy chọn một địa danh trong danh sách gợi ý
        </div>
      ) : null}

      {isOpen && hasFetchedForQuery && suggestions.length > 0 && (
        <ul id={listboxId} ref={listboxRef} role="listbox" className="vm-autocomplete-list">
          {suggestions.map((item, idx) => (
            <li key={item.id} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={idx === highlightIdx}
                className={`vm-autocomplete-item ${idx === highlightIdx ? 'highlighted' : ''}`}
                onMouseEnter={() => setHighlightIdx(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  commitSelection(item);
                }}
                onClick={() => commitSelection(item)}
              >
                <div className="vm-autocomplete-row">
                  <span className="vm-autocomplete-name">{item.displayName}</span>
                  <span className="vm-badge vm-autocomplete-badge">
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
