import React from 'react';

export type DiffEntry = {
  path: string;
  type: 'added' | 'removed' | 'changed';
  before?: any;
  after?: any;
};

function isObject(x: any): x is Record<string, any> {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}

function formatValue(v: any): string {
  if (typeof v === 'string') return v.length > 120 ? v.slice(0, 117) + '...' : v;
  try { return JSON.stringify(v); } catch { return String(v); }
}

export function computeJsonDiff(a: any, b: any, basePath: string = ''): DiffEntry[] {
  const diffs: DiffEntry[] = [];
  const keys = new Set([...Object.keys(isObject(a) ? a : {}), ...Object.keys(isObject(b) ? b : {})]);
  for (const key of keys) {
    const path = basePath ? `${basePath}.${key}` : key;
    const va = isObject(a) ? a[key] : undefined;
    const vb = isObject(b) ? b[key] : undefined;
    if (va === undefined && vb !== undefined) {
      diffs.push({ path, type: 'added', after: vb });
      continue;
    }
    if (vb === undefined && va !== undefined) {
      diffs.push({ path, type: 'removed', before: va });
      continue;
    }
    const bothObjects = isObject(va) && isObject(vb);
    if (bothObjects) {
      diffs.push(...computeJsonDiff(va, vb, path));
    } else {
      const equal = JSON.stringify(va) === JSON.stringify(vb);
      if (!equal) {
        diffs.push({ path, type: 'changed', before: va, after: vb });
      }
    }
  }
  return diffs;
}

export const JsonDiff: React.FC<{ before: any; after: any }>= ({ before, after }) => {
  const diffs = computeJsonDiff(before, after);
  if (!diffs.length) return null;
  return (
    <div className="mt-2 text-xs">
      <div className="font-medium text-slate-700 dark:text-slate-300 mb-1">Changes</div>
      <ul className="space-y-1">
        {diffs.slice(0, 50).map((d, idx) => (
          <li key={idx} className="flex flex-wrap items-start gap-2">
            <span className={`px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wide font-semibold ${
              d.type === 'added' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
              d.type === 'removed' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' :
              'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
            }`}>{d.type}</span>
            <code className="text-slate-700 dark:text-slate-200 break-all">{d.path}</code>
            {d.type !== 'added' && (
              <span className="text-slate-500 dark:text-slate-400">{`from `}<code className="break-all">{formatValue(d.before)}</code></span>
            )}
            {d.type !== 'removed' && (
              <span className="text-slate-500 dark:text-slate-400">{`to `}<code className="break-all">{formatValue(d.after)}</code></span>
            )}
          </li>
        ))}
        {diffs.length > 50 && (
          <li className="text-slate-500 dark:text-slate-400">+ {diffs.length - 50} more changes</li>
        )}
      </ul>
    </div>
  );
};

