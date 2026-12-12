import { Pin, PinOff, Star } from 'lucide-react';
/** pin and favourite of a result: two small icons only, no words (the names are for screen readers) */
export function PinButton({ on, onClick, fav, onFav }: { on: boolean; onClick: () => void; fav: boolean; onFav: () => void }) {
  return (
    <div className="marks">
      <button type="button" className="pin-btn" aria-label={on ? 'إلغاء التثبيت' : 'تثبيت'} aria-pressed={on} onClick={onClick}>{on ? <PinOff size={17} aria-hidden="true" /> : <Pin size={17} aria-hidden="true" />}</button>
      <button type="button" className="fav-btn pin-btn" aria-label={fav ? 'إزالة من المفضلة' : 'المفضلة'} aria-pressed={fav} onClick={onFav}><Star size={17} aria-hidden="true" fill={fav ? 'currentColor' : 'none'} /></button>
    </div>
  );
}
/** the favourites bar: a star that opens or closes the saved texts of the tab */
export function FavToggle({ open, onClick }: { open: boolean; onClick: () => void }) {
  return <button type="button" className="fav-toggle" aria-label="المفضلة" aria-expanded={open} onClick={onClick}><Star size={20} aria-hidden="true" fill={open ? 'currentColor' : 'none'} /></button>;
}
/** removes a saved text from the favourites: the star alone */
export function FavButton({ onClick }: { onClick: () => void }) {
  return <div className="marks"><button type="button" className="fav-btn pin-btn" aria-label="إزالة من المفضلة" aria-pressed="true" onClick={onClick}><Star size={17} aria-hidden="true" fill="currentColor" /></button></div>;
}
