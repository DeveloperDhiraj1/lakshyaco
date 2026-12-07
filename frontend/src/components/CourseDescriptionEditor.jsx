import React, { useEffect, useRef } from 'react';
import {
  Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered,
  Pilcrow, Quote, Underline
} from 'lucide-react';

const ALLOWED_TAGS = new Set([
  'a', 'b', 'blockquote', 'br', 'code', 'div', 'em', 'h2', 'h3', 'h4',
  'hr', 'i', 'img', 'li', 'ol', 'p', 'pre', 's', 'span', 'strong',
  'table', 'tbody', 'td', 'th', 'thead', 'tr', 'u', 'ul'
]);
const DROP_CONTENT_TAGS = new Set([
  'iframe', 'object', 'embed', 'script', 'style', 'svg', 'math', 'template',
  'form', 'input', 'button', 'textarea', 'select', 'video', 'audio'
]);
const HTML_TAG_PATTERN = /<\s*(?:a|b|blockquote|br|code|div|em|h[2-4]|hr|i|img|li|ol|p|pre|s|span|strong|table|tbody|td|th|thead|tr|u|ul)\b/i;
const COLOR_NAMES = new Set([
  'black', 'white', 'red', 'green', 'blue', 'orange', 'purple', 'gray', 'grey',
  'navy', 'teal', 'maroon', 'olive', 'silver', 'yellow', 'pink', 'brown', 'inherit'
]);

const safeUrl = (value, { image = false } = {}) => {
  const url = String(value || '').trim();
  if (!url || url.startsWith('#')) return image ? '' : url;
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return url;
    if (!image && parsed.protocol === 'mailto:') return url;
  } catch {
    return '';
  }
  return '';
};

const safeStyle = (styleText = '') => {
  const safe = [];
  String(styleText).split(';').forEach((declaration) => {
    const separator = declaration.indexOf(':');
    if (separator < 1) return;
    const property = declaration.slice(0, separator).trim().toLowerCase();
    const value = declaration.slice(separator + 1).trim().toLowerCase();
    if (!value || /url\s*\(|expression|@import|[<>]/i.test(value)) return;

    if (property === 'text-align' && /^(left|center|right|justify)$/.test(value)) {
      safe.push(`${property}:${value}`);
    } else if (['color', 'background-color'].includes(property)
      && (/^#[\da-f]{3,8}$/i.test(value) || COLOR_NAMES.has(value))) {
      safe.push(`${property}:${value}`);
    } else if (property === 'font-size' && /^(?:[1-9]|[1-5]\d)(?:px|pt)$/.test(value)) {
      safe.push(`${property}:${value}`);
    } else if (property === 'font-weight' && /^(normal|bold|[1-9]00)$/.test(value)) {
      safe.push(`${property}:${value}`);
    } else if (property === 'font-style' && /^(normal|italic)$/.test(value)) {
      safe.push(`${property}:${value}`);
    } else if (property === 'text-decoration' && /^(none|underline|line-through)$/.test(value)) {
      safe.push(`${property}:${value}`);
    }
  });
  return safe.join(';');
};

const parseHtml = (value) => new DOMParser().parseFromString(String(value || ''), 'text/html');

export const containsCourseHtml = (value) => HTML_TAG_PATTERN.test(String(value || ''));

export const sanitizeCourseHtml = (value = '') => {
  const parsed = parseHtml(value);
  const cleanNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.nodeValue || '');
    if (node.nodeType !== Node.ELEMENT_NODE) return null;

    const tag = node.tagName.toLowerCase();
    if (DROP_CONTENT_TAGS.has(tag)) return null;
    if (!ALLOWED_TAGS.has(tag)) {
      const fragment = document.createDocumentFragment();
      Array.from(node.childNodes).forEach((child) => {
        const cleanChild = cleanNode(child);
        if (cleanChild) fragment.appendChild(cleanChild);
      });
      return fragment;
    }

    const clean = document.createElement(tag);
    const style = safeStyle(node.getAttribute('style'));
    if (style) clean.setAttribute('style', style);

    if (tag === 'a') {
      const href = safeUrl(node.getAttribute('href'));
      if (href) clean.setAttribute('href', href);
    }
    if (tag === 'img') {
      const src = safeUrl(node.getAttribute('src'), { image: true });
      if (!src) return null;
      clean.setAttribute('src', src);
      clean.setAttribute('alt', (node.getAttribute('alt') || '').slice(0, 300));
      const title = node.getAttribute('title');
      if (title) clean.setAttribute('title', title.slice(0, 300));
      ['width', 'height'].forEach((dimension) => {
        const number = Number(node.getAttribute(dimension));
        if (Number.isInteger(number) && number > 0 && number <= 1600) {
          clean.setAttribute(dimension, String(number));
        }
      });
    }
    if (tag === 'td' || tag === 'th') {
      ['colspan', 'rowspan'].forEach((dimension) => {
        const number = Number(node.getAttribute(dimension));
        if (Number.isInteger(number) && number > 0 && number <= 20) {
          clean.setAttribute(dimension, String(number));
        }
      });
    }

    Array.from(node.childNodes).forEach((child) => {
      const cleanChild = cleanNode(child);
      if (cleanChild) clean.appendChild(cleanChild);
    });
    return clean;
  };

  const container = document.createElement('div');
  Array.from(parsed.body.childNodes).forEach((node) => {
    const clean = cleanNode(node);
    if (clean) container.appendChild(clean);
  });
  return container.innerHTML;
};

export const plainTextToCourseHtml = (value = '') => {
  const escape = (text) => String(text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  return String(value).trim().split(/\n\s*\n/).filter(Boolean)
    .map((paragraph) => `<p>${escape(paragraph).replace(/\r?\n/g, '<br>')}</p>`)
    .join('');
};

export const courseHtmlToPlainText = (value = '') => {
  const parsed = parseHtml(sanitizeCourseHtml(value));
  const blockTags = new Set(['blockquote', 'div', 'h2', 'h3', 'h4', 'li', 'p', 'pre', 'tr']);
  const read = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue || '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName.toLowerCase();
    if (tag === 'br') return '\n';
    const content = Array.from(node.childNodes).map(read).join('');
    return `${tag === 'li' ? '• ' : ''}${content}${blockTags.has(tag) ? '\n' : ''}`;
  };
  return Array.from(parsed.body.childNodes).map(read).join('').replace(/\n{3,}/g, '\n\n').trim();
};

const styleObject = (styleText = '') => Object.fromEntries(safeStyle(styleText)
  .split(';').filter(Boolean).map((entry) => {
    const [property, value] = entry.split(':');
    return [property.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase()), value];
  }));

const TAG_CLASSES = {
  a: 'font-semibold text-orange-700 underline decoration-orange-300 underline-offset-4 hover:text-orange-900 dark:text-orange-300',
  blockquote: 'border-l-4 border-orange-300 pl-4 italic text-slate-600 dark:border-orange-500 dark:text-slate-300',
  h2: 'pt-2 font-display text-xl font-bold text-slate-900 dark:text-white',
  h3: 'pt-1 font-display text-lg font-bold text-slate-900 dark:text-white',
  h4: 'font-semibold text-slate-900 dark:text-white',
  img: 'my-4 h-auto max-w-full rounded-2xl border border-slate-200 dark:border-white/10',
  ol: 'list-decimal space-y-2 pl-6 text-sm leading-7 text-slate-700 dark:text-slate-300',
  p: 'whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300',
  pre: 'overflow-x-auto rounded-xl bg-slate-950 p-4 text-sm text-slate-100',
  table: 'min-w-full border-collapse text-left text-sm',
  td: 'border border-slate-200 px-3 py-2 dark:border-white/10',
  th: 'border border-slate-200 bg-slate-50 px-3 py-2 font-bold dark:border-white/10 dark:bg-white/5',
  ul: 'list-disc space-y-2 pl-6 text-sm leading-7 text-slate-700 dark:text-slate-300'
};

function renderSafeNode(node, key) {
  if (node.nodeType === Node.TEXT_NODE) return node.nodeValue;
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const tag = node.tagName.toLowerCase();
  if (!ALLOWED_TAGS.has(tag) || DROP_CONTENT_TAGS.has(tag)) return null;

  const props = { key, className: TAG_CLASSES[tag] || undefined };
  const style = styleObject(node.getAttribute('style'));
  if (Object.keys(style).length) props.style = style;
  if (tag === 'a') {
    const href = safeUrl(node.getAttribute('href'));
    if (href) {
      props.href = href;
      props.target = '_blank';
      props.rel = 'noopener noreferrer nofollow';
    }
  }
  if (tag === 'img') {
    props.src = safeUrl(node.getAttribute('src'), { image: true });
    props.alt = node.getAttribute('alt') || '';
    props.loading = 'lazy';
    props.referrerPolicy = 'no-referrer';
    return props.src ? React.createElement('img', props) : null;
  }
  if (tag === 'td' || tag === 'th') {
    ['colSpan', 'rowSpan'].forEach((keyName) => {
      const value = Number(node.getAttribute(keyName.toLowerCase()));
      if (Number.isInteger(value) && value > 0 && value <= 20) props[keyName] = value;
    });
  }
  if (['br', 'hr'].includes(tag)) return React.createElement(tag, props);
  const children = Array.from(node.childNodes).map((child, index) => renderSafeNode(child, `${key}-${index}`));
  return React.createElement(tag, props, ...children);
}

function PlainDescription({ value }) {
  const lines = String(value || '').split(/\r?\n/);
  const blocks = [];
  let paragraph = [];
  let list = [];
  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', text: paragraph.join('\n') });
    paragraph = [];
  };
  const flushList = () => {
    if (list.length) blocks.push({ type: 'list', items: [...list] });
    list = [];
  };
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) { flushParagraph(); flushList(); }
    else if (/^#{1,3}\s+/.test(trimmed)) {
      flushParagraph(); flushList();
      blocks.push({ type: 'heading', text: trimmed.replace(/^#{1,3}\s+/, '') });
    } else if (/^(?:[-*]|\d+[.)])\s+/.test(trimmed)) {
      flushParagraph();
      list.push(trimmed.replace(/^(?:[-*]|\d+[.)])\s+/, ''));
    } else { flushList(); paragraph.push(trimmed); }
  });
  flushParagraph();
  flushList();
  if (!blocks.length) return <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">Course details will be added soon.</p>;
  return <div className="space-y-5">{blocks.map((block, index) => block.type === 'list' ? (
    <ul key={`list-${index}`} className="space-y-2.5">
      {block.items.map((item, itemIndex) => <li key={`${item}-${itemIndex}`} className="flex gap-3 text-sm leading-7 text-slate-600 dark:text-slate-300"><span className="text-emerald-600">✓</span><span>{item}</span></li>)}
    </ul>
  ) : block.type === 'heading' ? (
    <h3 key={`heading-${index}`} className="pt-1 font-display text-lg font-bold text-slate-900 dark:text-white">{block.text}</h3>
  ) : <p key={`paragraph-${index}`} className="whitespace-pre-line text-sm leading-7 text-slate-600 dark:text-slate-300">{block.text}</p>)}</div>;
}

export function CourseDescriptionContent({ value, className = '' }) {
  if (!containsCourseHtml(value)) return <div className={className}><PlainDescription value={value} /></div>;
  const safeHtml = sanitizeCourseHtml(value);
  const body = parseHtml(safeHtml).body;
  const content = Array.from(body.childNodes).map((node, index) => renderSafeNode(node, `course-description-${index}`));
  return <div className={`course-description-html space-y-4 break-words ${className}`}>{content}</div>;
}

const TOOLBAR = [
  { label: 'Paragraph', command: 'formatBlock', value: 'P', icon: Pilcrow },
  { label: 'Heading 2', command: 'formatBlock', value: 'H2', icon: Heading2 },
  { label: 'Heading 3', command: 'formatBlock', value: 'H3', icon: Heading3 },
  { label: 'Bold', command: 'bold', icon: Bold },
  { label: 'Italic', command: 'italic', icon: Italic },
  { label: 'Underline', command: 'underline', icon: Underline },
  { label: 'Bulleted list', command: 'insertUnorderedList', icon: List },
  { label: 'Numbered list', command: 'insertOrderedList', icon: ListOrdered },
  { label: 'Quote', command: 'formatBlock', value: 'BLOCKQUOTE', icon: Quote }
];

export default function CourseDescriptionEditor({ value, onChange, mode, onModeChange }) {
  const editorRef = useRef(null);

  useEffect(() => {
    if (mode === 'rich' && editorRef.current) {
      editorRef.current.innerHTML = sanitizeCourseHtml(
        containsCourseHtml(value) ? value : plainTextToCourseHtml(value)
      );
    }
  }, [mode]);

  const runCommand = (command, commandValue) => {
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue || null);
    if (editorRef.current) onChange(editorRef.current.innerHTML);
  };

  const switchMode = (nextMode) => {
    let nextValue = value;
    if (mode === 'plain' && nextMode !== 'plain') nextValue = plainTextToCourseHtml(value);
    else if (mode !== 'plain' && nextMode === 'plain') nextValue = courseHtmlToPlainText(value);
    else if (nextMode === 'rich' || nextMode === 'source') nextValue = sanitizeCourseHtml(value);
    onChange(nextValue);
    onModeChange(nextMode);
  };

  const addLink = () => {
    const link = window.prompt('Paste a full https:// link');
    if (!link) return;
    const href = safeUrl(link);
    if (!href || !/^https?:\/\//i.test(href)) {
      window.alert('Please enter a valid http:// or https:// link.');
      return;
    }
    runCommand('createLink', href);
  };

  const modes = [
    { id: 'plain', label: 'Simple text' },
    { id: 'rich', label: 'Visual editor' },
    { id: 'source', label: 'HTML source' }
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-slate-900">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50 p-2 dark:border-white/10 dark:bg-white/[0.03]">
        {modes.map((item) => (
          <button key={item.id} type="button" onClick={() => mode !== item.id && switchMode(item.id)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${mode === item.id ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-white/10'}`}>
            {item.label}
          </button>
        ))}
      </div>

      {mode === 'plain' && (
        <textarea required aria-label="Course description" value={value} onChange={(event) => onChange(event.target.value)}
          placeholder={'Write your course description in simple text. Separate paragraphs with a blank line.\n\nYou can also use ## for headings and - for bullet points.'}
          rows={10} className="w-full resize-y border-0 bg-transparent px-4 py-4 text-sm leading-7 text-slate-900 outline-none placeholder:text-slate-400 focus:ring-0 dark:text-white" />
      )}

      {mode === 'rich' && (
        <>
          <div className="flex flex-wrap gap-1 border-b border-slate-100 p-2 dark:border-white/10">
            {TOOLBAR.map(({ label, command, value: commandValue, icon: Icon }) => (
              <button key={label} type="button" title={label} aria-label={label} onMouseDown={(event) => event.preventDefault()}
                onClick={() => runCommand(command, commandValue)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-orange-50 hover:text-orange-800 dark:text-slate-300 dark:hover:bg-orange-400/10 dark:hover:text-orange-200">
                <Icon className="h-4 w-4" />
              </button>
            ))}
            <button type="button" title="Add link" aria-label="Add link" onMouseDown={(event) => event.preventDefault()} onClick={addLink}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-orange-50 hover:text-orange-800 dark:text-slate-300 dark:hover:bg-orange-400/10 dark:hover:text-orange-200">
              <Link2 className="h-4 w-4" />
            </button>
          </div>
          <div ref={editorRef} contentEditable suppressContentEditableWarning role="textbox" aria-label="Formatted course description" aria-multiline="true"
            data-placeholder="Write your course description… Use the toolbar to format headings, lists, links and more."
            onInput={(event) => onChange(event.currentTarget.innerHTML)}
            onPaste={(event) => {
              event.preventDefault();
              const text = event.clipboardData.getData('text/plain');
              document.execCommand('insertText', false, text);
              if (editorRef.current) onChange(editorRef.current.innerHTML);
            }}
            className="min-h-[16rem] px-4 py-4 text-sm leading-7 text-slate-800 outline-none empty:before:pointer-events-none empty:before:text-slate-400 empty:before:content-[attr(data-placeholder)] dark:text-slate-100" />
        </>
      )}

      {mode === 'source' && (
        <textarea aria-label="HTML source for course description" spellCheck="false" value={value} onChange={(event) => onChange(event.target.value)}
          placeholder={'<h2>Course overview</h2>\n<p>Write your formatted description here.</p>\n<ul><li>Learning point</li></ul>'}
          rows={12} className="w-full resize-y border-0 bg-slate-950 px-4 py-4 font-mono text-xs leading-6 text-emerald-100 outline-none placeholder:text-slate-500 focus:ring-0" />
      )}

      <div className="border-t border-slate-100 px-4 py-3 text-xs leading-5 text-slate-500 dark:border-white/10 dark:text-slate-400">
        {mode === 'plain' && 'Simple text stays supported. Blank lines create paragraphs; ## headings and - bullets are formatted on the course page.'}
        {mode === 'rich' && 'Select text, then use the toolbar. Pasted content is inserted as plain text for safety.'}
        {mode === 'source' && 'Allowed: headings, paragraphs, lists, links, images, tables and limited inline styles. Scripts, embeds and unsafe links are removed.'}
      </div>

      {mode === 'source' && value.trim() && (
        <div className="border-t border-slate-100 p-4 dark:border-white/10">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Safe preview</p>
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-white/[0.03]">
            <CourseDescriptionContent value={value} />
          </div>
        </div>
      )}
    </div>
  );
}
