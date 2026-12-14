import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, X } from 'lucide-react';
import type { Doc, Tab } from '../lib/types';
import { toAr } from '../lib/format';
import { topmost } from './DreamsPanel';
import { FavButton } from './PinButton';
import { asResult, cardOf } from './SearchPanel';

const KEY = 'qs-favs:';
const read = (id: string): any[] => { try { const v = JSON.parse(localStorage.getItem(KEY + id) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = (id: string, v: any[]) => { try { localStorage.setItem(KEY + id, JSON.stringify(v)); } catch { /* no storage */ } };
const idOf = (tab: string, x: any) => tab === 'hikam' ? x.source + '|' + x.text : tab === 'tashbih' ? x.symbol + '|' + x.source + '|' + x.text : x.id;

/** «المفضلة»: the tabs that hold something the user saved, each with its number; a tab opens to its saved texts. */
export function FavoritesPanel({ title, tabs, onClose }: { title: string; tabs: Tab[]; onClose: () => void }) {
  const back = useRef<HTMLDivElement>(null); const close = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, any[]>>(() => Object.fromEntries(tabs.map((t) => [t.id, read(t.id)])));
  useEffect(() => {
    close.current?.focus();
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && topmost(back.current)) { if (open) setOpen(null); else onClose(); } };
    document.addEventListener('keydown', key); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = prev; };
  }, [onClose, open]);
  const remove = (t: string, x: any) => { const v = (data[t] ?? []).filter((y) => idOf(t, y) !== idOf(t, x)); write(t, v); setData((d) => ({ ...d, [t]: v })); };
  const withItems = tabs.filter((t) => (data[t.id] ?? []).length > 0);
  const cur = tabs.find((t) => t.id === open);
  return (
    <div ref={back} className="panel-back" onClick={onClose}>
      <div className="panel" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="panel-head">
          <div><h2>{cur ? cur.label : title}</h2></div>
          <button type="button" ref={close} className="drawer-x" aria-label={cur ? 'رجوع' : 'إغلاق'} onClick={() => (cur ? setOpen(null) : onClose())}>{cur ? <ArrowRight size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}</button>
        </div>
        {!cur && <nav className="drawer-list" aria-label={title}>
          {withItems.map((t) => (
            <button type="button" key={t.id} className="drawer-item fav-cat" onClick={() => setOpen(t.id)}>
              <span className="drawer-label">{t.label} {toAr((data[t.id] ?? []).length)}</span>
              <ChevronLeft className="drawer-go" size={20} aria-hidden="true" />
            </button>
          ))}
          {!withItems.length && <p className="drawer-empty">لا يوجد محفوظ.</p>}
        </nav>}
        {cur && <div className="space favs-list">{(data[cur.id] ?? []).map((x) => (
          <div className="pinwrap" key={idOf(cur.id, x)}>
            {cur.id === 'hikam' ? <article className="verse-card hk-line"><p dir="rtl" className="hk-text">«{x.text}»</p><p dir="rtl" className="ist-src">{x.source}</p></article>
              : cur.id === 'tashbih' ? <article className="verse-card tsh-line"><p dir="rtl" className="ist-text"><b className="ist-el">{x.text.split("ــ")[0].trim()}</b> ــ {x.text.split("ــ").slice(1).join("ــ").trim()}</p><p dir="rtl" className="ist-src">{x.source}</p></article>
              : cardOf(asResult(x as Doc), cur.kind, cur.card)}
            <FavButton onClick={() => remove(cur.id, x)} />
          </div>))}</div>}
      </div>
    </div>
  );
}
