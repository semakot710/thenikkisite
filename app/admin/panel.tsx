'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ArrowLeft, ArrowRight, ImagePlus, Pencil, Trash2, Save, X, Check, Images, SlidersHorizontal, Type } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import type { Content, Work } from '@/lib/content';
import './admin.css';

const categoryLabels: Record<Work['category'], string> = {back:'Спина',sleeve:'Рукава',chest:'Грудь',legs:'Ноги',detail:'Детали'};

export default function Admin() {
  const [content, setContent] = useState<Content | null>(null), [saved, setSaved] = useState(''), [error, setError] = useState(''), [saving, setSaving] = useState(false);
  const [edit, setEdit] = useState<Work | null>(null), [remove, setRemove] = useState<Work | null>(null), [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null), replaceInput = useRef<HTMLInputElement>(null);
  const dirty = !!content && JSON.stringify(content) !== saved;
  async function load() {try {setError('');const r = await fetch('/api/content?admin=1', {cache:'no-store'});if (!r.ok) throw new Error('Не удалось загрузить содержимое сайта.');const data = await r.json() as Content;setContent(data);setSaved(JSON.stringify(data));} catch(e) {setError((e as Error).message);}}
  useEffect(() => { void load(); }, []);
  useEffect(() => {const handler = (e: BeforeUnloadEvent) => {if (dirty) {e.preventDefault();e.returnValue = '';}};window.addEventListener('beforeunload',handler);return () => window.removeEventListener('beforeunload',handler);},[dirty]);
  function patch(data: Partial<Content>) {setContent(c => c ? {...c,...data} : c);}
  function workPatch(id: string, data: Partial<Work>) {if(content) patch({works:content.works.map(w=>w.id===id?{...w,...data}:w)});}
  function reorder(index: number, delta: number) {if(!content)return;const works=[...content.works];if(index+delta<0||index+delta>=works.length)return;[works[index],works[index+delta]]=[works[index+delta],works[index]];patch({works});}
  async function save() {
    if(!content)return;setSaving(true);setError('');
    try {const r=await fetch('/api/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(content)});const data=await r.json() as Content & {error?:string};if(!r.ok)throw new Error(data.error);setContent(data);setSaved(JSON.stringify(data));const channel=new BroadcastChannel('nikki-content');channel.postMessage('saved');channel.close();toast.success('Изменения сохранены. Сайт обновлён.');}
    catch(e){setError((e as Error).message);toast.error((e as Error).message);}finally{setSaving(false);}
  }
  async function upload(files: FileList | null, replacement=false) {
    if(!files?.length||!content)return;setUploading(true);let added:Work[]=[];
    try {
      for(const file of Array.from(files)) {
        const form=new FormData();form.set('file',file);const r=await fetch('/api/upload',{method:'POST',body:form});const result=await r.json() as {src:string;error?:string};if(!r.ok)throw new Error(`${file.name}: ${result.error}`);
        if(replacement && edit){setEdit({...edit,src:result.src});break;}
        added.push({id:crypto.randomUUID(),src:result.src,titleRu:`Работа ${content.works.length+added.length+1}`,titleEn:`Work ${content.works.length+added.length+1}`,category:'detail',visible:true});
      }
      toast.success(replacement?'Фотография заменена в редакторе.':'Фотографии добавлены. Сохраните изменения, чтобы обновить сайт.');
    } catch(e){toast.error((e as Error).message);} finally {
      if(added.length)setContent(c=>c?{...c,works:[...c.works,...added]}:c);
      setUploading(false);if(fileInput.current)fileInput.current.value='';if(replaceInput.current)replaceInput.current.value='';
    }
  }
  function field(key: keyof Content,label: string,multiline=false) {
    if(!content)return null;
    return <label className="field"><span>{label}</span>{multiline?<textarea value={String(content[key])} onChange={e=>patch({[key]:e.target.value})} rows={5}/>:<input value={String(content[key])} onChange={e=>patch({[key]:e.target.value})}/>}</label>;
  }
  if(!content)return <main className="admin-loading"><span className="wordmark">THE NIKKI</span><p role="status">{error||'Загружаем галерею…'}</p>{error&&<button className="button" onClick={load}>Попробовать ещё раз</button>}</main>;
  return <div className="admin-shell"><Toaster theme="light" position="bottom-right"/>
    <header className="admin-header"><a href="/" target="_blank" className="wordmark">THE NIKKI</a><span>Управление сайтом</span><a className="text-link" href="/" target="_blank">Открыть сайт<ArrowUpRight size={16}/></a></header>
    <main className="admin-main"><div className="admin-title"><div><span className="eyebrow">THE NIKKI / CONTENT STUDIO</span><h1>Твоя галерея.</h1><p>Работы, слова и детали, из которых складывается сайт.</p></div><div className="save-group"><span className={dirty?'unsaved':'saved'}>{dirty?'Есть несохранённые изменения':<><Check size={14}/> Всё сохранено</>}</span><button className="button dark" onClick={save} disabled={!dirty||saving||uploading}>{saving?'Сохраняем…':'Сохранить изменения'}<Save size={16}/></button></div></div>
      {error&&<div className="admin-error" role="alert">{error}</div>}
      <Tabs defaultValue="gallery" className="admin-tabs"><TabsList variant="line"><TabsTrigger value="gallery"><Images size={16}/>Галерея <span className="count">{content.works.length}</span></TabsTrigger><TabsTrigger value="texts"><Type size={16}/>Тексты</TabsTrigger><TabsTrigger value="settings"><SlidersHorizontal size={16}/>Контакты и оформление</TabsTrigger></TabsList>
      <TabsContent value="gallery"><div className="gallery-toolbar"><div><h2>Работы</h2><p>Первые три фотографии формируют первый экран. Порядок меняется стрелками.</p></div><button className="button dark" onClick={()=>fileInput.current?.click()} disabled={uploading}>{uploading?'Загружаем…':'Добавить фотографии'}<ImagePlus size={18}/></button><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={e=>upload(e.target.files)}/></div>
        <div className={`admin-grid tone-${content.tone}`}>{content.works.map((w,i)=><article className={`admin-work ${!w.visible?'hidden-work':''}`} key={w.id}><div className="admin-photo"><img src={w.src} alt={w.titleRu} style={{objectPosition:w.position||'50% 50%'}}/>{i<3&&<span className="cover-label">Первый экран · {i+1}</span>}<button className="edit-overlay" onClick={()=>setEdit({...w})} aria-label={`Редактировать ${w.titleRu}`}><Pencil size={17}/></button></div><div className="admin-work-title"><h3>{w.titleRu}</h3><span>{String(i+1).padStart(2,'0')}</span></div><span className="work-category">{[w.category, ...(w.additionalCategories || [])].map(category => categoryLabels[category]).join(' · ')}</span><div className="admin-work-actions"><div className="reorder"><button className="icon-button" onClick={()=>reorder(i,-1)} disabled={i===0} aria-label={`Переместить ${w.titleRu} раньше`}><ArrowLeft size={16}/></button><button className="icon-button" onClick={()=>reorder(i,1)} disabled={i===content.works.length-1} aria-label={`Переместить ${w.titleRu} позже`}><ArrowRight size={16}/></button></div><label className="visibility"><Switch checked={w.visible} onCheckedChange={v=>workPatch(w.id,{visible:v})} aria-label={`Показывать ${w.titleRu}`}/><span>{w.visible?'На сайте':'Скрыто'}</span></label><button className="icon-button delete" onClick={()=>setRemove(w)} aria-label={`Удалить ${w.titleRu}`}><Trash2 size={16}/></button></div></article>)}</div>
        {!content.works.length&&<div className="admin-empty"><Images size={40}/><h3>Место для твоих работ</h3><p>Добавь первые фотографии в галерею.</p></div>}<p className="file-hint">JPG, PNG или WebP · до 20 МБ на фотографию. Для HEIC сначала сохраните копию в JPG.</p>
      </TabsContent>
      <TabsContent value="texts"><div className="form-intro"><h2>Слова о твоём искусстве</h2><p>Русская и английская версии редактируются отдельно.</p></div><div className="text-columns"><section><h3>Русский / RU</h3>{field('cityRu','Город')}{field('headlineRu','Фраза под фотографиями')}{field('aboutRu','О студии',true)}</section><section><h3>English / EN</h3>{field('cityEn','City')}{field('headlineEn','Headline')}{field('aboutEn','About the studio',true)}</section></div></TabsContent>
      <TabsContent value="settings"><div className="settings-columns"><section><h2>Контакты</h2><p>Эти ссылки используются во всех кнопках записи.</p>{field('telegram','Telegram · https://t.me/…')}{field('whatsapp','WhatsApp · https://wa.me/…')}{field('instagram','Instagram · https://www.instagram.com/…')}</section><section><h2>Общий тон галереи</h2><p>Одинаковая обработка для всех работ. Оригиналы фотографий сохраняются.</p><Select value={content.tone} onValueChange={v=>patch({tone:v as Content['tone']})}><SelectTrigger aria-label="Тон галереи" className="tone-select"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="mono">Чёрно-белый</SelectItem><SelectItem value="muted">Приглушённый цвет</SelectItem><SelectItem value="original">Оригинальные цвета</SelectItem></SelectContent></Select>{content.works[0]&&<div className={`tone-preview tone-${content.tone}`}><img src={content.works[0].src} alt="Предпросмотр тона"/></div>}</section></div></TabsContent>
      </Tabs><div className="admin-footnote">Локальная версия · изменения сохраняются на этом компьютере</div>
    </main>
    <Dialog open={!!edit} onOpenChange={v=>{if(!v)setEdit(null);}}><DialogContent className="edit-modal" showCloseButton={false}>{edit&&<><DialogClose className="modal-close icon-button" aria-label="Закрыть"><X/></DialogClose><DialogTitle>Редактировать работу</DialogTitle><DialogDescription>Подписи отображаются в галерее и при открытии фотографии.</DialogDescription><div className="edit-layout"><div><img className="edit-photo" src={edit.src} alt={edit.titleRu}/><button className="text-link" onClick={()=>replaceInput.current?.click()} disabled={uploading}>{uploading?'Загружаем…':'Заменить фотографию'}<ImagePlus size={16}/></button><input ref={replaceInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={e=>upload(e.target.files,true)}/></div><div><label className="field"><span>Название / RU</span><input value={edit.titleRu} onChange={e=>setEdit({...edit,titleRu:e.target.value})}/></label><label className="field"><span>Title / EN</span><input value={edit.titleEn} onChange={e=>setEdit({...edit,titleEn:e.target.value})}/></label><label className="field"><span>Категория</span><Select value={edit.category} onValueChange={v=>setEdit({...edit,category:v as Work['category'],additionalCategories:edit.additionalCategories?.filter(c=>c!==v)})}><SelectTrigger aria-label="Категория работы"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="back">Спина</SelectItem><SelectItem value="sleeve">Рукава</SelectItem><SelectItem value="chest">Грудь</SelectItem><SelectItem value="legs">Ноги</SelectItem><SelectItem value="detail">Детали</SelectItem></SelectContent></Select></label><fieldset className="additional-categories"><legend>Также показывать в разделах</legend>{(Object.keys(categoryLabels) as Work['category'][]).filter(category=>category!==edit.category).map(category=><label key={category}><input type="checkbox" checked={edit.additionalCategories?.includes(category)||false} onChange={event=>setEdit({...edit,additionalCategories:event.target.checked?[...(edit.additionalCategories||[]),category]:(edit.additionalCategories||[]).filter(c=>c!==category)})}/><span>{categoryLabels[category]}</span></label>)}</fieldset><button className="button dark" disabled={!edit.titleRu.trim()||!edit.titleEn.trim()||uploading} onClick={()=>{workPatch(edit.id,edit);setEdit(null);}}>Применить<Check size={16}/></button></div></div></>}</DialogContent></Dialog>
    <AlertDialog open={!!remove} onOpenChange={v=>{if(!v)setRemove(null);}}><AlertDialogContent><AlertDialogTitle>Убрать работу из галереи?</AlertDialogTitle><AlertDialogDescription>«{remove?.titleRu}» исчезнет с сайта после сохранения изменений.</AlertDialogDescription><AlertDialogFooter><AlertDialogCancel>Отмена</AlertDialogCancel><AlertDialogAction onClick={()=>{patch({works:content.works.filter(w=>w.id!==remove?.id)});setRemove(null);}}>Убрать работу</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>;
}
