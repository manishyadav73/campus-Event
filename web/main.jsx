import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {api} from './api'
import {Login,Editor} from './Forms'
function App(){
 const s=JSON.parse(sessionStorage.getItem('session')),admin=s?.role==='ADMIN'
 const [events,set]=useState(null),[edit,open]=useState(null),[error,fail]=useState('')
 async function refresh(){try{fail('');set(await api('/events'))}catch(e){fail(e.message)}}
 useEffect(()=>{refresh()},[])
 if(location.pathname==='/login'||(location.pathname==='/admin'&&!admin))return <Login done={x=>{sessionStorage.setItem('session',JSON.stringify(x));location.href='/'}}/>
 return <main><h1>Campus Departures</h1>{!s?<a href="/login">Sign in</a>:<button onClick={()=>{sessionStorage.clear();location.reload()}}>Log out</button>}
 {admin&&<button onClick={()=>open({})}>New event</button>}
 {error?<p role="alert">{error}<button onClick={refresh}>Retry</button></p>:!events?'Loading…':!events.length?'No events':events.map(e=><article key={e.id}><h2>{e.title}</h2>{e.description} {admin&&<><button onClick={()=>open(e)}>Edit</button><button onClick={()=>confirm('Delete this event?')&&api('/events/'+e.id,'DELETE').then(refresh).catch(e=>fail(e.message))}>Delete</button></>}</article>)}
 {edit&&<Editor event={edit} saved={refresh} close={()=>open(null)}/>}</main>
}
createRoot(document.querySelector('#root')).render(<App/>)
