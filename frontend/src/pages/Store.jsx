import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { ArrowRight, ChevronDown, Sparkles } from 'lucide-react';
import { api, errorMessage } from '../api';
import GameCard from '../components/GameCard';

export default function Store() {
  const location = useLocation(); const navigate = useNavigate(); const { refreshCounts } = useOutletContext();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const [games, setGames] = useState([]); const [genres, setGenres] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [retryCount, setRetryCount] = useState(0); const [activeSlide, setActiveSlide] = useState(0);
  const [genre, setGenre] = useState(params.get('genre') || ''); const [sort, setSort] = useState(params.get('sort') || 'popular'); const [sale, setSale] = useState(params.get('sale') === 'true'); const [maxPrice, setMaxPrice] = useState('');
  const search = params.get('search') || '';
  useEffect(() => { api.get('/genres').then(({data}) => setGenres(data)).catch(() => {}); }, []);
  useEffect(() => {
    let active = true; setLoading(true); setError('');
    api.get('/games', { params: { search, genre: genre || undefined, sort, sale: sale || undefined, maxPrice: maxPrice || undefined } }).then(({data}) => { if (active) setGames(data); }).catch((e) => { if (active) setError(errorMessage(e)); }).finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [search, genre, sort, sale, maxPrice, retryCount]);
  const featuredGames = games.filter((game) => game.is_featured).slice(0, 3);
  const slides = featuredGames.length ? featuredGames : games.slice(0, 3);
  const featured = slides[activeSlide % (slides.length || 1)] || games[0];
  const setFilter = (nextGenre) => { setGenre(nextGenre); const next = new URLSearchParams(location.search); nextGenre ? next.set('genre',nextGenre) : next.delete('genre'); navigate({ search: next.toString() }, { replace: true }); };
  return <>
    {!search && !genre && !sale && !maxPrice && <section className="store-hero">
      <div className="hero-noise"></div><div className="hero-copy"><div className="eyebrow"><Sparkles size={14} /> THE STEAMONN COLLECTION</div><h1>Discover.<br/><span>Play. Collect.</span></h1><p>Find your next obsession among thousands of adventures.</p><a href="#discover" className="button-primary">Explore the store <ArrowRight size={16}/></a><div className="hero-pips" role="group" aria-label="Featured games">{slides.map((game,index)=><button key={game.game_id} type="button" className={index === activeSlide % slides.length ? 'active' : ''} aria-label={`Show ${game.title}`} aria-pressed={index === activeSlide % slides.length} onClick={()=>setActiveSlide(index)} />)}<span>{String((activeSlide % (slides.length || 1))+1).padStart(2,'0')} / {String(slides.length).padStart(2,'0')}</span></div></div>
      <div className="hero-feature" style={{'--hero-image': `url(${featured?.banner_image || featured?.cover_image || ''})`}}><div className="hero-art-glow"></div><div className="hero-feature-copy" key={featured?.game_id || 'fallback'}><span>FEATURED GAME</span><h2>{featured?.title || 'A new world awaits'}</h2><p>{featured?.description?.slice(0,130) || 'Discover hand-picked adventures from across the SteamONN collection.'}</p>{featured && <div className="hero-feature-actions"><strong>${Number(featured.final_price || 0).toFixed(2)}</strong><a className="button-light" href={`/games/${featured.game_id}`}>View game</a></div>}</div></div>
    </section>}
    <section className="store-section" id="discover">
      <div className="section-top"><div><div className="eyebrow">EXPLORE THE VAULT</div><h2>{search ? `Results for “${search}”` : genre ? `${genre} games` : sale ? 'Special offers' : maxPrice ? `Games under $${maxPrice}` : 'Discover games'}</h2><p className="section-subtitle" aria-live="polite">{loading ? 'Finding your next game…' : `${games.length} ${games.length === 1 ? 'game' : 'games'} in this collection`}</p></div><div className="catalog-controls"><label className="select-wrap"><span>Sort by</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="popular">Popular</option><option value="rating">Top rated</option><option value="newest">New releases</option><option value="price-asc">Price: low to high</option></select><ChevronDown size={14}/></label><label className="select-wrap"><span>Price</span><select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}><option value="">Any price</option><option value="20">Under $20</option><option value="40">Under $40</option><option value="60">Under $60</option></select><ChevronDown size={14}/></label><button className={`filter-toggle ${sale ? 'selected' : ''}`} onClick={() => { setSale(!sale); setGenre(''); }}>On sale</button></div></div>
      {!search && <div className="genre-strip"><button className={!genre ? 'selected' : ''} onClick={() => setFilter('')}>All games</button>{genres.map((item) => <button className={genre === item.genre_name ? 'selected' : ''} key={item.genre_id} onClick={() => setFilter(item.genre_name)}>{item.genre_name}</button>)}</div>}
      {error && <div className="catalog-error" role="alert"><div><strong>The store couldn’t load.</strong><p>{error}</p><small>Check that SteamONN’s API and database are running, then try again.</small></div><button className="button-secondary" onClick={() => setRetryCount((count) => count + 1)}>Try again</button></div>}
      {loading ? <div className="game-grid" aria-label="Loading games" aria-busy="true">{Array.from({length:8},(_,i)=><div className="skeleton-card" key={i}><span/><i/><i/></div>)}</div> : !error && games.length ? <div className="game-grid">{games.map((game) => <GameCard key={game.game_id} game={game} onChanged={refreshCounts}/>)}</div> : !error && <div className="empty-state"><span>◌</span><h3>{search || genre || sale || maxPrice ? 'No matching games' : 'The catalog is empty'}</h3><p>{search || genre || sale || maxPrice ? 'Try a different search or remove some filters.' : 'Games added to the SteamONN catalog will appear here.'}</p>{(search || genre || sale || maxPrice) && <button onClick={() => {setGenre('');setSale(false);setMaxPrice('');navigate('/');}} className="button-secondary">Clear filters</button>}</div>}
    </section>
  </>;
}
