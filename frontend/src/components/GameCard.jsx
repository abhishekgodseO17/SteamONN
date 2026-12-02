import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api, errorMessage } from '../api';

export function price(game) { return Number(game.final_price ?? game.price ?? 0); }
export function money(amount) { return Number(amount) === 0 ? 'Free' : `$${Number(amount).toFixed(2)}`; }

export default function GameCard({ game, onChanged, mode = 'store' }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const cover = game.cover_image || '';
  async function add(kind) {
    setBusy(true); setMessage('');
    try { await api.post(`/${kind}`, { game_id: game.game_id }); setMessage(kind === 'cart' ? 'Added to cart' : 'Saved'); onChanged?.(); }
    catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); setTimeout(() => setMessage(''), 2200); }
  }
  async function removeWishlist() {
    setBusy(true); setMessage('');
    try { await api.delete(`/wishlist/${game.game_id}`); onChanged?.(); }
    catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  return <article className="game-card group">
    <Link to={`/games/${game.game_id}`} className="cover-link">
      <div className="game-cover" style={{ '--cover': game.cover_color || '#25365c' }}>
        {cover ? <img src={cover} alt={`${game.title} cover art`} loading="lazy" onError={(event) => { event.currentTarget.style.display = 'none'; }} /> : null}
        <div className="cover-fallback"><span>STEAMONN ORIGINAL</span><strong>{game.title}</strong></div>
        {game.is_featured && <span className="featured-badge">FEATURED</span>}
        {game.discount_percentage > 0 && <span className="discount-badge">-{game.discount_percentage}%</span>}
        <span className="cover-view-hint">View game <span aria-hidden="true">↗</span></span>
      </div>
    </Link>
    <div className="game-card-body">
      <div className="flex justify-between gap-3"><div className="min-w-0"><Link to={`/games/${game.game_id}`} className="game-title">{game.title}</Link><p className="game-developer">{game.developer_name}</p></div><span className="game-rating"><Star size={13} fill="currentColor" />{Number(game.average_rating || 0).toFixed(1)}</span></div>
      <div className="genre-row">{(game.genres || []).slice(0, 2).map((genre) => <span className="genre-chip" key={genre}>{genre}</span>)}</div>
      {game.description && <p className="card-description">{game.description}</p>}
      <div className="flex items-center justify-between gap-2 mt-3"><div className="price-stack">{game.discount_percentage > 0 && <del>{money(game.price)}</del>}<strong>{money(price(game))}</strong></div><div className="card-actions">{mode === 'wishlist' ? <><button onClick={removeWishlist} disabled={busy} className="icon-button" aria-label="Remove from wishlist" title="Remove"><Trash2 size={15} /></button><button onClick={() => add('cart')} disabled={busy} className="icon-button add-cart" aria-label="Add to cart" title="Add to cart"><ShoppingCart size={15} /></button></> : mode === 'library' ? null : <><button onClick={() => add('wishlist')} disabled={busy} className="icon-button" aria-label="Add to wishlist" title="Wishlist"><Heart size={15} /></button><button onClick={() => add('cart')} disabled={busy} className="icon-button add-cart" aria-label="Add to cart" title="Add to cart"><ShoppingCart size={15} /></button></>}</div></div>
      {message && <div className="card-message">{message}</div>}
    </div>
  </article>;
}
