import { useCallback, useEffect, useRef, useState } from 'react';
import type { EngineeringProjectModel } from '@/engineering/engineeringProjectModel';
import {
  createEngineeringProject, deserializeEngineeringModel, EngineeringProjectConflictError,
  listEngineeringProjects, listEngineeringProjectVersions, loadEngineeringProject,
  loadEngineeringProjectVersion, saveEngineeringProject, serializeEngineeringModel,
  type EngineeringProjectSummary, type EngineeringProjectVersion,
} from '@/lib/engineeringProjects';

type SaveState='local'|'saving'|'saved'|'offline'|'conflict'|'error';
type LocalDraft={baseRevision:number; savedAt:number; model:unknown};
export function useEngineeringCloudPersistence(
  project:EngineeringProjectModel,
  onRestore:(model:EngineeringProjectModel)=>void,
){
  const [projectId,setProjectId]=useState<string|null>(null);
  const projectIdRef=useRef<string|null>(projectId);
  projectIdRef.current=projectId;
  const [serverRevision,setServerRevision]=useState(0);
  const [accessLevel,setAccessLevel]=useState<'owner'|'view'|'edit'>('owner');
  const [projects,setProjects]=useState<EngineeringProjectSummary[]>([]);
  const [versions,setVersions]=useState<EngineeringProjectVersion[]>([]);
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
  const refreshVersions=useCallback(async(id?:string)=>{
    const targetId=id??projectIdRef.current;
    if(!targetId){setVersions([]);return;}
    try{setVersions(await listEngineeringProjectVersions(targetId));}
    catch(error){setMessage(error instanceof Error?error.message:'Unable to load version history');}
  },[]);
  useEffect(()=>{void refreshList();},[refreshList]);
  const persist=useCallback(async()=>{
    if(accessLevel==='view'){setStatus('saved');setMessage('این پروژه فقط برای مشاهده به شما تخصیص داده شده است؛ برای ویرایش، دسترسی ویرایش لازم است.');return;}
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
      setProjectId(result.id);setServerRevision(result.revision);revision.current=result.revision;setAccessLevel(result.accessLevel||'owner');
      setStatus('saved');setMessage(`نسخه ${result.revision} در سرور ذخیره شد.`);
      try{localStorage.removeItem(draftKey(result.id));localStorage.removeItem(draftKey(snapshot.id));}
      catch(error){setMessage(error instanceof Error?`ذخیره سرور موفق بود؛ پاک‌سازی پیش‌نویس محلی انجام نشد: ${error.message}`:'ذخیره سرور موفق بود؛ پاک‌سازی پیش‌نویس محلی انجام نشد.');}
      setRecoveryAvailable(false);
      await refreshList();
      await refreshVersions(result.id);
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
  },[accessLevel,projectId,refreshList,refreshVersions,writeLocalDraft]);
  useEffect(()=>{
    if(skipNextAutosave.current){skipNextAutosave.current=false;return;}
    writeLocalDraft(projectId||project.id,project,revision.current);
    if(!projectId||accessLevel==='view'||statusRef.current==='conflict')return;
    const timer=window.setTimeout(()=>{
      queue.current=queue.current.then(()=>persist()).catch(()=>undefined);
    },1200);
    return()=>window.clearTimeout(timer);
  },[accessLevel,project,projectId,persist,writeLocalDraft]);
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
    setProjectId(result.id);setServerRevision(result.revision);revision.current=result.revision;setAccessLevel(result.accessLevel||'owner');
    skipNextAutosave.current=true;
    const key=draftKey(result.id);
    let staleLocalDraft=false,hasLocalDraft=false;
    try{
      const raw=localStorage.getItem(key);
      if(raw){
        hasLocalDraft=true;
        const draft=JSON.parse(raw) as LocalDraft;
        if(draft.baseRevision<result.revision)staleLocalDraft=true;
      }
    }catch{hasLocalDraft=false;}
    setRecoveryAvailable(hasLocalDraft);
    onRestore(result.snapshot.document);
    await refreshVersions(result.id);
    if(staleLocalDraft){setStatus('conflict');setMessage('پیش‌نویس محلی متعلق به نسخه قدیمی‌تر است؛ می‌توانید آن را بازیابی و به‌عنوان پروژه‌ای جداگانه ذخیره کنید.');}
    else{setStatus('saved');setMessage(`پروژه از نسخه ${result.revision} بازیابی شد.`);}
  },[onRestore,refreshVersions]);
  const restoreLocalDraft=useCallback(()=>{
    const localProjectId=projectId||latest.current.id;
    try{
      const raw=localStorage.getItem(draftKey(localProjectId));if(!raw)return;
      const draft=JSON.parse(raw) as LocalDraft;
      onRestore(deserializeEngineeringModel(draft.model));
      if(draft.baseRevision!==revision.current){setStatus('conflict');setMessage('پیش‌نویس محلی بازیابی شد، اما با نسخه سرور تعارض دارد؛ برای حفظ هر دو نسخه، آن را به‌عنوان پروژه‌ای جداگانه ذخیره کنید.');}
      else{setStatus('offline');setMessage('پیش‌نویس محلی بازیابی شد؛ پس از اتصال، ذخیره نسخه‌دار انجام می‌شود.');}
    }catch{setStatus('error');setMessage('پیش‌نویس محلی قابل بازیابی نیست.');}
  },[projectId,onRestore]);
  const restoreVersion=useCallback(async(version:number)=>{
    if(!projectId)throw new Error('Save or load a cloud project first');
    const model=await loadEngineeringProjectVersion(projectId,version);
    skipNextAutosave.current=true;
    onRestore(model);
    setStatus('saved');
    setMessage(`نسخه ${version} بارگذاری شد؛ برای ثبت آن به‌عنوان نسخه جدید، ذخیره را بزنید.`);
  },[projectId,onRestore]);
  const saveRecoveredCopy=useCallback(async()=>{
    const model=latest.current;
    setStatus('saving');
    try{
      const result=await createEngineeringProject(`${model.name} - بازیابی‌شده`,model);
      skipNextAutosave.current=true;
      setProjectId(result.id);setServerRevision(result.revision);revision.current=result.revision;setAccessLevel('owner');
      setStatus('saved');setMessage('نسخه بازیابی‌شده به‌عنوان پروژه مستقل ذخیره شد.');
      try{localStorage.removeItem(draftKey(result.id));localStorage.removeItem(draftKey(model.id));}
      catch(error){setMessage(error instanceof Error?`پروژه ذخیره شد؛ پاک‌سازی پیش‌نویس محلی انجام نشد: ${error.message}`:'پروژه ذخیره شد؛ پاک‌سازی پیش‌نویس محلی انجام نشد.');}
      setRecoveryAvailable(false);
      await refreshList();await refreshVersions(result.id);
    }catch(error){
      setStatus('offline');setMessage(error instanceof Error?error.message:'ذخیره نسخه بازیابی‌شده ناموفق بود.');
    }
  },[refreshList,refreshVersions]);
  return {projectId,serverRevision,accessLevel,projects,versions,status,message,recoveryAvailable,saveNow,load,restoreLocalDraft,restoreVersion,saveRecoveredCopy,refreshList,refreshVersions};
}
