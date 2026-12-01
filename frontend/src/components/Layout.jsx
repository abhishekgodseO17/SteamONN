import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Gamepad2, Search, ShoppingCart, Heart, Library, UserRound, Menu, X, LogOut, Shield, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api';

export default function Layout() {
  const { user, logout } = useAuth(); const [query, setQuery] = useState(''); const [mobileOpen, setMobileOpen] = useState(false); const [counts, setCounts] = useState({ cart: 0, wishlist: 0 }); const navigate = useNavigate();
  useEffect(() => {
    if (!user) { setCounts({ cart: 0, wishlist: 0 }); return; }
    Promise.all([api.get('/cart'), api.get('/wishlist')]).then(([cart, wishlist]) => setCounts({ cart: cart.data.length, wishlist: wishlist.data.length })).catch(() => {});
  }, [user]);
  function search(event) { event.preventDefault(); navigate(`/?search=${encodeURIComponent(query)}`); setMobileOpen(false); }
  const links = [
    ['Store', '/', Gamepad2], ['Categories', '/?browse=genres', Compass], ['Wishlist', '/wishlist', Heart], ['Library', '/library', Library],
    [user?.role === 'admin' ? 'Admin studio' : 'Administrator login', user?.role === 'admin' ? '/admin' : '/admin/login', Shield],
  ];
  return <div className="app-root launcher-shell">
    <header className="site-header">
      <div className="header-inner">
        <Link to="/" className="brand"><span className="brand-icon"><Gamepad2 size={20} /></span><span>STEAM<span>ONN</span></span></Link>
        <button className="mobile-menu" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation" aria-expanded={mobileOpen}>{mobileOpen ? <X /> : <Menu />}</button>
        <form className="header-search" onSubmit={search}><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search games" aria-label="Search games" /></form>
        <div className="header-actions"><Link to="/cart" className="header-icon" aria-label="Cart"><ShoppingCart size={18} />{counts.cart > 0 && <i>{counts.cart}</i>}</Link>
          {user ? <div className="user-menu"><button className="profile-pill" onClick={(event) => event.currentTarget.nextElementSibling.classList.toggle('hidden')}><span className="avatar">{(user.display_name || user.username).slice(0,1).toUpperCase()}</span><span>{user.display_name || user.username}</span></button><div className="profile-popover hidden"><Link to="/profile"><UserRound size={15} /> Profile</Link>{user.role === 'admin' && <Link to="/admin"><Shield size={15} /> Admin studio</Link>}<button onClick={() => { logout(); navigate('/'); }}><LogOut size={15} /> Sign out</button></div></div> : <Link to="/login" className="sign-in-link">Sign in</Link>}
        </div>
      </div>
    </header>
    <div className="launcher-workspace">
      <aside className={`launcher-sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-label">LIBRARY & STORE</div>
        <nav className="main-nav">
          {links.map(([label, href, Icon]) => <NavLink key={label} to={href} end={href === '/'} onClick={() => setMobileOpen(false)} title={label} aria-label={label} className={({ isActive }) => `nav-link ${isActive ? 'nav-active' : ''}`}>{Icon && <Icon size={17} />}<span>{label}</span>{label === 'Wishlist' && counts.wishlist > 0 && <small>{counts.wishlist}</small>}</NavLink>)}
        </nav>
        <div className="sidebar-bottom"><span className="sidebar-status-dot" /><span>SteamONN Store</span></div>
      </aside>
      <div className="launcher-main">
        <main className="page-content"><Outlet context={{ refreshCounts: async () => { if (!user) return; const [cart, wishlist] = await Promise.all([api.get('/cart'), api.get('/wishlist')]); setCounts({ cart: cart.data.length, wishlist: wishlist.data.length }); } }} /></main>
        <footer className="site-footer"><Link to="/" className="brand"><span className="brand-icon"><Gamepad2 size={17} /></span><span>STEAM<span>ONN</span></span></Link><span>Discover. Play. Collect.</span><span>STUDENT DATABASE PROJECT · 2026</span></footer>
      </div>
    </div>
  </div>;
}
