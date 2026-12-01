import React, { useId, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Sparkles, X } from 'lucide-react';
import { MEDICAL_SUGGESTIONS } from '../data/medicalData';

export interface SmartTextareaProps {
  id?: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  defaultNormalText?: string;
  rows?: number;
  snippets?: string[];
  enableAutocomplete?: boolean;
  className?: string;
  helperText?: string;
  actionButton?: React.ReactNode;
}

function foldVietnamese(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

interface QueryMatch {
  query: string;
  replaceStart: number;
  replaceEnd: number;
}

function extractActiveQuery(text: string, cursorPos: number): QueryMatch | null {
  const safePos = Math.max(0, Math.min(cursorPos, text.length));
  const beforeCursor = text.slice(0, safePos);
  const lastNewline = beforeCursor.lastIndexOf('\n');
  const lineStart = lastNewline + 1;
  const lineText = beforeCursor.slice(lineStart);

  // Tách theo dấu câu ngắt cụm trên cùng một dòng để gợi ý tự nhiên
  const delimiterMatch = /^(.*[,;:])\s*(.*)$/.exec(lineText);
  let segmentStartInLine = 0;
  let rawSegment = lineText;
  if (delimiterMatch) {
    const prefixWithSep = delimiterMatch[1];
    const afterSep = delimiterMatch[2];
    const sepIndex = lineText.indexOf(afterSep, prefixWithSep.length);
    segmentStartInLine = sepIndex >= 0 ? sepIndex : lineText.length;
    rawSegment = afterSep;
  } else {
    const bulletMatch = /^(\s*[-•*]\s+)(.*)$/.exec(lineText);
    if (bulletMatch) {
      segmentStartInLine = bulletMatch[1].length;
      rawSegment = bulletMatch[2];
    } else {
      const leadingSpaces = lineText.length - lineText.trimStart().length;
      segmentStartInLine = leadingSpaces;
      rawSegment = lineText.trimStart();
    }
  }

  const trimmed = rawSegment.trim();
  if (trimmed.length < 2) {
    return null;
  }

  return {
    query: trimmed,
    replaceStart: lineStart + segmentStartInLine,
    replaceEnd: safePos,
  };
}

function appendSnippetCleanly(currentValue: string, snippet: string): string {
  const cleanSnippet = snippet.trim();
  if (!cleanSnippet) return currentValue;

  const trimmedEnd = currentValue.trimEnd();
  if (!trimmedEnd) {
    return cleanSnippet;
  }

  // Tránh lặp câu nếu vừa chèn hoặc dòng cuối đã giống hệt mẫu này
  const lines = trimmedEnd.split(/\r?\n/);
  const lastLineNormalized = lines[lines.length - 1]
    .replace(/^[-•*]\s*/, '')
    .trim()
    .toLocaleLowerCase('vi');
  const snippetNormalized = cleanSnippet.toLocaleLowerCase('vi');

  if (
    trimmedEnd.toLocaleLowerCase('vi').endsWith(snippetNormalized) ||
    lastLineNormalized === snippetNormalized
  ) {
    return currentValue;
  }

  if (trimmedEnd.endsWith('-') || trimmedEnd.endsWith('•') || trimmedEnd.endsWith(':')) {
    return `${trimmedEnd} ${cleanSnippet}`;
  }

  if (trimmedEnd.endsWith(',')) {
    const loweredFirst = cleanSnippet.charAt(0).toLowerCase() + cleanSnippet.slice(1);
    return `${trimmedEnd} ${loweredFirst}`;
  }

  return `${trimmedEnd}\n${cleanSnippet}`;
}

export const SmartTextarea: React.FC<SmartTextareaProps> = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  defaultNormalText,
  rows = 3,
  snippets,
  enableAutocomplete = true,
  className = '',
  helperText,
  actionButton,
}) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listboxId = `${inputId}-suggestions`;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [isFocused, setIsFocused] = useState(false);
  const [cursorPos, setCursorPos] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [dismissedForQuery, setDismissedForQuery] = useState<string | null>(null);

  const cleanDefaultNormal = defaultNormalText?.trim() ?? '';
  const showNormalDefaultState = cleanDefaultNormal.length > 0 && value.trim() === '';
  const effectivePlaceholder = showNormalDefaultState ? cleanDefaultNormal : placeholder;

  const candidatePool = useMemo(() => {
    const seen = new Set<string>();
    const combined: string[] = [];
    for (const item of [...(snippets ?? []), ...MEDICAL_SUGGESTIONS]) {
      const normalized = item.trim();
      if (!normalized) continue;
      const key = normalized.toLocaleLowerCase('vi');
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(normalized);
      }
    }
    return combined;
  }, [snippets]);

  const queryMatch = useMemo(() => {
    if (!enableAutocomplete || !isFocused) return null;
    return extractActiveQuery(value, cursorPos);
  }, [enableAutocomplete, isFocused, value, cursorPos]);

  const suggestions = useMemo(() => {
    if (!queryMatch) return [];
    const q = queryMatch.query;
    if (dismissedForQuery === q) return [];

    const qLower = q.toLocaleLowerCase('vi');
    const qFolded = foldVietnamese(q);

    const startsWithMatches: string[] = [];
    const containsMatches: string[] = [];

    for (const item of candidatePool) {
      const itemLower = item.toLocaleLowerCase('vi');
      if (itemLower === qLower) continue;

      const itemFolded = foldVietnamese(item);
      if (itemLower.startsWith(qLower) || itemFolded.startsWith(qFolded)) {
        startsWithMatches.push(item);
      } else if (itemLower.includes(qLower) || itemFolded.includes(qFolded)) {
        containsMatches.push(item);
      }
    }

    return [...startsWithMatches, ...containsMatches].slice(0, 5);
  }, [queryMatch, dismissedForQuery, candidatePool]);

  const isDropdownOpen = suggestions.length > 0;
  const boundedIndex = activeIndex >= suggestions.length ? 0 : activeIndex;

  const syncCursorFromTarget = (el: HTMLTextAreaElement) => {
    setCursorPos(el.selectionStart ?? el.value.length);
  };

  const applySuggestion = (suggestion: string) => {
    if (!queryMatch) return;
    const before = value.slice(0, queryMatch.replaceStart);
    const after = value.slice(queryMatch.replaceEnd);
    const nextValue = `${before}${suggestion}${after}`;
    const nextCursorPos = queryMatch.replaceStart + suggestion.length;

    setDismissedForQuery(null);
    setActiveIndex(0);
    onChange(nextValue);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(nextCursorPos, nextCursorPos);
        setCursorPos(nextCursorPos);
      }
    });
  };

  const handleSnippetClick = (snippet: string) => {
    const nextValue = appendSnippetCleanly(value, snippet);
    if (nextValue !== value) {
      onChange(nextValue);
    }
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        const end = nextValue.length;
        el.focus();
        el.setSelectionRange(end, end);
        setCursorPos(end);
      }
    });
  };

  const handleEditNormalDefault = () => {
    if (!defaultNormalText || !cleanDefaultNormal) return;
    onChange(defaultNormalText);
    setDismissedForQuery(null);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (el) {
        const end = defaultNormalText.length;
        el.focus();
        el.setSelectionRange(end, end);
        setCursorPos(end);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isDropdownOpen) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      applySuggestion(suggestions[boundedIndex]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (queryMatch) {
        setDismissedForQuery(queryMatch.query);
      }
    }
  };

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={inputId}
            className="text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            {label}
          </label>
          {showNormalDefaultState ? (
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              Mặc định bình thường
            </span>
          ) : null}
        </div>
        {showNormalDefaultState || actionButton ? (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {showNormalDefaultState ? (
              <button
                type="button"
                onClick={handleEditNormalDefault}
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-800 transition-colors hover:bg-cyan-100 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-200 dark:hover:bg-cyan-900/70"
                title="Đổ câu mặc định bình thường vào ô để chỉnh sửa nhanh"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Sửa mẫu này</span>
              </button>
            ) : null}
            {actionButton}
          </div>
        ) : null}
      </div>

      {snippets && snippets.length > 0 ? (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label={`Mẫu câu nhanh cho ${label}`}
        >
          {snippets.map((snippet) => (
            <button
              key={snippet}
              type="button"
              onClick={() => handleSnippetClick(snippet)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-left text-xs font-medium text-sky-800 transition-colors hover:border-cyan-400 hover:bg-cyan-100 active:scale-[0.99] dark:border-slate-700 dark:bg-slate-800/90 dark:text-cyan-200 dark:hover:border-cyan-500 dark:hover:bg-slate-700"
              title={`Chèn mẫu: ${snippet}`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
              <span>{snippet}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className="relative">
        <textarea
          ref={textareaRef}
          id={inputId}
          rows={rows}
          value={value}
          placeholder={effectivePlaceholder}
          aria-autocomplete={enableAutocomplete ? 'list' : 'none'}
          aria-expanded={isDropdownOpen}
          aria-controls={isDropdownOpen ? listboxId : undefined}
          onFocus={(e) => {
            setIsFocused(true);
            syncCursorFromTarget(e.currentTarget);
          }}
          onBlur={() => {
            setIsFocused(false);
          }}
          onClick={(e) => syncCursorFromTarget(e.currentTarget)}
          onKeyUp={(e) => syncCursorFromTarget(e.currentTarget)}
          onSelect={(e) => syncCursorFromTarget(e.currentTarget)}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            const nextVal = e.target.value;
            const nextPos = e.target.selectionStart ?? nextVal.length;
            setDismissedForQuery(null);
            setActiveIndex(0);
            setCursorPos(nextPos);
            onChange(nextVal);
          }}
          className="w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 shadow-xs transition-colors focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/25 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/25"
        />

        {isDropdownOpen ? (
          <div
            id={listboxId}
            role="listbox"
            aria-label="Gợi ý thuật ngữ y khoa"
            className="absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-cyan-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                Gợi ý y khoa (↑/↓ chọn, Enter/Tab chèn)
              </span>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  if (queryMatch) {
                    setDismissedForQuery(queryMatch.query);
                  }
                }}
                className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                aria-label="Đóng gợi ý"
              >
                <X className="h-3.5 w-3.5" />
                <span>Đóng</span>
              </button>
            </div>
            <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-700/70">
              {suggestions.map((item, idx) => {
                const isActive = idx === boundedIndex;
                return (
                  <li key={item} role="option" aria-selected={isActive}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applySuggestion(item);
                      }}
                      className={`flex min-h-[40px] w-full cursor-pointer items-center px-3.5 py-2 text-left text-sm transition-colors ${
                        isActive
                          ? 'bg-cyan-50 font-medium text-cyan-900 dark:bg-cyan-950/60 dark:text-cyan-200'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60'
                      }`}
                    >
                      {item}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>

      {helperText ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
      ) : null}
    </div>
  );
};
