import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Heart, Library, Search } from 'lucide-react';
import { api, errorMessage } from '../api';
import GameCard from '../components/GameCard';

export default function CollectionPage({kind}){const library=kind==='library';const {refreshCounts}=useOutletContext();const [items,setItems]=useState([]);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [search,setSearch]=useState('');
  async function load(){setLoading(true);try{const {data}=await api.get(`/${kind}`,{params:library&&search?{search}:undefined});setItems(data);}catch(e){setError(errorMessage(e));}finally{setLoading(false);}}
  useEffect(()=>{load();},[kind,search]);
  return <section className="content-page"><div className="page-kicker">YOUR COLLECTION</div><h1>{library?'Game library':'Wishlist'}</h1><p className="page-description">{library?'Every adventure you own, all in one place.':'The games you are saving for later.'}</p>{library&&<label className="collection-search"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search your library"/></label>}{error&&<div className="inline-error">{error}</div>}
    {loading?<div className="game-grid">{Array.from({length:4},(_,i)=><div className="skeleton-card" key={i}/>)}</div>:items.length?<div className="game-grid">{items.map(item=><GameCard key={item.game_id} game={item} mode={library?'library':'wishlist'} onChanged={async()=>{await load();await refreshCounts?.();}}/>)}</div>:<div className="empty-state">{library?<Library size={30}/>:<Heart size={30}/>}<h3>{library?'Your library is waiting':'Your wishlist is empty'}</h3><p>{library?'Find a game and add it to your collection.':'Save games you want to come back to.'}</p><Link className="button-primary" to="/">Browse the store</Link></div>}
  </section>;
}
