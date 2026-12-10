import React, { useState, useMemo } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Search,
  BookOpen,
  X,
} from 'lucide-react';

export function Sidebar({
  courseTitle,
  pages,
  currentIndex,
  onSelectPage,
  bookmarks,
  completed,
  isOpen,
  onClose,
}) {
  const [tab, setTab] = useState('all'); // 'all' | 'bookmarks'
  const [query, setQuery] = useState('');

  const filteredPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pages.filter((p) => {
      if (tab === 'bookmarks' && !bookmarks.includes(p.file)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.chapter.toLowerCase().includes(q)
      );
    });
  }, [pages, tab, query, bookmarks]);

  const completedCount = completed.length;
  const totalCount = pages.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  if (!isOpen) return null;

  return (
    <nav
      aria-label="Rust Book Chapters"
      style={{
        width: '310px',
        flexShrink: 0,
        background: 'var(--surface-color)',
        borderRight: '1px solid var(--border-color)',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        zIndex: 40,
      }}
    >
      <div
        style={{
          padding: '1rem',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BookOpen size={20} color="var(--accent-color)" />
            <span style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--heading-color)' }}>
              {courseTitle}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="mobile-close-btn"
            style={{
              background: 'transparent',
              border: '1px solid var(--border-color)',
              borderRadius: '6px',
              color: 'var(--text-color)',
              padding: '0.25rem',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Course Progress */}
        <div style={{ marginBottom: '0.75rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.78rem',
              color: 'var(--muted-color)',
              marginBottom: '0.25rem',
            }}
          >
            <span>Progress</span>
            <span>
              {completedCount}/{totalCount} ({pct}%)
            </span>
          </div>
          <div
            style={{
              height: '6px',
              borderRadius: '999px',
              background: 'var(--surface-alt-color)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${pct}%`,
                height: '100%',
                background: 'var(--accent-color)',
                transition: 'width 0.2s ease',
              }}
            />
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.65rem' }}>
          <button
            type="button"
            onClick={() => setTab('all')}
            style={{
              flex: 1,
              padding: '0.45rem 0.6rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: tab === 'all' ? 'var(--accent-color)' : 'var(--bg-color)',
              color: tab === 'all' ? '#ffffff' : 'var(--text-color)',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            All Pages ({pages.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('bookmarks')}
            style={{
              flex: 1,
              padding: '0.45rem 0.6rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: tab === 'bookmarks' ? 'var(--accent-color)' : 'var(--bg-color)',
              color: tab === 'bookmarks' ? '#ffffff' : 'var(--text-color)',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.3rem',
            }}
          >
            <Bookmark size={14} />
            <span>Saved ({bookmarks.length})</span>
          </button>
        </div>

        {/* Search */}
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{
              position: 'absolute',
              left: '10px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--muted-color)',
            }}
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chapters or topics..."
            aria-label="Search chapters or topics"
            style={{
              width: '100%',
              padding: '0.5rem 0.6rem 0.5rem 2rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-color)',
              color: 'var(--text-color)',
              fontSize: '0.85rem',
            }}
          />
        </div>
      </div>

      {/* Page List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.6rem' }}>
        {filteredPages.length === 0 ? (
          <div
            style={{
              padding: '1.5rem 0.75rem',
              textAlign: 'center',
              color: 'var(--muted-color)',
              fontSize: '0.88rem',
            }}
          >
            {tab === 'bookmarks'
              ? 'No bookmarked pages yet. Click "Bookmark" on any page to save it here.'
              : 'No matching pages found.'}
          </div>
        ) : (
          filteredPages.map((page) => {
            const isActive = page.index === currentIndex;
            const isBookmarked = bookmarks.includes(page.file);
            const isDone = completed.includes(page.file);

            return (
              <button
                key={page.file}
                type="button"
                onClick={() => onSelectPage(page.index)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: page.isChapterIntro ? '0.6rem 0.7rem' : '0.48rem 0.7rem 0.48rem 1.35rem',
                  marginBottom: '0.2rem',
                  borderRadius: '8px',
                  border: isActive
                    ? '2px solid var(--accent-color)'
                    : '1px solid transparent',
                  background: isActive ? 'var(--surface-alt-color)' : 'transparent',
                  color: isActive ? 'var(--heading-color)' : 'var(--text-color)',
                  fontWeight: page.isChapterIntro || isActive ? 700 : 400,
                  fontSize: page.isChapterIntro ? '0.9rem' : '0.85rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.4rem',
                  lineHeight: 1.35,
                }}
              >
                <span style={{ flex: 1 }}>{page.title}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
                  {isBookmarked && (
                    <Bookmark size={14} fill="var(--accent-color)" color="var(--accent-color)" />
                  )}
                  {isDone && (
                    <CheckCircle2 size={14} color="#16a34a" />
                  )}
                </span>
              </button>
            );
          })
        )}
      </div>
    </nav>
  );
}
