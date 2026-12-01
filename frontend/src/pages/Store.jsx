import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';
import { api, errorMessage } from '../api';
import GameCard from '../components/GameCard';

export default function Store() {
  const location = useLocation(); const navigate = useNavigate(); const { refreshCounts } = useOutletContext();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [games, setGames] = useState([]); const [genres, setGenres] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [genre, setGenre] = useState(params.get('genre') || ''); const [sort, setSort] = useState(params.get('sort') || 'popular'); const [sale, setSale] = useState(params.get('sale') === 'true'); const [maxPrice, setMaxPrice] = useState('');
  const search = params.get('search') || '';
  useEffect(() => { api.get('/genres').then(({data}) => setGenres(data)).catch(() => {}); }, []);
  useEffect(() => {
    let active = true; setLoading(true); setError('');
    api.get('/games', { params: { search, genre: genre || undefined, sort, sale: sale || undefined, maxPrice: maxPrice || undefined } }).then(({data}) => { if (active) setGames(data); }).catch((e) => { if (active) setError(errorMessage(e)); }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [search, genre, sort, sale, maxPrice]);
  const featured = games.find((game) => game.is_featured) || games[0];
  const setFilter = (nextGenre) => { setGenre(nextGenre); const next = new URLSearchParams(location.search); nextGenre ? next.set('genre',nextGenre) : next.delete('genre'); navigate({ search: next.toString() }, { replace: true }); };
  return <>
    {!search && !genre && !sale && !maxPrice && <section className="store-hero">
      <div className="hero-noise"></div><div className="hero-copy"><div className="eyebrow"><Sparkles size={14} /> THE GAMEVAULT COLLECTION</div><h1>Discover.<br/><span>Play. Collect.</span></h1><p>Find your next obsession among thousands of adventures.</p><a href="#discover" className="button-primary">Explore the store <ArrowRight size={16}/></a><div className="hero-pips"><i></i><i></i><i></i><span>01 / 03</span></div></div>
      <div className="hero-feature" style={{'--hero-image': `url(${featured?.banner_image || featured?.cover_image || ''})`}}><div className="hero-art-glow"></div><div className="hero-feature-copy"><span>FEATURED GAME</span><h2>{featured?.title || 'A new world awaits'}</h2><p>{featured?.description?.slice(0,130) || 'Discover hand-picked adventures from across the GameVault collection.'}</p>{featured && <div className="hero-feature-actions"><strong>${Number(featured.final_price || 0).toFixed(2)}</strong><a className="button-light" href={`/games/${featured.game_id}`}>View game</a></div>}</div></div>
    </section>}
    <section className="store-section" id="discover">
      <div className="section-top"><div><div className="eyebrow">EXPLORE THE VAULT</div><h2>{search ? `Results for “${search}”` : genre ? `${genre} games` : sale ? 'Special offers' : maxPrice ? `Games under $${maxPrice}` : 'Discover games'}</h2><p className="section-subtitle">{games.length} games waiting to be played</p></div><div className="catalog-controls"><label className="select-wrap"><span>Sort by</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="popular">Popular</option><option value="rating">Top rated</option><option value="newest">New releases</option><option value="price-asc">Price: low to high</option></select><ChevronDown size={14}/></label><label className="select-wrap"><span>Price</span><select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}><option value="">Any price</option><option value="20">Under $20</option><option value="40">Under $40</option><option value="60">Under $60</option></select><ChevronDown size={14}/></label><button className={`filter-toggle ${sale ? 'selected' : ''}`} onClick={() => { setSale(!sale); setGenre(''); }}>On sale</button></div></div>
      {!search && <div className="genre-strip"><button className={!genre ? 'selected' : ''} onClick={() => setFilter('')}>All games</button>{genres.map((item) => <button className={genre === item.genre_name ? 'selected' : ''} key={item.genre_id} onClick={() => setFilter(item.genre_name)}>{item.genre_name}</button>)}</div>}
      {error && <div className="inline-error">{error} <button onClick={() => location.reload()}>Retry</button></div>}
      {loading ? <div className="game-grid">{Array.from({length:8},(_,i)=><div className="skeleton-card" key={i}/>)}</div> : games.length ? <div className="game-grid">{games.map((game) => <GameCard key={game.game_id} game={game} onChanged={refreshCounts}/>)}</div> : <div className="empty-state"><span>◌</span><h3>No games found</h3><p>Try another title or clear your filters.</p><button onClick={() => {setGenre('');setSale(false);setMaxPrice('');navigate('/');}} className="button-secondary">Clear filters</button></div>}
    </section>
  </>;
}
