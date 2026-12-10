import React, { useState, useEffect, useMemo } from 'react';
import {
  Menu,
  Sliders,
  Plus,
  Minus,
  Eye,
  BookMarked,
  BookOpen,
  Code2,
  Server,
} from 'lucide-react';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  FONT_OPTIONS,
  THEME_PRESETS,
  DEFAULT_A11Y_SETTINGS,
} from './constants/accessibility';
import { Sidebar } from './components/Sidebar';
import { Reader } from './components/Reader';
import { AccessibilityPanel } from './components/AccessibilityPanel';

const COURSES = {
  rust: {
    id: 'rust',
    label: 'Rust Guide',
    title: 'The Rust Book',
    manifestUrl: '/book/manifest.json',
    pagesBaseUrl: '/book/pages',
  },
  'react-ts': {
    id: 'react-ts',
    label: 'React + TS Guide',
    title: 'React + TypeScript',
    manifestUrl: '/react-ts/manifest.json',
    pagesBaseUrl: '/react-ts/pages',
  },
  'rust-backend': {
    id: 'rust-backend',
    label: 'Axum + DB Guide',
    title: 'Rust Backend: Axum & Databases',
    manifestUrl: '/rust-backend/manifest.json',
    pagesBaseUrl: '/rust-backend/pages',
  },
};

export default function App() {
  const [courseId, setCourseId] = useLocalStorage('accessible_docs_course', 'rust');
  const [rustIndex, setRustIndex] = useLocalStorage('rustbook_last_page', 0);
  const [reactIndex, setReactIndex] = useLocalStorage('reactts_last_page', 0);
  const [backendIndex, setBackendIndex] = useLocalStorage('rustbackend_last_page', 0);

  const [rustBookmarks, setRustBookmarks] = useLocalStorage('rustbook_bookmarks', []);
  const [reactBookmarks, setReactBookmarks] = useLocalStorage('reactts_bookmarks', []);
  const [backendBookmarks, setBackendBookmarks] = useLocalStorage('rustbackend_bookmarks', []);

  const [rustCompleted, setRustCompleted] = useLocalStorage('rustbook_completed', []);
  const [reactCompleted, setReactCompleted] = useLocalStorage('reactts_completed', []);
  const [backendCompleted, setBackendCompleted] = useLocalStorage('rustbackend_completed', []);

  const [settings, setSettings] = useLocalStorage(
    'rustbook_a11y_settings',
    DEFAULT_A11Y_SETTINGS
  );

  const [pages, setPages] = useState([]);
  const [markdown, setMarkdown] = useState('');
  const [loadingPage, setLoadingPage] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 960 : true
  );
  const [panelOpen, setPanelOpen] = useState(false);

  // Sync course with URL hash (#rust, #react-ts, or #rust-backend)
  useEffect(() => {
    const applyHash = () => {
      const h = window.location.hash.replace('#', '');
      if (COURSES[h]) {
        setCourseId(h);
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  const activeCourse = COURSES[courseId] || COURSES.rust;
  const courseStateById = {
    rust: {
      index: rustIndex,
      setIndex: setRustIndex,
      bookmarks: rustBookmarks,
      setBookmarks: setRustBookmarks,
      completed: rustCompleted,
      setCompleted: setRustCompleted,
    },
    'react-ts': {
      index: reactIndex,
      setIndex: setReactIndex,
      bookmarks: reactBookmarks,
      setBookmarks: setReactBookmarks,
      completed: reactCompleted,
      setCompleted: setReactCompleted,
    },
    'rust-backend': {
      index: backendIndex,
      setIndex: setBackendIndex,
      bookmarks: backendBookmarks,
      setBookmarks: setBackendBookmarks,
      completed: backendCompleted,
      setCompleted: setBackendCompleted,
    },
  };
  const activeState = courseStateById[courseId] || courseStateById.rust;
  const currentIndex = activeState.index;
  const setCurrentIndex = activeState.setIndex;
  const bookmarks = activeState.bookmarks;
  const setBookmarks = activeState.setBookmarks;
  const completed = activeState.completed;
  const setCompleted = activeState.setCompleted;

  const switchCourse = (id) => {
    setCourseId(id);
    window.location.hash = id;
  };

  // Load manifest for active course
  useEffect(() => {
    let cancelled = false;
    setLoadingPage(true);
    fetch(activeCourse.manifestUrl)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setPages(data);
        if (currentIndex >= data.length) {
          setCurrentIndex(0);
        }
      })
      .catch(() => {
        if (!cancelled) setPages([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activeCourse.manifestUrl]);

  const currentPage = pages[currentIndex] || null;

  // Load current page markdown
  useEffect(() => {
    if (!currentPage) return;
    let cancelled = false;
    setLoadingPage(true);

    fetch(`${activeCourse.pagesBaseUrl}/${currentPage.file}`)
      .then((res) => res.text())
      .then((text) => {
        if (!cancelled) {
          setMarkdown(text);
          setLoadingPage(false);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setMarkdown('# Error\n\nCould not load this page.');
          setLoadingPage(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeCourse.pagesBaseUrl, currentPage?.file]);

  const activeTheme = useMemo(() => {
    const preset =
      THEME_PRESETS.find((t) => t.id === settings.themeId) || THEME_PRESETS[0];
    if (settings.customColors?.enabled) {
      return {
        ...preset,
        bg: settings.customColors.bg,
        text: settings.customColors.text,
        heading: settings.customColors.heading,
        accent: settings.customColors.accent,
      };
    }
    return preset;
  }, [settings.themeId, settings.customColors]);

  const activeFont = useMemo(() => {
    return (
      FONT_OPTIONS.find((f) => f.id === settings.fontId) || FONT_OPTIONS[0]
    );
  }, [settings.fontId]);

  const cssVars = {
    '--bg-color': activeTheme.bg,
    '--surface-color': activeTheme.surface,
    '--surface-alt-color': activeTheme.surfaceAlt,
    '--text-color': activeTheme.text,
    '--heading-color': activeTheme.heading,
    '--muted-color': activeTheme.muted,
    '--accent-color': activeTheme.accent,
    '--code-bg-color': activeTheme.codeBg,
    '--border-color': activeTheme.border,
    '--reader-font': activeFont.value,
    '--reader-font-size': `${settings.fontSize}px`,
    '--reader-line-height': settings.lineHeight,
    '--reader-letter-spacing': `${settings.letterSpacing}em`,
    '--reader-word-spacing': `${settings.wordSpacing}em`,
    '--reader-paragraph-spacing': `${settings.paragraphSpacing}em`,
    '--reader-max-width': `${settings.maxWidth}ch`,
  };

  const toggleBookmark = () => {
    if (!currentPage) return;
    setBookmarks((prev) =>
      prev.includes(currentPage.file)
        ? prev.filter((f) => f !== currentPage.file)
        : [...prev, currentPage.file]
    );
  };

  const toggleCompleted = () => {
    if (!currentPage) return;
    setCompleted((prev) =>
      prev.includes(currentPage.file)
        ? prev.filter((f) => f !== currentPage.file)
        : [...prev, currentPage.file]
    );
  };

  const adjustFontSize = (delta) =>
    setSettings((prev) => ({
      ...prev,
      fontSize: Math.min(34, Math.max(14, prev.fontSize + delta)),
    }));

  const adjustLineHeight = (delta) =>
    setSettings((prev) => ({
      ...prev,
      lineHeight: Math.min(
        2.8,
        Math.max(1.2, Number((prev.lineHeight + delta).toFixed(2)))
      ),
    }));

  return (
    <div
      className={settings.contrastBoost ? 'contrast-boost' : ''}
      style={{
        ...cssVars,
        background: 'var(--bg-color)',
        color: 'var(--text-color)',
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: activeFont.value,
      }}
    >
      {/* Top Bar */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'var(--surface-color)',
          borderBottom: '1px solid var(--border-color)',
          padding: '0.6rem 1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle chapter sidebar"
            style={topBtnStyle}
          >
            <Menu size={18} />
            <span>Chapters</span>
          </button>

          {/* Course Switcher Links */}
          <nav aria-label="Guides" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <a
              href="#rust"
              onClick={(e) => {
                e.preventDefault();
                switchCourse('rust');
              }}
              style={{
                ...topBtnStyle,
                textDecoration: 'none',
                background: courseId === 'rust' ? 'var(--accent-color)' : 'var(--bg-color)',
                color: courseId === 'rust' ? '#ffffff' : 'var(--text-color)',
                borderColor: courseId === 'rust' ? 'var(--accent-color)' : 'var(--border-color)',
              }}
            >
              <BookOpen size={16} />
              <span>Rust Guide</span>
            </a>

            <a
              href="#react-ts"
              onClick={(e) => {
                e.preventDefault();
                switchCourse('react-ts');
              }}
              style={{
                ...topBtnStyle,
                textDecoration: 'none',
                background: courseId === 'react-ts' ? 'var(--accent-color)' : 'var(--bg-color)',
                color: courseId === 'react-ts' ? '#ffffff' : 'var(--text-color)',
                borderColor: courseId === 'react-ts' ? 'var(--accent-color)' : 'var(--border-color)',
              }}
            >
              <Code2 size={16} />
              <span>React + TS Guide</span>
            </a>

            <a
              href="#rust-backend"
              onClick={(e) => {
                e.preventDefault();
                switchCourse('rust-backend');
              }}
              style={{
                ...topBtnStyle,
                textDecoration: 'none',
                background: courseId === 'rust-backend' ? 'var(--accent-color)' : 'var(--bg-color)',
                color: courseId === 'rust-backend' ? '#ffffff' : 'var(--text-color)',
                borderColor: courseId === 'rust-backend' ? 'var(--accent-color)' : 'var(--border-color)',
              }}
            >
              <Server size={16} />
              <span>Axum + DB Guide</span>
            </a>
          </nav>

          {bookmarks.length > 0 && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                fontSize: '0.82rem',
                color: 'var(--muted-color)',
                fontWeight: 600,
              }}
            >
              <BookMarked size={15} color="var(--accent-color)" />
              <span>{bookmarks.length} Saved</span>
            </span>
          )}
        </div>

        {/* Quick Accessibility Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={quickGroupStyle} title="Quick Font Size">
            <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '0 0.35rem' }}>
              Size {settings.fontSize}px
            </span>
            <button
              type="button"
              onClick={() => adjustFontSize(-1)}
              aria-label="Decrease font size"
              style={miniBtnStyle}
            >
              <Minus size={14} />
            </button>
            <button
              type="button"
              onClick={() => adjustFontSize(1)}
              aria-label="Increase font size"
              style={miniBtnStyle}
            >
              <Plus size={14} />
            </button>
          </div>

          <div style={quickGroupStyle} title="Quick Line Height">
            <span style={{ fontSize: '0.78rem', fontWeight: 700, padding: '0 0.35rem' }}>
              Line {settings.lineHeight.toFixed(1)}
            </span>
            <button
              type="button"
              onClick={() => adjustLineHeight(-0.1)}
              aria-label="Decrease line height"
              style={miniBtnStyle}
            >
              <Minus size={14} />
            </button>
            <button
              type="button"
              onClick={() => adjustLineHeight(0.1)}
              aria-label="Increase line height"
              style={miniBtnStyle}
            >
              <Plus size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setSettings((prev) => ({ ...prev, readingRuler: !prev.readingRuler }))
            }
            aria-pressed={settings.readingRuler}
            style={{
              ...topBtnStyle,
              background: settings.readingRuler
                ? 'var(--accent-color)'
                : 'var(--bg-color)',
              color: settings.readingRuler ? '#ffffff' : 'var(--text-color)',
            }}
          >
            <Eye size={16} />
            <span>Ruler</span>
          </button>

          <button
            type="button"
            onClick={() => setPanelOpen(true)}
            style={{
              ...topBtnStyle,
              background: 'var(--accent-color)',
              color: '#ffffff',
              borderColor: 'var(--accent-color)',
            }}
          >
            <Sliders size={16} />
            <span>Customize</span>
          </button>
        </div>
      </header>

      {/* Main Layout */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        {!settings.focusMode && (
          <Sidebar
            courseTitle={activeCourse.title}
            pages={pages}
            currentIndex={currentIndex}
            onSelectPage={(idx) => {
              setCurrentIndex(idx);
              if (window.innerWidth < 960) setSidebarOpen(false);
            }}
            bookmarks={bookmarks}
            completed={completed}
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />
        )}

        <Reader
          page={currentPage}
          markdown={markdown}
          loading={loadingPage}
          isBookmarked={currentPage ? bookmarks.includes(currentPage.file) : false}
          isCompleted={currentPage ? completed.includes(currentPage.file) : false}
          onToggleBookmark={toggleBookmark}
          onToggleCompleted={toggleCompleted}
          onPrev={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          onNext={() => setCurrentIndex((i) => Math.min(pages.length - 1, i + 1))}
          hasPrev={currentIndex > 0}
          hasNext={currentIndex < pages.length - 1}
          readingRuler={settings.readingRuler}
        />
      </div>

      <AccessibilityPanel
        isOpen={panelOpen}
        onClose={() => setPanelOpen(false)}
        settings={settings}
        setSettings={setSettings}
      />
    </div>
  );
}

const topBtnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.4rem',
  padding: '0.45rem 0.8rem',
  borderRadius: '8px',
  border: '1px solid var(--border-color)',
  background: 'var(--bg-color)',
  color: 'var(--text-color)',
  fontWeight: 600,
  fontSize: '0.86rem',
  cursor: 'pointer',
};

const quickGroupStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.2rem',
  padding: '0.2rem',
  borderRadius: '8px',
  border: '1px solid var(--border-color)',
  background: 'var(--bg-color)',
};

const miniBtnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '28px',
  height: '28px',
  borderRadius: '6px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-alt-color)',
  color: 'var(--text-color)',
  cursor: 'pointer',
};
