import { Pin, PinOff } from 'lucide-react';
/** the pin of a result: pins the text in its own tab, or unpins it */
export function PinButton({ on, onClick }: { on: boolean; onClick: () => void }) {
  return <button type="button" className="pin-btn" aria-pressed={on} onClick={onClick}>{on ? <PinOff size={15} aria-hidden="true" /> : <Pin size={15} aria-hidden="true" />}{on ? 'إلغاء التثبيت' : 'تثبيت'}</button>;
}
