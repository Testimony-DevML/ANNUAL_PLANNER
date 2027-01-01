export const $ = (selector, root=document) => root.querySelector(selector);
export const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
export const uid = () => crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const dateISO = date => {const d=new Date(date);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
export const localDate = () => dateISO(new Date());
export const parseDate = s => s ? new Date(`${s}T12:00:00`) : null;
export const shortDate = s => {const d=parseDate(s);return d?d.toLocaleDateString(undefined,{month:'short',day:'numeric'}):'No date'};
export const fullDate = s => {const d=parseDate(s);return d?d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}):''};
export const titleCase = s => s ? s[0].toUpperCase()+s.slice(1) : '';
export function toast(message){const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2400)}
export function modal({title,fields,submitLabel='Save',onSubmit,danger=false}){const root=$('#modal-root');root.innerHTML=`<div class="modal-backdrop"><form class="modal"><div class="modal-header"><h2>${escapeHTML(title)}</h2><button type="button" class="modal-close" aria-label="Close">&#x00D7;</button></div><div class="modal-body">${fields}</div><div class="modal-footer"><button type="button" class="button button-secondary cancel">Cancel</button><button class="button ${danger?'button-danger':'button-primary'}">${escapeHTML(submitLabel)}</button></div></form></div>`;const backdrop=$('.modal-backdrop',root),form=$('.modal',root);$('.modal-close',root).onclick=$('.cancel',root).onclick=()=>root.innerHTML='';backdrop.onclick=e=>{if(e.target===backdrop)root.innerHTML=''};form.onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(form).entries());if(onSubmit(data,form)!==false)root.innerHTML=''};setTimeout(()=>$('input,textarea,select',form)?.focus(),0)}
export const colorSet=['#8FAF91','#F4A261','#E98973','#344E41','#F7DFA5','#A6C49D','#E8CB83','#EBAE79'];



