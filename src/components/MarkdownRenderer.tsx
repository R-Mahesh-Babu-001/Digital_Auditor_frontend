import React from 'react';

interface MarkdownRendererProps {
  content: string;
  disableLinks?: boolean;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({
  content,
  disableLinks = false,
}) => {
  // Parse lines and blocks
  const renderFormattedText = (text: string) => {
    // Process links, bold, italic, inline code
    const parts: (string | React.ReactNode)[] = [];
    const remaining = text;
    let key = 0;

    // Regex parser for inline markdown: [label](url), bold, code, italic
    const regex = /(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
    let match;
    let lastIndex = 0;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      const raw = match[0];
      if (raw.startsWith('[') && raw.includes('](') && raw.endsWith(')')) {
        const splitIdx = raw.indexOf('](');
        const label = raw.slice(1, splitIdx);
        const href = raw.slice(splitIdx + 2, -1);
        if (disableLinks) {
          parts.push(label);
        } else {
          parts.push(
            <a
              key={key++}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#0284c7', textDecoration: 'underline', wordBreak: 'break-all' }}
            >
              {label}
            </a>
          );
        }
      } else if (raw.startsWith('**') && raw.endsWith('**')) {
        parts.push(
          <strong key={key++} style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
            {raw.slice(2, -2)}
          </strong>
        );
      } else if (raw.startsWith('`') && raw.endsWith('`')) {
        parts.push(
          <code
            key={key++}
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.86em',
              backgroundColor: 'var(--color-surface-container-low)',
              color: 'var(--color-primary-dark)',
              padding: '2px 6px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--color-border)',
              overflowWrap: 'anywhere',
            }}
          >
            {raw.slice(1, -1)}
          </code>
        );
      } else if (raw.startsWith('*') && raw.endsWith('*')) {
        parts.push(<em key={key++}>{raw.slice(1, -1)}</em>);
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length > 0 ? parts : remaining;
  };

  const lines = content.split('\n');
  const elements: React.ReactNode[] = [];
  let tableRows: string[][] = [];
  let inTable = false;
  let codeBlockLines: string[] = [];
  let inCodeBlock = false;
  let codeBlockLang = '';

  const flushTable = (k: number) => {
    if (tableRows.length === 0) return;
    const header = tableRows[0];
    const data = tableRows.slice(1);

    elements.push(
      <div
        key={`table-${k}`}
        style={{
          margin: '16px 0',
          overflowX: 'auto',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--color-surface)',
          boxShadow: 'var(--shadow-card)',
        }}
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontFamily: 'var(--font-sans)',
            fontSize: 'var(--text-body)',
            fontWeight: 'var(--weight-body)',
            lineHeight: 'var(--leading-body)',
            textAlign: 'left',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: 'var(--color-surface-container-low)', borderBottom: '1px solid var(--color-border)' }}>
              {header.map((col, idx) => (
                <th
                  key={idx}
                  style={{
                    padding: '9px 12px',
                    fontWeight: 600,
                    color: 'var(--color-text-primary)',
                    fontSize: 'var(--text-description)',
                    letterSpacing: '0.01em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {col.trim()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rIdx) => (
              <tr
                key={rIdx}
                style={{
                  borderBottom: rIdx < data.length - 1 ? '1px solid var(--color-border-hairline)' : 'none',
                  backgroundColor: rIdx % 2 === 1 ? 'var(--color-background-framing)' : 'transparent',
                }}
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    style={{
                      padding: '8px 12px',
                      color: 'var(--color-text-secondary)',
                      lineHeight: 'var(--leading-body)',
                      verticalAlign: 'top',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {renderFormattedText(cell.trim())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    tableRows = [];
    inTable = false;
  };

  const flushCodeBlock = (k: number) => {
    if (codeBlockLines.length === 0) return;
    elements.push(
      <div
        key={`code-${k}`}
        style={{
          margin: '14px 0',
          backgroundColor: '#0f172a',
          color: '#f8fafc',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          fontFamily: 'var(--font-mono)',
          fontSize: '12.5px',
        }}
      >
        {codeBlockLang && (
          <div
            style={{
              padding: '6px 14px',
              backgroundColor: '#1e293b',
              color: '#94a3b8',
              fontSize: '11px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              borderBottom: '1px solid #334155',
            }}
          >
            {codeBlockLang}
          </div>
        )}
        <pre style={{ padding: '14px', overflowX: 'auto', margin: 0, lineHeight: 1.6 }}>
          <code>{codeBlockLines.join('\n')}</code>
        </pre>
      </div>
    );
    codeBlockLines = [];
    inCodeBlock = false;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Handle code block fences
    if (line.trim().startsWith('```')) {
      if (inCodeBlock) {
        flushCodeBlock(i);
      } else {
        if (inTable) flushTable(i);
        inCodeBlock = true;
        codeBlockLang = line.trim().slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    // Handle tables (lines with '|')
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      // Check if separator line (|---|---|)
      if (/^\|(\s*[-:]+[-|\s:]*)\|$/.test(line.trim())) {
        continue;
      }
      const cols = line
        .trim()
        .slice(1, -1)
        .split('|');
      tableRows.push(cols);
      inTable = true;
      continue;
    } else if (inTable) {
      flushTable(i);
    }

    // Empty line
    if (!line.trim()) {
      elements.push(<div key={`spacer-${i}`} style={{ height: '10px' }} />);
      continue;
    }

    // Headings
    if (line.startsWith('# ')) {
      elements.push(
        <h1
          key={i}
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-main-heading)',
            fontWeight: 'var(--weight-heading)',
            lineHeight: 'var(--leading-heading)',
            color: 'var(--color-text-primary)',
            margin: '20px 0 10px',
            letterSpacing: '-0.02em',
          }}
        >
          {renderFormattedText(line.slice(2))}
        </h1>
      );
      continue;
    }
    if (line.startsWith('## ')) {
      elements.push(
        <h2
          key={i}
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: 'var(--text-section-heading)',
            fontWeight: 'var(--weight-section)',
            lineHeight: 'var(--leading-section)',
            color: 'var(--color-primary-dark)',
            margin: '18px 0 8px',
            letterSpacing: '-0.015em',
          }}
        >
          {renderFormattedText(line.slice(3))}
        </h2>
      );
      continue;
    }
    if (line.startsWith('### ')) {
      elements.push(
        <h3
          key={i}
          style={{
            fontFamily: 'var(--font-heading)',
            fontSize: '16px',
            fontWeight: 'var(--weight-section)',
            lineHeight: 'var(--leading-section)',
            color: 'var(--color-text-primary)',
            margin: '14px 0 6px',
            letterSpacing: '-0.01em',
          }}
        >
          {renderFormattedText(line.slice(4))}
        </h3>
      );
      continue;
    }

    // Bullet points
    if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
      elements.push(
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            margin: '5px 0',
            paddingLeft: '6px',
            lineHeight: 'var(--leading-body)',
          }}
        >
          <div
            style={{
              width: '5px',
              height: '5px',
              borderRadius: '50%',
              backgroundColor: 'var(--color-primary)',
              marginTop: '9px',
              flexShrink: 0,
            }}
          />
          <div style={{ flex: 1, color: 'var(--color-text-primary)', fontSize: 'var(--text-body)', overflowWrap: 'anywhere' }}>
            {renderFormattedText(line.trim().slice(2))}
          </div>
        </div>
      );
      continue;
    }

    // Numbered list
    const numMatch = line.trim().match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      elements.push(
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: '8px',
            margin: '5px 0',
            paddingLeft: '4px',
            lineHeight: 'var(--leading-body)',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontWeight: 500,
              color: 'var(--color-primary)',
              fontSize: 'var(--text-body)',
              minWidth: '20px',
            }}
          >
            {numMatch[1]}.
          </span>
          <div style={{ flex: 1, color: 'var(--color-text-primary)', fontSize: 'var(--text-body)', overflowWrap: 'anywhere' }}>
            {renderFormattedText(numMatch[2])}
          </div>
        </div>
      );
      continue;
    }

    // Standard paragraph
    elements.push(
      <p
        key={i}
        style={{
          margin: '7px 0',
          fontSize: 'var(--text-body)',
          color: 'var(--color-text-primary)',
          lineHeight: 'var(--leading-body)',
          overflowWrap: 'anywhere',
        }}
      >
        {renderFormattedText(line)}
      </p>
    );
  }

  if (inTable) flushTable(lines.length);
  if (inCodeBlock) flushCodeBlock(lines.length);

  return <div style={{ fontFamily: 'var(--font-sans)', fontSize: 'var(--text-body)', lineHeight: 'var(--leading-body)', overflowWrap: 'anywhere' }}>{elements}</div>;
};
