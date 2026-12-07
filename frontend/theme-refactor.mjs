import fs from 'fs';
import path from 'path';

const SRC_DIR = './src';

// Map of replacements. We use word boundaries.
// To avoid double-replacing, we use negative lookbehind (?<!dark:) and (?<!hover:) etc., but wait, 
// JS regex lookbehind might be fully supported now. Yes, Node.js supports (?<!...)
const replacements = [
  { match: /(?<!dark:)(?<!hover:)\bbg-ink-900\/95\b/g, replace: 'bg-white/95 dark:bg-ink-900/95' },
  { match: /(?<!dark:)(?<!hover:)\bbg-ink-900\/90\b/g, replace: 'bg-white/90 dark:bg-ink-900/90' },
  { match: /(?<!dark:)(?<!hover:)\bbg-ink-900\/80\b/g, replace: 'bg-white/80 dark:bg-ink-900/80' },
  { match: /(?<!dark:)(?<!hover:)\bbg-ink-900\/70\b/g, replace: 'bg-white/70 dark:bg-ink-900/70' },
  { match: /(?<!dark:)(?<!hover:)\bbg-ink-900\b(?!(\/))/g, replace: 'bg-white dark:bg-ink-900' },
  
  { match: /(?<!dark:)(?<!hover:)\bbg-ink-800\b/g, replace: 'bg-slate-50 dark:bg-ink-800' },
  
  // Text colors
  { match: /(?<!dark:)(?<!hover:)\btext-white\b/g, replace: 'text-slate-900 dark:text-white' },
  { match: /(?<!dark:)\bhover:text-white\b/g, replace: 'hover:text-slate-900 dark:hover:text-white' },
  
  { match: /(?<!dark:)(?<!hover:)\btext-slate-200\b/g, replace: 'text-slate-700 dark:text-slate-200' },
  { match: /(?<!dark:)(?<!hover:)\btext-slate-300\b/g, replace: 'text-slate-600 dark:text-slate-300' },
  { match: /(?<!dark:)(?<!hover:)\btext-slate-400\b/g, replace: 'text-slate-500 dark:text-slate-400' },

  // Borders
  { match: /(?<!dark:)(?<!hover:)\bborder-white\/5\b/g, replace: 'border-slate-100 dark:border-white/5' },
  { match: /(?<!dark:)(?<!hover:)\bborder-white\/10\b/g, replace: 'border-slate-200 dark:border-white/10' },
  { match: /(?<!dark:)(?<!hover:)\bborder-white\/20\b/g, replace: 'border-slate-300 dark:border-white/20' },
  
  // Backgrounds with opacity in brackets
  { match: /(?<!dark:)(?<!hover:)\bbg-white\/\[0\.03\]\b/g, replace: 'bg-slate-50 dark:bg-white/[0.03]' },
  { match: /(?<!dark:)(?<!hover:)\bbg-white\/\[0\.04\]\b/g, replace: 'bg-slate-50 dark:bg-white/[0.04]' },
  { match: /(?<!dark:)(?<!hover:)\bbg-white\/\[0\.06\]\b/g, replace: 'bg-slate-100 dark:bg-white/[0.06]' },
  { match: /(?<!dark:)(?<!hover:)\bbg-white\/\[0\.08\]\b/g, replace: 'bg-slate-100 dark:bg-white/[0.08]' },
  { match: /(?<!dark:)\bhover:bg-white\/\[0\.04\]\b/g, replace: 'hover:bg-slate-50 dark:hover:bg-white/[0.04]' },
  { match: /(?<!dark:)\bhover:bg-white\/\[0\.06\]\b/g, replace: 'hover:bg-slate-100 dark:hover:bg-white/[0.06]' },
  { match: /(?<!dark:)\bhover:bg-white\/\[0\.08\]\b/g, replace: 'hover:bg-slate-100 dark:hover:bg-white/[0.08]' },
];

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let originalContent = content;
      
      for (const rule of replacements) {
        content = content.replace(rule.match, rule.replace);
      }
      
      if (content !== originalContent) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated: ${fullPath}`);
      }
    }
  }
}

processDirectory(SRC_DIR);
console.log("Done refactoring theme classes.");
