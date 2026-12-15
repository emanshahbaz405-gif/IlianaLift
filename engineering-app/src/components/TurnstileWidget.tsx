import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: { sitekey:string; action:string; theme?:'light'|'dark'|'auto'; callback:(token:string)=>void; 'expired-callback'?:()=>void; 'error-callback'?:()=>void }) => string;
      remove: (widgetId:string) => void;
    };
  }
}
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined;
export function TurnstileWidget({action,onVerify}:{action:'signup'|'partner_signup';onVerify:(token:string)=>void}) {
 const host=useRef<HTMLDivElement>(null);
 const widget=useRef<string|null>(null);
 useEffect(()=>{
  if(!SITE_KEY||!host.current)return;
  let cancelled=false;
  const render=()=>{
   if(cancelled||!host.current||!window.turnstile||widget.current)return;
   widget.current=window.turnstile.render(host.current,{sitekey:SITE_KEY,action,theme:'light',callback:onVerify,'expired-callback':()=>onVerify(''),'error-callback':()=>onVerify('')});
  };
  if(window.turnstile)render();
  else {
   let script=document.querySelector<HTMLScriptElement>('script[data-iliana-turnstile]');
   if(!script){script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;script.defer=true;script.dataset.ilianaTurnstile='true';document.head.appendChild(script);}
   script.addEventListener('load',render);
  }
  return ()=>{cancelled=true;if(widget.current&&window.turnstile){window.turnstile.remove(widget.current);widget.current=null;}};
 },[action,onVerify]);
 if(!SITE_KEY)return <p className="text-xs text-amber-700">Human verification is not configured.</p>;
 return <div ref={host} className="min-h-16" />;
}
