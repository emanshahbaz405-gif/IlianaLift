import { useCallback, useEffect, useRef, useState } from 'react';
import type { EngineeringProjectModel } from '@/engineering/engineeringProjectModel';
import {
  createEngineeringProject, deserializeEngineeringModel, EngineeringProjectConflictError,
  listEngineeringProjects, loadEngineeringProject, saveEngineeringProject,
  serializeEngineeringModel, type EngineeringProjectSummary,
} from '@/lib/engineeringProjects';

type SaveState='local'|'saving'|'saved'|'offline'|'conflict'|'error';
type LocalDraft={baseRevision:number; savedAt:number; model:unknown};
export function useEngineeringCloudPersistence(
  project:EngineeringProjectModel,
  onRestore:(model:EngineeringProjectModel)=>void,
){
  const [projectId,setProjectId]=useState<string|null>(null);
  const [serverRevision,setServerRevision]=useState(0);
  const [projects,setProjects]=useState<EngineeringProjectSummary[]>([]);
  const [status,setStatus]=useState<SaveState>('local');
  const [message,setMessage]=useState('');
  const [recoveryAvailable,setRecoveryAvailable]=useState(false);
  const latest=useRef(project);
  const revision=useRef(0);
  const queue=useRef<Promise<void>>(Promise.resolve());
  const saving=useRef(false);
  const pending=useRef(false);
  const skipNextAutosave=useRef(false);
  const statusRef=useRef(status);
  latest.current=project;
  revision.current=serverRevision;
  statusRef.current=status;
  const draftKey=(id:string)=>`iliana:engineering-draft:v1:${id}`;
  const writeLocalDraft=useCallback((id:string,model:EngineeringProjectModel,baseRevision:number)=>{
    try{
      const draft:LocalDraft={baseRevision,savedAt:Date.now(),model:JSON.parse(serializeEngineeringModel(model))};
      localStorage.setItem(draftKey(id),JSON.stringify(draft));
      setRecoveryAvailable(true);
      return true;
    }catch{return false;}
  },[]);
  const refreshList=useCallback(async()=>{
    try{setProjects(await listEngineeringProjects());}catch(error){setMessage(error instanceof Error?error.message:'Unable to list cloud projects');}
  },[]);
  useEffect(()=>{void refreshList();},[refreshList]);
  const persist=useCallback(async()=>{
    if(saving.current){pending.current=true;return;}
    saving.current=true;
    const snapshot=latest.current;
    const id=projectId;
    setStatus('saving');setMessage('');
    try{
      const result=id
        ? await saveEngineeringProject(id,snapshot.name,snapshot,revision.current)
        : await createEngineeringProject(snapshot.name,snapshot);
      if(!id)skipNextAutosave.current=true;
      setProjectId(result.id);setServerRevision(result.revision);revision.current=result.revision;
      setStatus('saved');setMessage(`نسخه ${result.revision} در سرور ذخیره شد.`);
      try{localStorage.removeItem(draftKey(result.id));localStorage.removeItem(draftKey(snapshot.id));}catch{}
      setRecoveryAvailable(false);
      await refreshList();
    }catch(error){
      if(error instanceof EngineeringProjectConflictError){const saved=writeLocalDraft(id||snapshot.id,snapshot,revision.current);setRecoveryAvailable(saved);setStatus('conflict');setMessage(`تعارض نسخه: نسخه سرور ${error.currentRevision} است. تغییرات محلی ${saved?'نگهداری شد':'قابل نگهداری نبود'}؛ ابتدا نسخه سرور را بررسی کنید.`);}
      else{
        const saved=writeLocalDraft(id||snapshot.id,snapshot,revision.current);
        setStatus('offline');setMessage(saved?'اتصال برقرار نیست؛ پیش‌نویس محلی نگهداری شد.':'ذخیره سرور ناموفق بود و فضای پیش‌نویس محلی نیز در دسترس نیست.');
      }
    }finally{
      saving.current=false;
      if(pending.current){pending.current=false;queue.current=queue.current.then(()=>persist()).catch(()=>undefined);}
    }
  },[projectId,refreshList,writeLocalDraft]);
  useEffect(()=>{
    if(!projectId||statusRef.current==='conflict')return;
    if(skipNextAutosave.current){skipNextAutosave.current=false;return;}
    const timer=window.setTimeout(()=>{
      queue.current=queue.current.then(()=>persist()).catch(()=>undefined);
    },1200);
    return()=>window.clearTimeout(timer);
  },[project.revision,project.name,projectId,persist]);
  useEffect(()=>{
    const retry=()=>{if(status==='offline'){queue.current=queue.current.then(()=>persist()).catch(()=>undefined);}};
    window.addEventListener('online',retry);
    return()=>window.removeEventListener('online',retry);
  },[projectId,status,persist]);
  const saveNow=useCallback(async()=>{
    await queue.current;
    await persist();
  },[persist]);
  const load=useCallback(async(id:string)=>{
    const result=await loadEngineeringProject(id);
    setProjectId(result.id);setServerRevision(result.revision);revision.current=result.revision;
    skipNextAutosave.current=true;
    const key=draftKey(result.id);
    let staleLocalDraft=false;
    try{
      const raw=localStorage.getItem(key);
      if(raw){
        const draft=JSON.parse(raw) as LocalDraft;
        if(draft.baseRevision===result.revision){setRecoveryAvailable(true);}
        else if(draft.baseRevision<result.revision)staleLocalDraft=true;
      }
    }catch{}
    onRestore(result.snapshot.document);
    if(staleLocalDraft){setStatus('conflict');setMessage('یک پیش‌نویس محلی قدیمی‌تر وجود دارد؛ برای جلوگیری از حذف تغییرات، به‌صورت خودکار اعمال نشد.');}
    else{setStatus('saved');setMessage(`پروژه از نسخه ${result.revision} بازیابی شد.`);}
  },[onRestore]);
  const restoreLocalDraft=useCallback(()=>{
    const localProjectId=projectId||latest.current.id;
    try{
      const raw=localStorage.getItem(draftKey(localProjectId));if(!raw)return;
      const draft=JSON.parse(raw) as LocalDraft;
      if(draft.baseRevision!==revision.current){setStatus('conflict');setMessage('پیش‌نویس با نسخه فعلی سرور تعارض دارد و خودکار اعمال نشد.');return;}
      onRestore(deserializeEngineeringModel(draft.model));
      setStatus('offline');setMessage('پیش‌نویس محلی بازیابی شد؛ پس از اتصال، ذخیره نسخه‌دار انجام می‌شود.');
    }catch{setStatus('error');setMessage('پیش‌نویس محلی قابل بازیابی نیست.');}
  },[projectId,onRestore]);
  return {projectId,serverRevision,projects,status,message,recoveryAvailable,saveNow,load,restoreLocalDraft,refreshList};
}
