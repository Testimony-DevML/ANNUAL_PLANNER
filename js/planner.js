import {store,makePlan} from './store.js';
import {uid,modal,escapeHTML,toast,colorSet,$} from './utils.js';
export const componentTypes={checklist:{label:'Checklist',icon:'\u2611',description:'Break a major activity into smaller tasks and tick them off.'},notes:{label:'Notes',icon:'\u25A4',description:'Write down ideas, strategies or additional information.'},dates:{label:'Date & timeframe',icon:'\u25F7',description:'Set the start date, deadline and time range for this plan.'},calendar:{label:'Calendar',icon:'\u25A6',description:'Schedule activities and assign them to specific dates.'},progress:{label:'Progress tracker',icon:'\u25D4',description:'Monitor how much of your plan you have completed.'},radio:{label:'Radio selection',icon:'\u25C9',description:'Create choices where only one answer can be selected.'},multi:{label:'Multiple selection',icon:'\u2637',description:'Create choices where users can select more than one.'},input:{label:'Short response',icon:'\u2301',description:'Add a small custom text input for a quick response.'}};
export function findCategory(id,data=store.get()){return data.categories.find(c=>c.id===id)}
export function findPlan(id,data=store.get()){for(const c of data.categories){const p=c.plans.find(x=>x.id===id);if(p)return{category:c,plan:p}}return null}
export function categoryModal(category=null,onDone=()=>{}) {
  const colors=colorSet.map(color=>`<button type="button" class="color-option ${category?.color===color?'selected':''}" style="background:${color}" data-color="${color}" aria-label="Choose ${color}"></button>`).join('');
  const selectedColor=category?.color||colorSet[0];
  modal({
    title:category?'Edit category':'New category',
    fields:`<div class="modal-field"><label>Category name</label><input name="name" required maxlength="48" value="${escapeHTML(category?.name||'')}" placeholder="e.g. Health & fitness"></div><div class="modal-field"><label>Description <span>(optional)</span></label><textarea name="description" maxlength="160" placeholder="What belongs in this area of your life?">${escapeHTML(category?.description||'')}</textarea></div><div class="modal-field"><label>Colour</label><div class="color-options">${colors}</div><div class="custom-color-row"><label for="custom-category-color">Choose any colour</label><input type="color" id="custom-category-color" value="${selectedColor}"></div><input type="hidden" name="color" value="${selectedColor}"></div>`,
    onSubmit:formData=>{
      const all=store.get();
      if(category){
        const current=findCategory(category.id,all);
        current.name=formData.name.trim();
        current.description=formData.description.trim();
        current.color=formData.color;
      }else all.categories.push({id:uid(),name:formData.name.trim(),description:formData.description.trim(),color:formData.color,plans:[]});
      store.save(all);
      onDone();
      return true;
    }
  });
  const root=$('#modal-root');
  $$('.color-option',root).forEach(button=>button.onclick=()=>{
    $$('.color-option',root).forEach(option=>option.classList.remove('selected'));
    button.classList.add('selected');
    $('input[name=color]',root).value=button.dataset.color;
    $('#custom-category-color',root).value=button.dataset.color;
  });
  $('#custom-category-color',root).oninput=event=>{
    $('input[name=color]',root).value=event.currentTarget.value;
    $$('.color-option',root).forEach(option=>option.classList.remove('selected'));
  };
}
export function deleteCategory(category,onDone){const count=category.plans.length;if(!confirm(`Delete ${category.name}${count?` and its ${count} plan${count===1?'':'s'}`:''}? This cannot be undone.`))return;const data=store.get();data.categories=data.categories.filter(c=>c.id!==category.id);store.save(data);toast('Category deleted');onDone()}
export function planModal(category,plan=null,onDone=()=>{}){modal({title:plan?'Edit plan':'New plan',fields:`<div class="modal-field"><label>Plan title</label><input name="title" required maxlength="90" value="${escapeHTML(plan?.title||'')}" placeholder="What would you like to work toward?"></div><div class="modal-field"><label>Description</label><textarea name="description" maxlength="500" placeholder="A little context for this plan">${escapeHTML(plan?.description||'')}</textarea></div><div class="modal-field"><label>Category</label><select name="categoryId">${store.get().categories.map(c=>`<option value="${c.id}" ${c.id===category.id?'selected':''}>${escapeHTML(c.name)}</option>`).join('')}</select></div><div class="date-fields"><div class="modal-field"><label>Status</label><select name="status">${['not-started','in-progress','completed','on-hold'].map(s=>`<option value="${s}" ${s===(plan?.status||'not-started')?'selected':''}>${s.replace('-',' ')}</option>`).join('')}</select></div><div class="modal-field"><label>Priority</label><select name="priority">${['low','medium','high'].map(s=>`<option ${s===(plan?.priority||'medium')?'selected':''}>${s}</option>`).join('')}</select></div></div><div class="date-fields"><div class="modal-field"><label>Start date</label><input type="date" name="startDate" value="${plan?.startDate||''}"></div><div class="modal-field"><label>Target date</label><input type="date" name="endDate" value="${plan?.endDate||''}"></div></div>`,onSubmit:d=>{const data=store.get();const dest=data.categories.find(c=>c.id===d.categoryId);if(!dest)return false;if(plan){const old=data.categories.find(c=>c.plans.some(p=>p.id===plan.id));old.plans=old.plans.filter(p=>p.id!==plan.id);Object.assign(plan,{title:d.title.trim(),description:d.description.trim(),status:d.status,priority:d.priority,startDate:d.startDate,endDate:d.endDate,categoryId:d.categoryId});dest.plans.push(plan)}else dest.plans.push({...makePlan(d.title.trim(),d.description.trim(),d.categoryId),status:d.status,priority:d.priority,startDate:d.startDate,endDate:d.endDate});store.save(data);onDone(dest.id);return true}})}
export function deletePlan(categoryId,planId,onDone){if(!confirm('Delete this plan and all of its components and scheduled activities?'))return;const data=store.get(),c=findCategory(categoryId,data);c.plans=c.plans.filter(p=>p.id!==planId);store.save(data);toast('Plan deleted');onDone()}
export function addComponent(planId,type,onDone){const data=store.get(),found=findPlan(planId,data);if(!found)return;const defaults={checklist:{items:[]},notes:{text:''},dates:{start:'',end:'',startTime:'',endTime:''},calendar:{activities:[]},progress:{value:0},radio:{question:'',options:[],selected:''},multi:{question:'',options:[],selected:[]},input:{label:'',value:''}};found.plan.components.push({id:uid(),type,title:componentTypes[type].label,...defaults[type]});store.save(data);onDone()}
export function mutatePlan(planId,callback){const data=store.get(),found=findPlan(planId,data);if(!found)return;callback(found.plan,found.category,data);store.save(data)}
export function removeComponent(planId,componentId,onDone){if(!confirm('Remove this component and its contents?'))return;mutatePlan(planId,p=>p.components=p.components.filter(c=>c.id!==componentId));toast('Component removed');onDone()}
export function updatePlanStatus(planId,onDone){const found=findPlan(planId);modal({title:'Update plan',fields:`<div class="modal-field"><label>Status</label><select name="status">${['not-started','in-progress','completed','on-hold'].map(s=>`<option value="${s}" ${s===found.plan.status?'selected':''}>${s.replace('-',' ')}</option>`).join('')}</select></div><div class="modal-field"><label>Priority</label><select name="priority">${['low','medium','high'].map(s=>`<option ${s===found.plan.priority?'selected':''}>${s}</option>`).join('')}</select></div>`,onSubmit:d=>{mutatePlan(planId,p=>Object.assign(p,d));onDone();return true}})}
export {escapeHTML};


