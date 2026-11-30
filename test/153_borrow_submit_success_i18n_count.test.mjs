// test/153_borrow_submit_success_i18n_count.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = path.resolve('.');

const collectLocaleVars = (obj, prefix = '', map = new Map()) => {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') {
      const vars = [...v.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]);
      if (vars.length > 0) {
        const existing = map.get(key) || new Set();
        for (const varName of vars) {
          existing.add(varName);
        }
        map.set(key, existing);
      }
    } else if (v && typeof v === 'object') {
      collectLocaleVars(v, key, map);
    }
  }
  return map;
};

const collectSourceFiles = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(fullPath, out);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(fullPath);
    }
  }
  return out;
};

const extractCallText = (content, startIdx) => {
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = startIdx; i < content.length; i++) {
    const ch = content[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0) {
        return content.slice(startIdx, i + 1);
      }
    }
  }
  return content.slice(startIdx);
};

test('153.1 Borrow.tsx 呼叫 borrow.alert.submitSuccess 時必須傳入 count 參數', () => {
  const borrowPath = path.join(rootDir, 'src/pages/Borrow.tsx');
  const borrowSrc = fs.readFileSync(borrowPath, 'utf8');

  assert.ok(
    borrowSrc.includes('const submittedCount = selectedCartItems.reduce((sum, item) => sum + item.quantity, 0);'),
    'Borrow.tsx 必須在清空購物車前計算提交裝備總件數 submittedCount'
  );
  assert.ok(
    /t\(\s*['"]borrow\.alert\.submitSuccess['"]\s*,\s*\{[\s\S]*?\bcount\s*:\s*submittedCount\b[\s\S]*?\}\s*\)/.test(
      borrowSrc
    ),
    "Borrow.tsx 呼叫 t('borrow.alert.submitSuccess', ...) 時必須傳入 { count: submittedCount, ... }"
  );
});

test('153.2 全專案 src/ 使用含 {{var}} 佔位符之語系鍵值時，皆不得遺漏插值參數（並檢查零 Emoji）', () => {
  const zh = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/locales/zh.json'), 'utf8'));
  const en = JSON.parse(fs.readFileSync(path.join(rootDir, 'src/locales/en.json'), 'utf8'));

  const localeVars = collectLocaleVars(zh);
  collectLocaleVars(en, '', localeVars);

  const missingCalls = [];
  const srcFiles = collectSourceFiles(path.join(rootDir, 'src'));

  for (const filePath of srcFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    const relPath = path.relative(rootDir, filePath);

    for (const [key, vars] of localeVars.entries()) {
      const escapedKey = key.replace(/\./g, '\\.');
      const re = new RegExp(`\\bt\\(\\s*['"]${escapedKey}['"]`, 'g');
      for (const match of content.matchAll(re)) {
        const callOpenParenIdx = content.indexOf('(', match.index);
        const callText = extractCallText(content, callOpenParenIdx);
        for (const varName of vars) {
          const hasVar = new RegExp(`\\b${varName}\\b`).test(
            callText.slice(callText.indexOf(key) + key.length)
          );
          if (!hasVar) {
            missingCalls.push(`${relPath}: ${callText} (缺少變數: ${varName})`);
          }
        }
      }
    }
  }

  assert.deepStrictEqual(
    missingCalls,
    [],
    `發現遺漏 i18n 插值參數的呼叫：\n${missingCalls.join('\n')}`
  );

  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
  const selfContent = fs.readFileSync(
    path.join(rootDir, 'test/153_borrow_submit_success_i18n_count.test.mjs'),
    'utf8'
  );
  assert.strictEqual(
    emojiRegex.test(selfContent),
    false,
    'test/153_borrow_submit_success_i18n_count.test.mjs 不得包含 Emoji'
  );
});
