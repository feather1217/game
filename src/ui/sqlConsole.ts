import { isolateKeys } from './controls';

export interface SqlConsoleOpts {
  title: string;
  brief: string;                // 題目說明＋schema（可含 <code>）
  setupSql: string;             // 建表＋資料
  initialQuery: string;
  answerPlaceholder: string;
  // 提交答案：回傳 true＝通過；回傳字串＝顯示在狀態列的吐槽
  onSubmit: (v: string) => Promise<true | string>;
}

// 開一個真的能下 SQL 的終端機（sql.js＝瀏覽器裡的 SQLite）。
// 答對回傳 true，按 × 關掉回傳 false。sql.js 第一次打開才下載（約 1MB），不拖慢開場。
export async function openSqlConsole(o: SqlConsoleOpts): Promise<boolean> {
  const [{ default: initSqlJs }, { default: wasmUrl }] = await Promise.all([
    import('sql.js'),
    import('sql.js/dist/sql-wasm.wasm?url'),
  ]);
  const SQL = await initSqlJs({ locateFile: () => wasmUrl });
  const db = new SQL.Database();
  db.run(o.setupSql);

  const root = document.createElement('div');
  root.className = 'sql';
  root.innerHTML = `
    <div class="box" role="dialog" aria-label="${o.title}">
      <div class="head"><span></span><button class="close" aria-label="關閉">×</button></div>
      <div class="brief"></div>
      <textarea spellcheck="false" autocapitalize="off" autocorrect="off"></textarea>
      <div class="bar2"><button class="run">執行（Ctrl/⌘+Enter）</button><span class="status"></span></div>
      <div class="out"></div>
      <div class="answer"><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="submit">提交</button></div>
    </div>`;
  document.body.appendChild(root);
  isolateKeys(root);

  const $ = <T extends HTMLElement>(sel: string) => root.querySelector(sel) as T;
  const ta = $<HTMLTextAreaElement>('textarea');
  const out = $<HTMLDivElement>('.out');
  const status = $<HTMLSpanElement>('.status');
  const ans = $<HTMLInputElement>('.answer input');
  $('.head span').textContent = o.title;
  $('.brief').innerHTML = o.brief;
  ta.value = o.initialQuery;
  ans.placeholder = o.answerPlaceholder;

  const say = (msg: string, err = false) => { status.textContent = msg; status.classList.toggle('err', err); };

  const run = () => {
    out.innerHTML = '';
    try {
      const res = db.exec(ta.value);
      if (res.length === 0) { say('執行完畢，沒有回傳資料列。'); return; }
      const last = res[res.length - 1];
      const table = document.createElement('table');
      const thead = table.createTHead().insertRow();
      last.columns.forEach(c => { const th = document.createElement('th'); th.textContent = c; thead.appendChild(th); });
      const tbody = table.createTBody();
      last.values.slice(0, 200).forEach(row => {
        const tr = tbody.insertRow();
        row.forEach(v => {
          const td = tr.insertCell();
          if (v === null) { td.textContent = 'NULL'; td.className = 'null'; }
          else td.textContent = String(v);
        });
      });
      out.appendChild(table);
      say(`${last.values.length} 列。`);
    } catch (e: any) {
      say('SQL 錯誤：' + (e?.message ?? e), true);
    }
  };

  return new Promise(res => {
    const close = (solved: boolean) => { db.close(); root.remove(); res(solved); };
    $('.close').onclick = () => close(false);
    $('.run').onclick = run;
    ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    });
    const submit = async () => {
      if (!ans.value.trim()) return;
      const r = await o.onSubmit(ans.value);
      if (r === true) close(true);
      else say(r, true);
    };
    $('.submit').onclick = submit;
    ans.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) submit(); });
    root.addEventListener('keydown', e => { if (e.key === 'Escape') close(false); });
    ta.focus();
  });
}
