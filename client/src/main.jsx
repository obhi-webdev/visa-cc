import React, {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import './style.css';
import './admin.css';
import BrandingSettings,{BrandLogo} from './BrandingSettings.jsx';

const statuses={submitted:'Request submitted',approved:'Request approved',rejected:'Request rejected'};
const labels={company:'Company Name',registration:'Registration number',tin:'TIN',submittedId:'Submitted ID',basis:'Closer request basis',date:'Date and time',submittedBy:'Submitted by'};
function Header({account,branding,onNavigate,settingsPage=false}){const [remote,setRemote]=useState(null);useEffect(()=>{if(branding)return;const controller=new AbortController();fetch('/api/public/branding',{signal:controller.signal,cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>{if(x&&!controller.signal.aborted)setRemote(x)}).catch(()=>{});return()=>controller.abort()},[!!branding]);const brand=branding||remote;return <header className="portal-header">
 <div className="portal-topbar"><div className="portal-inner"><div className="portal-brand"><div className="brand-line"><i/><i/><i/></div><BrandLogo url={brand?.headerLogoUrl} alt="Computer Corner"/></div><a className="portal-account portal-login-link" href="/admin" aria-label={account ? 'Admin Dashboard' : 'Admin Login'}><span>{account ? 'ADMIN' : 'Admin Login'}</span><svg width="28" height="28" viewBox="0 0 24 24" fill="#20252a" aria-hidden="true"><circle cx="12" cy="12" r="12"/><circle cx="12" cy="8" r="3.5" fill="white"/><ellipse cx="12" cy="17" rx="6" ry="3.4" fill="white"/></svg></a></div></div>
 <nav className="portal-navbar" aria-label="Tracker navigation"><div className="portal-inner"><div className="nav-links"><a href="/">Home page</a><span>Submission of request / Update request</span><a href={account ? "/admin" : "/#requests"} onClick={onNavigate?e=>onNavigate(e,false):undefined}>My requests</a><a href="/admin/edelivery" aria-current={settingsPage?"page":undefined} onClick={onNavigate?e=>onNavigate(e,true):undefined}>eDelivery</a></div><span className="language">ENG <span aria-hidden="true">🌐</span></span></div></nav>
 </header>}
function Field({name,value,onChange,area=false,rows=2,inline=false,placeholder=''}){const props={id:name,value,onChange:e=>onChange(e.target.value),className:inline?'inline-input':undefined,placeholder,autoComplete:'off',maxLength:4000};return <label>{labels[name]}{area?<textarea {...props} rows={rows}/>:<input {...props}/>}</label>}
function Record({record,update}){return <article className="record">{[['Submitted request ID','requestId'],['Visa request ID','visaId'],['First and last name','name']].map(([label,key])=><label key={key}>{label}<input className="inline-input" value={record[key]} maxLength={500} placeholder={key==='name'?'Candidate name':'—'} onChange={e=>update(record.id,key,e.target.value)}/></label>)}<label>Status (internal)<select className={'status-select '+record.status} value={record.status} onChange={e=>update(record.id,'status',e.target.value)}>{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></article>}
function Modal({mode,close,changeMode,data,selected,setSelected,update,remove}){const ref=useRef(null), allRef=useRef(null);const [draft,setDraft]=useState('');
 useEffect(()=>{const dialog=ref.current;dialog.showModal();return ()=>{if(dialog.open)dialog.close();};},[]);
 useEffect(()=>{if(mode==='heading'||mode==='footerNote')setDraft(data[mode]);},[mode,data]);
 useEffect(()=>{if(allRef.current)allRef.current.indeterminate=selected.length>0&&selected.length<data.records.length;},[selected,data.records.length,mode]);
 const editing=mode==='heading'||mode==='footerNote';const title=editing?(mode==='heading'?'Edit Header':'Customize Footer'):mode==='confirm'?'Delete candidate records':'Candidate records';
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current){const r=ref.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}}} aria-labelledby="modal-title"><div className="dialog-top"><h2 id="modal-title">{title}</h2><button className="close" onClick={close} aria-label="Close">×</button></div>
 <p id="modal-description">{editing?'Internal tracker customization.':`${data.records.length} internal records`}</p>
 {mode==='list'&&<><label className="select-all"><input ref={allRef} type="checkbox" disabled={!data.records.length} checked={data.records.length>0&&selected.length===data.records.length} onChange={e=>setSelected(e.target.checked?data.records.map(r=>r.id):[])}/>Select all</label><div className="candidate-list">{data.records.map(r=><label className="candidate-option" key={r.id}><input type="checkbox" checked={selected.includes(r.id)} onChange={e=>setSelected(prev=>e.target.checked?[...prev,r.id]:prev.filter(id=>id!==r.id))}/><div><strong>{r.name||'Unnamed candidate'}</strong><small>Request ID: {r.requestId||'—'} · Visa ID: {r.visaId||'—'}</small></div></label>)}</div><div className="modal-actions"><button className="secondary" onClick={close}>Close</button><button className="danger" disabled={!selected.length} onClick={()=>changeMode('confirm')}>Delete Selected ({selected.length})</button></div></>}
 {mode==='confirm'&&<><div className="confirm-box"><strong>Delete {selected.length} selected internal record(s)?</strong><p>This action cannot be undone.</p><ul>{data.records.filter(r=>selected.includes(r.id)).map(r=><li key={r.id}>{r.name||'Unnamed candidate'}</li>)}</ul></div><div className="modal-actions"><button className="secondary" onClick={()=>changeMode('list')}>Cancel</button><button className="danger" onClick={()=>{remove();close()}}>Yes, delete {selected.length} record(s)</button></div></>}
 {editing&&<><label className="editor-field">{mode==='heading'?'Page title':'Footer text'}{mode==='heading'?<input value={draft} maxLength={4000} onChange={e=>setDraft(e.target.value)}/>:<textarea value={draft} rows={4} maxLength={4000} onChange={e=>setDraft(e.target.value)}/>}</label><div className="modal-actions"><button className="secondary" onClick={close}>Cancel</button><button className="primary" onClick={()=>{update(mode,mode==='heading'?(draft.trim()||'List of requests sent to date'):draft);close()}}>Save changes</button></div></>}
 </dialog>}
function App({account,onLogout}){const [settingsPage,setSettingsPage]=useState(()=>/^\/admin\/(?:edelivery|settings)\/?$/.test(window.location.pathname));
 useEffect(()=>{const handle=()=>{setSettingsPage(/^\/admin\/(?:edelivery|settings)\/?$/.test(window.location.pathname));setMode(null);};window.addEventListener("popstate",handle);return()=>window.removeEventListener("popstate",handle);},[]);
 function goAdminPage(e,settings){if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();const target=settings?"/admin/edelivery":"/admin";if(window.location.pathname!==target)window.history.pushState(null,"",target);setSettingsPage(settings);setMode(null);window.scrollTo(0,0);}
 const [data,setData]=useState(null),[status,setStatus]=useState('Loading…'),[mode,setMode]=useState(null),[selected,setSelected]=useState([]),[error,setError]=useState('');const latest=useRef(null),revision=useRef(0),saved=useRef(null),timer=useRef(null),busy=useRef(false),conflict=useRef(false),alive=useRef(true),opener=useRef(null),needsFocus=useRef(false);
 async function load(){try{const r=await fetch('/api/tracker');if(r.status===401)throw Error('Session expired. Log out and sign in again.');if(!r.ok)throw Error('Could not load server data');const result=await r.json();if(!alive.current)return;latest.current=result.data;saved.current=result.data;revision.current=result.revision;conflict.current=false;setData(result.data);setStatus('✓ All changes saved');setError('');}catch(e){if(alive.current){setStatus('Not connected');setError(e.message);}}}
 useEffect(()=>{alive.current=true;load();return()=>{alive.current=false;clearTimeout(timer.current)}},[]);
 useEffect(()=>{if(data){document.title=(settingsPage?'Branding Settings':data.heading)+' | Internal tracker';if(needsFocus.current){document.querySelector('#records .record:last-child input')?.focus();needsFocus.current=false;}}},[data,settingsPage]);
 useEffect(()=>{function warn(e){if(latest.current!==saved.current){e.preventDefault();e.returnValue='';}}window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[]);
 async function flush(){if(busy.current||conflict.current||!latest.current||latest.current===saved.current)return;busy.current=true;const snapshot=latest.current;let success=false;setStatus('Saving…');try{const r=await fetch('/api/tracker',{method:'PUT',headers:{'Content-Type':'application/json','X-Tracker-Action':'1'},body:JSON.stringify({revision:revision.current,data:snapshot})});const result=await r.json();if(r.status===409){conflict.current=true;throw Error('Another tab changed the server data. Reload to discard this tab’s unsaved edits.');}if(r.status===401)throw Error('Session expired. Unsaved changes are still in this tab.');if(!r.ok)throw Error(result.error||'Save failed');revision.current=result.revision;saved.current=snapshot;success=true;setError('');setStatus(latest.current===snapshot?'✓ All changes saved':'Saving…');}catch(e){setStatus('Unsaved changes');setError(e.message);}finally{busy.current=false;if(success&&latest.current!==saved.current){clearTimeout(timer.current);timer.current=setTimeout(flush,200);}}}
 function change(fn){const next=fn(latest.current);latest.current=next;setData(next);setStatus('Unsaved changes');clearTimeout(timer.current);timer.current=setTimeout(flush,300);}
 const update=(key,value)=>change(d=>({...d,[key]:value}));
 const updateRecord=(id,key,value)=>change(d=>({...d,records:d.records.map(r=>r.id===id?{...r,[key]:value}:r)}));
 function add(){if(data.records.length>=2000)return;needsFocus.current=true;change(d=>({...d,records:[...d.records,{id:crypto.randomUUID(),requestId:'',visaId:'',name:'',status:'submitted'}]}));}
 function open(mode){opener.current=document.activeElement;setSelected([]);setMode(mode)}
 function close(){setMode(null);requestAnimationFrame(()=>opener.current?.focus())}
 async function logout(){if(busy.current||latest.current!==saved.current){if(!window.confirm('There are unsaved changes. Log out and discard them?'))return;}clearTimeout(timer.current);try{await onLogout();}catch(e){setError(e.message);}}
 return <><Header account={account} branding={data} onNavigate={goAdminPage} settingsPage={settingsPage}/>{settingsPage && <div className="admin-toolbar"><div><strong>{settingsPage?"eDelivery":"Admin Dashboard"}</strong><small>{account.email} · Internal records only</small></div><div className="admin-toolbar-actions"><a className="secondary admin-page-link" href="/admin" aria-current={!settingsPage?"page":undefined} onClick={e=>goAdminPage(e,false)}>Dashboard</a><button className="secondary" onClick={logout}>Logout</button></div></div>}<section className="portal-page-title"><h1>{settingsPage?'Branding Settings':data?.heading||'List of requests sent to date'}</h1>{status !== "✓ All changes saved" && <span id="save-state" role="status">{status}</span>}{error&&<div className="error-banner" role="alert">{error} <button className="secondary" onClick={()=>data?(conflict.current?window.location.reload():flush()):load()}>{data?(conflict.current?'Reload':'Retry save'):'Retry connection'}</button></div>}</section>
 {data&&<section hidden={!settingsPage} className="admin-branding-page" aria-label="Website branding"><p className="branding-intro">Manage the header and footer logos for your internal tracker.</p><BrandingSettings data={data} update={update}/><div className="branding-page-actions"><a className="secondary admin-page-link" href="/admin" onClick={e=>goAdminPage(e,false)}>← Back to Dashboard</a><button className="primary" onClick={flush}>Save now</button></div></section>}
 {data&&!settingsPage&&<main className="container" id="requests"><section className="company-grid">{['company','registration','tin'].map(name=><Field key={name} name={name} value={data[name]} onChange={v=>update(name,v)}/>)}<div><label htmlFor="start">New Candidate Record</label><button id="start" className="primary start" disabled={data.records.length>=2000} onClick={add}>Start</button></div></section><section className="summary"><Field name="submittedId" value={data.submittedId} inline onChange={v=>update('submittedId',v)}/><Field name="basis" value={data.basis} inline area rows={4} onChange={v=>update('basis',v)}/><div><span className="field-label">Total number of<br/>individual request</span><strong>{data.records.length}</strong></div><Field name="date" value={data.date} inline onChange={v=>update('date',v)}/><Field name="submittedBy" value={data.submittedBy} inline area onChange={v=>update('submittedBy',v)}/><button className="primary insight" onClick={()=>open('list')}>Insight<br/>into the<br/>request</button></section><section id="records">{data.records.length?data.records.map(record=><Record key={record.id} record={record} update={updateRecord}/>):<p className="empty">No candidate records. Click Start to add one.</p>}</section><div className="manual-save"><button className="secondary" onClick={flush}>Save now</button></div></main>}
 <footer className="site-footer"><div className="top-strip"><button onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>Top of the page ↑</button></div><div className="footer-brand"><BrandLogo url={data?.footerLogoUrl} alt=""/><strong>Computer Corner</strong></div>{data&&!settingsPage&&<div className="container footer-inner"><button className="secondary" onClick={()=>open('footerNote')}>✎ Customize footer</button><p id="footer-note">{data.footerNote}</p><button className="secondary" id="edit-header" onClick={()=>open('heading')}>✎ Edit Header</button></div>}</footer>
 {data&&!settingsPage&&mode&&<Modal mode={mode} close={close} changeMode={setMode} data={data} selected={selected} setSelected={setSelected} update={update} remove={()=>change(d=>({...d,records:d.records.filter(r=>!selected.includes(r.id))}))}/>}
 </>}
function PublicField({label,value,boxed=false}){return <div className="public-field"><span className="field-label">{label}</span><div className={boxed?'public-value public-boxed':'public-value'}>{value||'—'}</div></div>}
function PublicHome(){
 const [data,setData]=useState(null),[error,setError]=useState(false);
 useEffect(()=>{document.title='Computer Corner | Internal Request Tracker';let active=true;let controller;
 async function load(){controller?.abort();controller=new AbortController();try{const r=await fetch('/api/public/summary',{signal:controller.signal,cache:'no-store'});if(!r.ok)throw Error('Unavailable');const result=await r.json();if(active){setData(result);setError(false)}}catch(e){if(active&&e.name!=='AbortError')setError(true)}}
 load();const timer=setInterval(load,10000);return()=>{active=false;clearInterval(timer);controller?.abort()};},[]);
 return <><Header branding={data}/><section className="portal-page-title"><h1>List of requests sent to date</h1></section>
 <main className="container public-readonly" id="requests" aria-label="Read-only internal request records">
 {error?<p role="alert" className="empty">Records are temporarily unavailable. Please refresh.</p>:!data?<p className="empty" role="status">Loading records…</p>:<>
 <section className="company-grid"><PublicField label="Company Name" value={data.company} boxed/><PublicField label="Registration number" value={data.registration} boxed/><PublicField label="TIN" value={data.tin} boxed/><div className="public-field"><span className="field-label">Access</span><strong className="public-readonly-label">Read only</strong></div></section>
 <section className="summary"><PublicField label="Submitted ID" value={data.submittedId}/><PublicField label="Closer request basis" value={data.basis}/><div><span className="field-label">Total number of<br/>individual request</span><strong>{data.total}</strong></div><PublicField label="Date and time" value={data.date}/><PublicField label="Submitted by" value={data.submittedBy}/><div className="public-field"><span className="field-label">Access</span><span className="public-value">View only</span></div></section>
 <section id="records">{data.records.length?data.records.map((r,i)=><article className="record" key={i}><PublicField label="Submitted request ID" value={r.requestId}/><PublicField label="Visa request ID" value={r.visaId}/><PublicField label="Candidate (private name)" value={r.name}/><div><span className="field-label">Status (internal, manually entered)</span><div className={'status-select public-status '+r.status}>{statuses[r.status]}</div></div></article>):<p className="empty">No internal request records available.</p>}</section></>}
 </main><footer className="site-footer public-footer"><div className="top-strip"><button onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>Top of the page ↑</button></div>
<div className="new-footer-layout">

    <div className="footer-brand"><BrandLogo url={data?.footerLogoUrl} alt=""/><strong>Computer Corner</strong></div>

    <div className="footer-right">

        <div className="footer-copyright">
            © {new Date().getFullYear()} Computer Corner.
            All rights reserved.
        </div>

        <details className="footer-privacy">

            <summary>Privacy Policy</summary>

            <div className="privacy-content">
                <h3>Privacy Policy</h3>

                <p>
                    Personal identifiers are masked
                    in the public view. Request
                    statuses are manually maintained.
                </p>
            </div>

        </details>

        <p className="footer-disclosure">
            Independent tracker · Not an official visa portal.
        </p>

    </div>

</div>
</footer></>;
}
function AuthGate(){const [account,setAccount]=useState(null),[checking,setChecking]=useState(true),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[remember,setRemember]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false),[publicView,setPublicView]=useState(false);
 async function check(){setChecking(true);setError('');try{const r=await fetch('/api/auth/me');if(r.ok)setAccount(await r.json());else if(r.status!==401)throw Error('Server unavailable');}catch(e){setError('Could not connect to the server. Retry.');}finally{setChecking(false);}}
 useEffect(()=>{check()},[]);
 async function login(e){e.preventDefault();setBusy(true);setError('');try{const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Tracker-Action':'1'},body:JSON.stringify({email,password,remember})});const result=await r.json();if(!r.ok)throw Error(result.error||'Login failed');setAccount(result);setPassword('');}catch(e){setError(e.message);}finally{setBusy(false);}}
 async function logout(){const r=await fetch('/api/auth/logout',{method:'POST',headers:{'Content-Type':'application/json','X-Tracker-Action':'1'},body:'{}'});if(!r.ok)throw Error('Logout failed. Retry.');setAccount(null);setPassword('');setError('');window.history.replaceState(null,'','/');setPublicView(true);}
 if(publicView)return <PublicHome/>;
 if(account)return <App account={account} onLogout={logout}/>;
 return <><Header/><main className="admin-login"><form onSubmit={login}><div className="login-kicker">PRIVATE WORKSPACE</div><h1>Admin Login</h1><p>Sign in to manage internal candidate records. Not an official visa portal.</p>{error&&<p className="login-error" role="alert">{error}</p>}<label>Email address<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required maxLength={256} value={password} onChange={e=>setPassword(e.target.value)}/></label><label className="remember-login"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/><span>Remember me for 30 days</span></label><button className="primary" disabled={busy||checking} type="submit">{checking?'Checking session…':busy?'Signing in…':'Sign in'}</button>{error&&<button type="button" className="secondary" onClick={check}>Retry connection</button>}<a className="login-back-home" href="/">← Back to Home page</a></form></main></>;
}
createRoot(document.getElementById('root')).render(/^\/admin(?:\/|$)/.test(window.location.pathname)?<AuthGate/>:<PublicHome/>);
