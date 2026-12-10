import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
} from 'lucide-react';

function CodeBlock({ children, className }) {
  const [copied, setCopied] = useState(false);
  const text = String(children).replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={handleCopy}
        aria-label="Copy code"
        style={{
          position: 'absolute',
          top: '10px',
          right: '10px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.3rem',
          padding: '0.3rem 0.55rem',
          borderRadius: '6px',
          border: '1px solid var(--border-color)',
          background: 'var(--surface-color)',
          color: 'var(--text-color)',
          fontSize: '0.75rem',
          fontWeight: 600,
          cursor: 'pointer',
          zIndex: 2,
        }}
      >
        {copied ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
        <span>{copied ? 'Copied' : 'Copy'}</span>
      </button>
      <pre>
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

export function Reader({
  page,
  markdown,
  loading,
  isBookmarked,
  isCompleted,
  onToggleBookmark,
  onToggleCompleted,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  readingRuler,
}) {
  const [rulerY, setRulerY] = useState(null);

  useEffect(() => {
    if (!readingRuler) {
      setRulerY(null);
      return;
    }
    const onMove = (e) => setRulerY(e.clientY);
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [readingRuler]);

  if (!page) {
    return (
      <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: 'var(--muted-color)' }}>
        Select a chapter from the sidebar to begin reading.
      </div>
    );
  }

  return (
    <main style={{ flex: 1, minWidth: 0, padding: '1.5rem clamp(1rem, 4vw, 3rem) 4rem' }}>
      {readingRuler && rulerY !== null && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: 0,
            right: 0,
            top: `${rulerY - 22}px`,
            height: '44px',
            background: 'var(--accent-color)',
            opacity: 0.14,
            borderTop: '2px solid var(--accent-color)',
            borderBottom: '2px solid var(--accent-color)',
            pointerEvents: 'none',
            zIndex: 30,
          }}
        />
      )}

      {/* Page Meta & Quick Actions */}
      <div
        style={{
          maxWidth: 'var(--reader-max-width)',
          margin: '0 auto 1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          paddingBottom: '0.9rem',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div style={{ fontSize: '0.88rem', color: 'var(--muted-color)', fontWeight: 600 }}>
          Chapter: {page.chapter} · Page {page.index + 1}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onToggleBookmark}
            style={{
              ...actionBtnStyle,
              background: isBookmarked ? 'var(--accent-color)' : 'var(--surface-color)',
              color: isBookmarked ? '#ffffff' : 'var(--text-color)',
              borderColor: isBookmarked ? 'var(--accent-color)' : 'var(--border-color)',
            }}
          >
            <Bookmark size={16} fill={isBookmarked ? '#ffffff' : 'none'} />
            <span>{isBookmarked ? 'Bookmarked' : 'Bookmark Page'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCompleted}
            style={{
              ...actionBtnStyle,
              background: isCompleted ? '#16a34a' : 'var(--surface-color)',
              color: isCompleted ? '#ffffff' : 'var(--text-color)',
              borderColor: isCompleted ? '#16a34a' : 'var(--border-color)',
            }}
          >
            <CheckCircle2 size={16} />
            <span>{isCompleted ? 'Completed' : 'Mark Completed'}</span>
          </button>
        </div>
      </div>

      {/* Article Body */}
      <article className="reader-content">
        {loading ? (
          <p style={{ color: 'var(--muted-color)' }}>Loading page...</p>
        ) : (
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              pre({ children }) {
                const child = React.Children.only(children);
                if (child && child.props) {
                  return (
                    <CodeBlock className={child.props.className}>
                      {child.props.children}
                    </CodeBlock>
                  );
                }
                return <pre>{children}</pre>;
              },
              img({ src, alt, ...props }) {
                const resolvedSrc =
                  src && !src.startsWith('http') && !src.startsWith('/')
                    ? `/${src}`
                    : src;
                return <img src={resolvedSrc} alt={alt || ''} {...props} />;
              },
            }}
          >
            {markdown}
          </ReactMarkdown>
        )}
      </article>

      {/* Bottom Prev / Next Navigation */}
      <div
        style={{
          maxWidth: 'var(--reader-max-width)',
          margin: '3rem auto 0',
          paddingTop: '1.5rem',
          borderTop: '2px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          gap: '1rem',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={onPrev}
          disabled={!hasPrev}
          style={{
            ...navBtnStyle,
            opacity: hasPrev ? 1 : 0.4,
            cursor: hasPrev ? 'pointer' : 'not-allowed',
          }}
        >
          <ChevronLeft size={18} />
          <span>Previous Page</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!hasNext}
          style={{
            ...navBtnStyle,
            background: hasNext ? 'var(--accent-color)' : 'var(--surface-color)',
            color: hasNext ? '#ffffff' : 'var(--text-color)',
            borderColor: hasNext ? 'var(--accent-color)' : 'var(--border-color)',
            opacity: hasNext ? 1 : 0.4,
            cursor: hasNext ? 'pointer' : 'not-allowed',
          }}
        >
          <span>Next Page</span>
          <ChevronRight size={18} />
        </button>
      </div>
    </main>
  );
}

const actionBtnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.4rem',
  padding: '0.45rem 0.85rem',
  borderRadius: '8px',
  border: '1px solid var(--border-color)',
  fontWeight: 600,
  fontSize: '0.86rem',
  cursor: 'pointer',
};

const navBtnStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '0.45rem',
  padding: '0.75rem 1.2rem',
  borderRadius: '10px',
  border: '1px solid var(--border-color)',
  background: 'var(--surface-color)',
  color: 'var(--text-color)',
  fontWeight: 700,
  fontSize: '0.95rem',
};
