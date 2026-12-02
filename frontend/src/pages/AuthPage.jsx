import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Gamepad2, Eye, EyeOff, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api';

export default function AuthPage({ mode }) {
  const registering = mode === 'register'; const adminMode = mode === 'admin'; const { login, adminLogin, register } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const demoPassword = import.meta.env.DEV ? import.meta.env.VITE_DEMO_PASSWORD : '';
  const [form,setForm] = useState({username:'',email:'',password:'',display_name:''}); const [error,setError] = useState(''); const [busy,setBusy] = useState(false); const [show,setShow] = useState(false);
  async function submit(event) { event.preventDefault(); setBusy(true);setError(''); try { if(registering) await register(form); else if(adminMode) await adminLogin({username:form.username,password:form.password}); else await login({username:form.username,password:form.password}); navigate(adminMode ? '/admin' : location.state?.from || '/', {replace:true}); } catch(e) {setError(errorMessage(e));} finally {setBusy(false);} }
  async function demo(username,password) {setForm({...form,username,password});setBusy(true);setError('');try {await login({username,password});navigate('/',{replace:true});}catch(e){setError(errorMessage(e));}finally{setBusy(false);}}
  const authContent = <>
    {adminMode ? <div className="auth-switch"><Link to="/login">Sign in as a player</Link></div> : <div className="auth-switch"><Link className={!registering?'active':''} to="/login">Sign in</Link><Link className={registering?'active':''} to="/register">Create account</Link></div>}
    {error && <div className="inline-error">{error}</div>}
    <form onSubmit={submit} className="form-stack">
      {registering && <><label>Display name<input required maxLength="60" value={form.display_name} onChange={e=>setForm({...form,display_name:e.target.value})} placeholder="Player name"/></label><label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label></>}
      <label>{adminMode ? 'Administrator username or email' : 'Username or email'}<input required value={form.username} onChange={e=>setForm({...form,username:e.target.value})} placeholder={adminMode ? 'Administrator username' : 'Your username'} autoComplete="username"/></label>
      <label>Password<span className="password-field"><input required minLength={registering?8:1} type={show?'text':'password'} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder={registering?'At least 8 characters':'Your password'} autoComplete={registering?'new-password':'current-password'}/><button type="button" onClick={()=>setShow(!show)} aria-label="Toggle password visibility">{show?<EyeOff size={16}/>:<Eye size={16}/>}</button></span></label>
      <button className="button-primary w-full auth-submit" disabled={busy}>{busy?'Please wait…':registering?'Create account':adminMode?'Administrator sign in':'Sign in'}</button>
    </form>
    {!registering && !adminMode && demoPassword && <div className="demo-login"><span>QUICK DEMO</span><div><button onClick={()=>demo('gamer',demoPassword)} disabled={busy}>Player account</button><button onClick={()=>demo('admin',demoPassword)} disabled={busy}>Admin account</button></div><small>Local demo accounts</small></div>}
  </>;
  return <div className={`auth-layout ${!registering && !adminMode ? 'auth-layout-minimal' : ''}`}><div className="auth-art"><div className="auth-planet"></div><div className="auth-arc"></div><div className="auth-art-label">{adminMode ? 'SECURE CATALOG MANAGEMENT' : 'YOUR NEXT ADVENTURE STARTS HERE'}</div></div><section className={`auth-panel ${!registering && !adminMode ? 'auth-panel-login' : ''}`}><Link to="/" className="brand auth-logo"><span className="brand-icon"><Gamepad2/></span><span>STEAM<span>ONN</span></span></Link><div className="auth-box"><div className="eyebrow">{adminMode ? 'ADMINISTRATOR ACCESS' : 'PLAYER ACCOUNT'}</div><h1>{registering ? 'Join the vault.' : adminMode ? 'Admin sign in.' : 'Welcome back.'}</h1><p>{registering ? 'Create an account to build your collection.' : adminMode ? 'Sign in with an administrator account to manage the store.' : 'Sign in to continue your adventure.'}</p>
    {!registering && !adminMode ? <div className="auth-login-columns"><div className="auth-login-main">{authContent}</div><aside className="admin-access-card"><span className="admin-access-icon"><ShieldCheck size={20}/></span><div><strong>Administrator?</strong><p>Manage games, players, and store activity.</p></div><Link to="/admin/login" className="admin-access-button">Administrator access <ArrowRight size={14}/></Link></aside></div> : authContent}
  </div></section></div>;
}
