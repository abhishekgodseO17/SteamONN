import { useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { ArrowRight, LockKeyhole, ShoppingBag, Trash2 } from 'lucide-react';
import { api, errorMessage } from '../api';
import { money } from '../components/GameCard';

export default function CartPage(){const [items,setItems]=useState([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const navigate=useNavigate();const {refreshCounts}=useOutletContext();
  async function load(){try{const {data}=await api.get('/cart');setItems(data);}catch(e){setError(errorMessage(e));}finally{setLoading(false);}}useEffect(()=>{load();},[]);
  const subtotal=items.reduce((sum,item)=>sum+Number(item.final_price),0);
  async function remove(gameId){await api.delete(`/cart/${gameId}`);await load();await refreshCounts?.();}
  async function checkout(){setError('');try{const {data}=await api.post('/orders/checkout');await refreshCounts?.();navigate(`/orders/${data.order_id}`,{state:{order:data}});}catch(e){setError(errorMessage(e));}}
  if(loading)return <div className="loading-page">Loading your cart…</div>;
  return <section className="content-page"><div className="page-kicker">YOUR SELECTION</div><h1>Shopping cart</h1><p className="page-description">One step closer to your next favorite game.</p>{error&&<div className="inline-error">{error}</div>}
    {!items.length?<div className="empty-state"><ShoppingBag size={30}/><h3>Your cart is empty</h3><p>There are plenty of worlds waiting.</p><Link to="/" className="button-primary">Explore games <ArrowRight size={15}/></Link></div>:<div className="cart-layout"><div className="cart-list">{items.map(item=><article key={item.game_id} className="cart-row"><Link to={`/games/${item.game_id}`} className="cart-cover"><img src={item.cover_image} alt="" onError={e=>e.currentTarget.style.display='none'}/></Link><div className="cart-game"><Link to={`/games/${item.game_id}`}>{item.title}</Link><small>{item.developer_name} · {(item.genres||[]).join(', ')}</small></div><div className="cart-price">{item.discount_percentage>0&&<del>{money(item.price)}</del>}<strong>{money(item.final_price)}</strong></div><button className="icon-button" aria-label="Remove from cart" onClick={()=>remove(item.game_id)}><Trash2 size={16}/></button></article>)}</div><aside className="summary-card"><div className="eyebrow">ORDER SUMMARY</div><div className="summary-line"><span>Games ({items.length})</span><strong>{money(subtotal)}</strong></div><div className="summary-line"><span>Tax</span><strong>Included</strong></div><div className="summary-total"><span>Total</span><strong>{money(subtotal)}</strong></div><button className="button-primary w-full" onClick={checkout}>Complete purchase <ArrowRight size={16}/></button><p className="secure-note"><LockKeyhole size={13}/> Simulated checkout · No payment is collected</p></aside></div>}
  </section>;
}
