import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Gamepad2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api';

export default function AuthPage({ mode }) {
  const registering = mode === 'register'; const { login, register } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const demoPassword = import.meta.env.DEV ? import.meta.env.VITE_DEMO_PASSWORD : '';
  const [form,setForm] = useState({username:'',email:'',password:'',display_name:''}); const [error,setError] = useState(''); const [busy,setBusy] = useState(false); const [show,setShow] = useState(false);
  async function submit(event) { event.preventDefault(); setBusy(true);setError(''); try { if(registering) await register(form); else await login({username:form.username,password:form.password}); navigate(location.state?.from || '/', {replace:true}); } catch(e) {setError(errorMessage(e));} finally {setBusy(false);} }
  async function demo(username,password) {setForm({...form,username,password});setBusy(true);setError('');try {await login({username,password});navigate('/',{replace:true});}catch(e){setError(errorMessage(e));}finally{setBusy(false);}}
  return <div className="auth-layout"><div className="auth-art"><div className="auth-planet"></div><div className="auth-arc"></div><div className="auth-art-label">YOUR NEXT ADVENTURE STARTS HERE</div></div><section className="auth-panel"><Link to="/" className="brand auth-logo"><span className="brand-icon"><Gamepad2/></span><span>STEAM<span>ONN</span></span></Link><div className="auth-box"><div className="eyebrow">PLAYER ACCOUNT</div><h1>{registering ? 'Join the vault.' : 'Welcome back.'}</h1><p>{registering ? 'Create an account to build your collection.' : 'Sign in to continue your adventure.'}</p>
    <div className="auth-switch"><Link className={!registering?'active':''} to="/login">Sign in</Link><Link className={registering?'active':''} to="/register">Create account</Link></div>
    {error && <div className="inline-error">{error}</div>}
    <form onSubmit={submit} className="form-stack">
      {registering && <><label>Display name<input required maxLength="60" value={form.display_name} onChange={e=>setForm({...form,display_name:e.target.value})} placeholder="Player name"/></label><label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com"/></label></>}
      <label>Username or email<input required value={form.username} onChange={e=>setForm({...form,username:e.target.value})} placeholder="Your username" autoComplete="username"/></label>
      <label>Password<span className="password-field"><input required minLength={registering?8:1} type={show?'text':'password'} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder={registering?'At least 8 characters':'Your password'} autoComplete={registering?'new-password':'current-password'}/><button type="button" onClick={()=>setShow(!show)} aria-label="Toggle password visibility">{show?<EyeOff size={16}/>:<Eye size={16}/>}</button></span></label>
      <button className="button-primary w-full auth-submit" disabled={busy}>{busy?'Please wait…':registering?'Create account':'Sign in'}</button>
    </form>
    {!registering && demoPassword && <div className="demo-login"><span>QUICK DEMO</span><div><button onClick={()=>demo('gamer',demoPassword)} disabled={busy}>Player account</button><button onClick={()=>demo('admin',demoPassword)} disabled={busy}>Admin account</button></div><small>Local demo accounts</small></div>}
  </div></section></div>;
}
