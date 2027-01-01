import {store} from './store.js';
import { $, $$,uid,escapeHTML,dateISO,shortDate,fullDate,localDate,modal,toast } from './utils.js';
import {componentTypes,categoryModal,deleteCategory,planModal,deletePlan,addComponent,mutatePlan,removeComponent,findCategory,findPlan,updatePlanStatus} from './planner.js';
import {calendarMonthHTML,dayEventsHTML,getEvents,eventsForDate,dueEvents,allActivities,completion,notificationItems} from './calendar.js';
import {metrics,categoryStats,monthlyActivity} from './dashboard.js';
let view='home',categoryId=null,planId=null,calendarDate=localDate(),monthCursor=new Date(),settingsTab='general',charts=[];
const data=()=>store.get();
function save(d=data()){store.save(d)}
function categoryName(id){return findCategory(id)?.name||'Uncategorised'}
function categoryColor(id){return findCategory(id)?.color||'#8eb38a'}
function pageTitle(){return view==='detail'?(findPlan(planId)?.plan.title||'Plan details'):({home:'Overview',calendar:'Calendar','categories':'My categories',dashboard:'Dashboard',settings:'Settings','category-plans':categoryName(categoryId)})[view]||'Overview'}
function render(){document.body.classList.toggle('dark',data().preferences.theme==='dark');$('#sidebar-year').textContent=new Date().getFullYear();$('#top-date').textContent=new Date().toLocaleDateString(undefined,{month:'short',day:'numeric'});$('#breadcrumb-current').textContent=pageTitle();$$('.nav-item[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view||(view==='category-plans'&&b.dataset.view==='categories')));renderSidebar();$('#app-content').innerHTML=view==='home'?homeHTML():view==='categories'?categoriesHTML():view==='category-plans'?plansHTML():view==='detail'?detailHTML():view==='calendar'?calendarHTML():view==='dashboard'?dashboardHTML():settingsHTML();bind();renderNotificationCount()}
function renderSidebar(){const cats=data().categories;$('#sidebar-categories').innerHTML=cats.map(c=>`<button class="sidebar-category" data-sidebar-category="${c.id}"><i class="cat-dot" style="background:${c.color}"></i>${escapeHTML(c.name)}</button>`).join('')||'<div class="empty-state">Add your first category</div>';$$('[data-sidebar-category]').forEach(b=>b.onclick=()=>{openCategory(b.dataset.sidebarCategory);$('#sidebar').classList.remove('open')})}
function heading(eyebrow,title,sub,button=''){return`<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${button}</div>`}
function stat(label,value,foot){const symbols={"Major plans":"&#x25EB;",Completed:"&#x2713;","In progress":"&#x2197;","Upcoming / overdue":"&#x25F7;","Overall completion":"&#x25D4;","Plans in progress":"&#x2197;","Past target date":"!"};return`<div class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-symbol">${symbols[label]||""}</span></div><div class="stat-value">${value}</div><div class="stat-foot">${foot}</div></div>`}
function homeHTML(){const d=data(),m=metrics(d),today=localDate(),events=dueEvents(d,7),todayEvents=eventsForDate(today),activities=allActivities(d),items=[...d.categories.flatMap(c=>c.plans.filter(p=>p.endDate).map(p=>({title:p.title,date:p.endDate,category:c,plan:p,done:p.status==='completed',kind:'Plan deadline'}))),...activities.filter(a=>a.due).map(a=>({title:a.title,date:a.due,category:a.category,plan:a.plan,done:a.done,kind:'Task'}))].filter(x=>x.date>=today||!x.done).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);return`${heading('YOUR YEAR, AT A GLANCE',`A year with intention.`,`A steady look at what you are working toward in ${new Date().getFullYear()}.`,`<button class="button button-primary" data-new-plan>+ New plan</button>`)}<section class="stats-grid">${stat('Major plans',m.planCount,'Across your categories','&#x25EB;')}${stat('Completed',m.done,`${m.percent}% overall completion`,'')}${stat('In progress',m.active,'Plans you are working on','&#x2197;')}${stat('Upcoming / overdue',`${m.upcoming} / ${m.overdue}`,m.overdue?`<em>${m.overdue} need attention</em>`:'Deadlines are in view','')}</section><div class="overview-grid"><section class="panel agenda-panel"><div class="panel-header"><div><div class="panel-title">Coming up</div><div class="panel-subtitle">The next steps on your calendar</div></div><button class="link-button" data-view="calendar">Full calendar &#x2192;</button></div>${items.length?`<div class="activity-list">${items.map(a=>`<div class="activity-row"><div class="date-tile"><strong>${new Date(`${a.date}T12:00:00`).getDate()}</strong><small>${new Date(`${a.date}T12:00:00`).toLocaleDateString(undefined,{month:'short'})}</small></div><div><div class="activity-name">${escapeHTML(a.title)}</div><div class="activity-meta"><i class="cat-dot" style="display:inline-block;background:${a.category.color};vertical-align:middle"></i> ${escapeHTML(a.category.name)}  ${a.kind}</div></div><span class="activity-state ${a.done?'done':a.date<today?'overdue':''}">${a.done?'Done':a.date<today?'Overdue':a.date===today?'Today':'Upcoming'}</span></div>`).join('')}</div>`:'<div class="empty-state"><strong>Your year is open</strong>Add a plan and give it a date to see what is coming up here.<br><button class="button button-secondary" data-new-plan style="margin-top:12px">Create a plan</button></div>'}</section><div class="right-stack"><section class="panel day-panel"><div class="panel-header"><div><div class="panel-title">Your month</div><div class="panel-subtitle">Choose a day to see what is planned</div></div><button class="link-button" data-view="calendar">Open &#x2192;</button></div><div class="day-selector">${miniCalendarHTML()}</div><div id="selected-day-items">${miniDayItems(calendarDate)}</div></section><section class="panel"><div class="panel-header"><div><div class="panel-title">Your categories</div><div class="panel-subtitle">A balanced year starts with a few areas</div></div><button class="link-button" data-view="categories">Manage &#x2192;</button></div><div class="category-preview">${d.categories.length?d.categories.slice(0,5).map(c=>`<div class="category-preview-row"><span class="category-label"><i class="cat-dot" style="background:${c.color}"></i>${escapeHTML(c.name)}</span><span class="category-count">${c.plans.length} plans</span></div>`).join(''):'<div class="empty-state">Add categories that reflect your life.</div>'}</div></section></div></div>`}
function miniCalendarHTML(){const selected=new Date(`${calendarDate}T12:00:00`),first=new Date(selected.getFullYear(),selected.getMonth(),1),start=new Date(selected.getFullYear(),selected.getMonth(),1-first.getDay()),today=localDate(),events=getEvents();let s=`<div class="mini-week">${['S','M','T','W','T','F','S'].map(x=>`<div class="mini-week-head">${x}</div>`).join('')}`;for(let i=0;i<35;i++){const d=new Date(start);d.setDate(start.getDate()+i);if(d.getMonth()!==first.getMonth()&&i>27)break;const key=dateISO(d);s+=`<button class="mini-day ${key===today?'today':''} ${key===calendarDate?'selected':''} ${events.some(e=>e.date===key)?'has-event':''}" data-mini-day="${key}">${d.getDate()}</button>`}return s+'</div>'}
function miniDayItems(date){const ev=eventsForDate(date);return`<div class="day-selection-title" style="padding:0 16px 6px">${fullDate(date)}</div>${ev.length?ev.slice(0,2).map(e=>`<div class="day-event" style="border-color:${e.category.color}">${escapeHTML(e.title)}<small>${escapeHTML(e.category.name)}  ${e.type}</small></div>`).join(''):'<div class="day-event">Nothing scheduled for this day.<small>Choose another date or add an activity to a plan.</small></div>'}`}
function categoriesHTML(){const cats=data().categories;return`${heading('BUILD YOUR YEAR',`My categories.`,`${cats.length} areas to organise your year.`,`<button class="button button-primary" data-new-category>+ Add category</button>`)}${cats.length?`<div class="category-grid">${cats.map(c=>`<article class="panel category-card"><div class="category-card-top"><div><div class="category-card-title"><i class="category-dot-large" style="background:${c.color}"></i>${escapeHTML(c.name)}</div><div class="category-card-description">${escapeHTML(c.description)||'A space for plans that matter to you.'}</div></div><div class="card-actions"><button class="icon-button" data-edit-category="${c.id}" aria-label="Edit category">&#x270E;</button><button class="icon-button" data-delete-category="${c.id}" aria-label="Delete category">&#x00D7;</button></div></div><div class="category-card-stats"><span><strong>${c.plans.length}</strong> plans</span><span><strong>${c.plans.filter(p=>p.status==='completed').length}</strong> completed</span></div><button class="button button-secondary category-open" data-open-category="${c.id}">Open category &#x2192;</button></article>`).join('')}</div>`:'<section class="panel empty-state"><strong>No categories yet</strong>Create a category to organise the different areas of your year.<br><button class="button button-primary" data-new-category style="margin-top:13px">Add a category</button></section>'}`}
function plansHTML(){const c=findCategory(categoryId);if(!c){view='categories';return categoriesHTML()}return`${heading(`<i class="cat-dot" style="background:${c.color}"></i> CATEGORY`,`<span>${escapeHTML(c.name)}</span>`,escapeHTML(c.description),`<button class="button button-primary" data-new-plan>+ New plan</button>`)}<div class="plans-toolbar"><input id="plan-search" class="search-input" placeholder="Search plans"><span class="pill">${c.plans.length} plans</span><button class="button button-secondary" data-edit-category="${c.id}">Edit category</button></div><div id="plan-list" class="plan-list">${planCards(c)}</div>`}
function planCards(c,query=''){const plans=c.plans.filter(p=>p.title.toLowerCase().includes(query.toLowerCase()));return plans.length?plans.map(p=>`<article class="panel plan-card" data-plan-card="${p.id}"><div><div class="plan-title">${escapeHTML(p.title)}</div><div class="plan-description">${escapeHTML(p.description)||'Open this plan to add steps, dates and notes.'}</div><div class="plan-foot"><span class="pill ${p.priority==='high'?'priority-high':''}">${p.priority} priority</span><span class="pill ${p.status==='completed'?'status-done':''}">${p.status.replace('-',' ')}</span>${p.endDate?`<span class="plan-progress-text">Target ${shortDate(p.endDate)}</span>`:''}</div><div class="progress-line"><span style="width:${completion(p)}%"></span></div><div class="plan-progress-text">${completion(p)}% complete</div></div><div class="card-actions"><button class="icon-button" data-edit-plan="${p.id}" aria-label="Edit plan">&#x270E;</button><button class="icon-button" data-delete-plan="${p.id}" aria-label="Delete plan">&#x00D7;</button></div></article>`).join(''):'<div class="panel empty-state"><strong>No plans here yet</strong>Create a plan to start breaking your goals into practical steps.</div>'}
function detailHTML(){const found=findPlan(planId);if(!found){view='category-plans';return plansHTML()}const{plan:p,category:c}=found;const components=p.components.map(x=>componentHTML(p,x)).join('');return`<button class="detail-back" data-back-category="${c.id}">&#x2190; Back to ${escapeHTML(c.name)}</button><div class="detail-heading"><div><div class="eyebrow"><i class="cat-dot" style="background:${c.color}"></i> ${escapeHTML(c.name)}</div><h1>${escapeHTML(p.title)}</h1><div class="detail-meta"><span class="pill ${p.status==='completed'?'status-done':''}">${p.status.replace('-',' ')}</span><span class="pill ${p.priority==='high'?'priority-high':''}">${p.priority} priority</span>${p.endDate?`<span class="pill">Due ${shortDate(p.endDate)}</span>`:''}</div></div><div class="card-actions"><button class="button button-secondary" data-edit-plan="${p.id}">Edit plan</button><button class="button button-secondary" data-plan-status="${p.id}">Status</button><button class="icon-button" data-delete-plan="${p.id}" aria-label="Delete plan">&#x00D7;</button></div></div>${p.description?`<p style="font-size:11px;line-height:1.6;color:#737e73;max-width:720px;margin:0 0 19px">${escapeHTML(p.description)}</p>`:''}<div class="component-grid">${components||`<div class="panel empty-state" style="grid-column:1/-1"><strong>This plan is ready to take shape</strong>Choose components below to add checklists, notes, dates and more.</div>`}<section class="panel component-card wide"><div class="component-heading"><div><h3>&#x002B; Add a component</h3><div class="component-caption">Choose the building blocks that fit this plan. You can add more than one of each.</div></div></div><div class="add-component-grid">${Object.entries(componentTypes).map(([type,x])=>`<button class="add-component" data-add-component="${type}" title="${x.description}"><strong>${x.label}</strong><small>${x.description}</small></button>`).join('')}</div></section></div>`}
function componentHTML(plan,comp){const remove=`<div class="component-controls"><button class="component-control" data-remove-component="${comp.id}" aria-label="Remove ${escapeHTML(comp.title)}">&#x00D7;</button></div>`;let body='';if(comp.type==='checklist'){const items=comp.items||[];body=`${items.map(t=>`<div class="checklist-row"><input type="checkbox" data-task-toggle="${t.id}" ${t.done?'checked':''}><span class="${t.done?'task-done':''}">${escapeHTML(t.text)}</span>${t.due?`<small style="margin-left:auto;color:#929990">${shortDate(t.due)}</small>`:''}<button class="task-edit" data-edit-task="${t.id}">Edit</button><button class="task-edit" data-delete-task="${t.id}" aria-label="Delete task">&#x00D7;</button></div>`).join('')}<form class="component-add-row" data-add-task="${comp.id}"><input class="inline-input" name="text" required placeholder="Add a small step"><input class="inline-input" name="due" type="date" style="max-width:130px"><button class="button button-secondary">Add</button></form><div class="component-caption">${items.filter(t=>t.done).length} of ${items.length} complete</div>`}
else if(comp.type==='notes')body=`<textarea class="notes-area" data-notes="${comp.id}" placeholder="Add thoughts, strategies or details for this plan">${escapeHTML(comp.text||'')}</textarea><div class="component-caption">Notes save automatically.</div>`;
else if(comp.type==='dates')body=`<div class="date-fields"><div class="field"><label>Start date</label><input type="date" data-date-field="start" data-component="${comp.id}" value="${comp.start||''}"></div><div class="field"><label>End date</label><input type="date" data-date-field="end" data-component="${comp.id}" value="${comp.end||''}"></div><div class="field"><label>Start time (optional)</label><input type="time" data-date-field="startTime" data-component="${comp.id}" value="${comp.startTime||''}"></div><div class="field"><label>End time (optional)</label><input type="time" data-date-field="endTime" data-component="${comp.id}" value="${comp.endTime||''}"></div></div>`;
else if(comp.type==='calendar')body=`${(comp.activities||[]).map(a=>`<div class="schedule-row"><input type="date" data-activity-date="${a.id}" value="${a.date||''}"><input data-activity-title="${a.id}" value="${escapeHTML(a.title)}" aria-label="Activity title"><input type="time" data-activity-time="${a.id}" value="${a.time||''}"><button class="component-control" data-delete-activity="${a.id}" aria-label="Remove activity">&#x00D7;</button></div>`).join('')}<form class="schedule-form" data-add-activity="${comp.id}"><input type="date" name="date" required><input name="title" required placeholder="Activity"><input type="time" name="time"><button class="button button-secondary">Add</button></form><div class="component-caption">Activities appear in the main calendar and upcoming list.</div>`;
else if(comp.type==='progress')body=`<div class="progress-input-row"><input type="range" min="0" max="100" value="${comp.value||0}" data-progress="${comp.id}"><span class="progress-number" data-progress-value="${comp.id}">${comp.value||0}%</span></div><div class="progress-line"><span style="width:${comp.value||0}%"></span></div>`;
else if(comp.type==='radio'||comp.type==='multi'){const isRadio=comp.type==='radio';body=`<input class="inline-input" style="width:100%;margin-bottom:8px" data-question="${comp.id}" value="${escapeHTML(comp.question||'')}" placeholder="${isRadio?'Write your question':'What are you choosing between?'}"><div class="choice-list">${(comp.options||[]).map((o,i)=>`<label class="choice-option"><input type="${isRadio?'radio':'checkbox'}" name="choice-${comp.id}" data-choice="${comp.id}" data-index="${i}" ${isRadio?((comp.selected===o)?'checked':''):((comp.selected||[]).includes(o)?'checked':'')}><span>${escapeHTML(o)}</span><button type="button" class="task-edit" data-delete-option="${comp.id}" data-index="${i}" aria-label="Remove option">&#x00D7;</button></label>`).join('')}</div><form class="choice-form" data-add-option="${comp.id}"><input class="inline-input" name="option" required placeholder="Add an option"><button class="button button-secondary">Add option</button></form>`}
else body=`<div class="field"><label>Short response label</label><input data-input-label="${comp.id}" value="${escapeHTML(comp.label||'')}" placeholder="e.g. Person to contact"></div><div class="field" style="margin-top:10px"><label>${escapeHTML(comp.label||'Your response')}</label><input data-input-value="${comp.id}" value="${escapeHTML(comp.value||'')}" placeholder="Write a short response"></div>`;
return`<section class="panel component-card ${['calendar','notes'].includes(comp.type)?'wide':''}"><div class="component-heading"><h3 title="${componentTypes[comp.type].description}"><span>${componentTypes[comp.type].icon}</span>${escapeHTML(comp.title||componentTypes[comp.type].label)}</h3>${remove}</div>${body}</section>`}
function calendarHTML(){return`${heading('YOUR YEAR IN VIEW','Calendar.','Dates from your plans and scheduled activities, all in one place.')}<div class="calendar-layout"><section class="panel calendar-panel">${calendarMonthHTML(monthCursor.getFullYear(),monthCursor.getMonth(),calendarDate)}</section><section class="panel calendar-side"><h3>Selected day</h3><div class="calendar-side-date">${fullDate(calendarDate)}</div><div id="calendar-day-events">${dayEventsHTML(calendarDate)}</div></section></div>`}
function dashboardHTML(){const d=data(),m=metrics(d),stats=categoryStats(d);charts.forEach(c=>c.destroy());charts=[];const cards=`<div class="dashboard-top">${stat('Overall completion',`${m.percent}%`,`${m.done} complete of ${m.total} activities`,'')}${stat('Plans in progress',m.active,'Currently active','&#x2197;')}${stat('Past target date',m.overdue,m.overdue?'Review these deadlines':'No overdue dates','!')}</div>`;setTimeout(()=>drawCharts(d,stats),0);return`${heading('A CLEARER PICTURE','Dashboard.','Progress measured from your own plans and completed steps.')}${cards}<div class="dashboard-grid"><section class="panel chart-panel"><h3>Progress by category</h3><p>Completed activities as a share of each category</p><div class="chart-box"><canvas id="category-chart"></canvas></div></section><section class="panel chart-panel"><h3>Completed and open</h3><p>${m.total} total plans and checklist items</p><div class="chart-box"><canvas id="completion-chart"></canvas></div></section><section class="panel chart-panel" style="grid-column:1/-1"><h3>Year in motion</h3><p>Completed work and plans created by month</p><div class="chart-box"><canvas id="monthly-chart"></canvas></div></section><section class="panel chart-panel" style="grid-column:1/-1"><h3>Category summary</h3><p>Counts are based on your saved plans and checklist items.</p>${stats.length?stats.map(s=>`<div class="category-preview-row"><span class="category-label"><i class="cat-dot" style="background:${s.category.color}"></i>${escapeHTML(s.category.name)}</span><span class="category-count">${s.done} / ${s.total} complete (${s.percent}%)</span></div>`).join(''):'<div class="empty-state">Create a plan to start building your data.</div>'}</section></div>`}
function drawCharts(d,stats){
  if(view!=='dashboard'||!window.Chart)return;
  const dark=document.body.classList.contains('dark');
  const palette=dark?{
    text:'#F6F0E4',muted:'#B5C0B5',grid:'#405045',open:'#405045',complete:'#A6C49D',peach:'#EBAE79',coral:'#E9A093'
  }:{
    text:'#344E41',muted:'#758078',grid:'#E9E4D9',open:'#F2EDE2',complete:'#8FAF91',peach:'#F4A261',coral:'#E98973'
  };
  const common={responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:palette.text,boxWidth:10,font:{size:12}}},tooltip:{backgroundColor:dark?'#202B25':'#344E41',titleColor:'#FFFFFF',bodyColor:'#FFFFFF'} }};
  const category=$('#category-chart');
  if(category)charts.push(new Chart(category,{
    type:'bar',
    data:{labels:stats.map(item=>item.category.name),datasets:[
      {label:'Complete',data:stats.map(item=>item.done),backgroundColor:stats.map(item=>item.category.color),borderRadius:3},
      {label:'Open',data:stats.map(item=>Math.max(0,item.total-item.done)),backgroundColor:palette.open,borderRadius:3}
    ]},
    options:{...common,indexAxis:'y',scales:{
      x:{stacked:true,grid:{color:palette.grid},ticks:{color:palette.muted,font:{size:11}}},
      y:{stacked:true,grid:{display:false},ticks:{color:palette.text,font:{size:11}}}
    }}
  }));
  const m=metrics(d),complete=$('#completion-chart');
  if(complete)charts.push(new Chart(complete,{
    type:'doughnut',
    data:{labels:['Completed','Open'],datasets:[{data:[m.done,Math.max(0,m.total-m.done)],backgroundColor:[palette.complete,palette.open],borderColor:dark?'#2B3930':'#FFFFFF',borderWidth:2}]},
    options:{...common,cutout:'72%'}
  }));
  const months=monthlyActivity(d,new Date().getFullYear()),monthly=$('#monthly-chart');
  if(monthly)charts.push(new Chart(monthly,{
    type:'line',
    data:{labels:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],datasets:[
      {label:'Completed',data:months.complete,borderColor:palette.complete,backgroundColor:dark?'rgba(166,196,157,.14)':'rgba(143,175,145,.16)',fill:true,tension:.28},
      {label:'Plans created',data:months.created,borderColor:palette.peach,backgroundColor:'transparent',tension:.28}
    ]},
    options:{...common,scales:{
      x:{grid:{display:false},ticks:{color:palette.muted}},
      y:{beginAtZero:true,ticks:{precision:0,color:palette.muted},grid:{color:palette.grid}}
    }}
  }));
}
function settingsHTML(){const d=data();return`${heading('MAKE IT YOURS','Settings.','Your appearance and data stay in this browser.')}<div class="settings-layout"><section class="panel settings-nav"><button class="settings-tab ${settingsTab==='general'?'active':''}" data-settings-tab="general">General</button><button class="settings-tab ${settingsTab==='data'?'active':''}" data-settings-tab="data">Data & backups</button></section><section class="panel settings-panel">${settingsTab==='general'?`<h2>Appearance</h2><p>Choose a comfortable reading theme for your planner.</p><div class="setting-row"><div><strong>Colour theme</strong><small>Your choice is saved in this browser.</small></div><div class="theme-switch"><button data-theme="light" class="${d.preferences.theme==='light'?'active':''}">Light</button><button data-theme="dark" class="${d.preferences.theme==='dark'?'active':''}">Dark</button></div></div><div class="setting-row"><div><strong>Current planning year</strong><small>Plan dates can span any year.</small></div><span class="pill">${new Date().getFullYear()}</span></div>`:`<h2>Data & backups</h2><p>Your planner data belongs to this browser and device. It does not automatically sync across devices.</p><div class="setting-row"><div><strong>Export your planner</strong><small>Download categories, plans, components and preferences as JSON.</small></div><button class="button button-secondary" id="export-data">Export JSON</button></div><div class="setting-row"><div><strong>Import a backup</strong><small>Validate and replace the planner data stored in this browser.</small></div><label class="button button-secondary" for="import-file">Choose JSON file</label><input hidden id="import-file" type="file" accept="application/json,.json"></div><div class="setting-row"><div><strong>Storage details</strong><small>Saved locally in this browser using localStorage.</small></div><span class="pill">${d.categories.length} categories and ${d.categories.reduce((n,c)=>n+c.plans.length,0)} plans</span></div>`}</section></div>`}
function renderNotificationCount(){const count=notificationItems().length;$('#notification-count').textContent=count;$('#notification-count').style.display=count?'grid':'none'}
function showNotifications(){let list=notificationItems();const root=document.createElement('div');root.className='notification-tray open';root.innerHTML=`<div class="tray-head"><span>Notifications</span><div class="tray-actions"><button class="link-button" id="mark-all-read">Mark all read</button><button type="button" class="tray-close" id="notification-close" aria-label="Close notifications">&#x00D7;</button></div></div>${list.length?list.map(n=>`<div class="tray-row"><button class="tray-dismiss" data-dismiss-notification="${escapeHTML(n.id)}">Dismiss</button><strong>${escapeHTML(n.title)}</strong><small>${escapeHTML(n.detail)}</small></div>`).join(''):'<div class="empty-state"><strong>You are all caught up</strong>Upcoming dates will show here.</div>'}`;$('#modal-root').innerHTML='';document.body.append(root);const close=e=>{if(!root.contains(e.target)&&e.target!==$('#notification-button')){root.remove();document.removeEventListener('click',close)}};setTimeout(()=>document.addEventListener('click',close),0);$('#notification-close',root).onclick=()=>{root.remove();document.removeEventListener('click',close)};$('#mark-all-read',root).onclick=()=>{const d=data();d.notifications.push(...list.map(n=>({id:n.id,read:true})));save(d);root.remove();renderNotificationCount()};$$('[data-dismiss-notification]',root).forEach(b=>b.onclick=()=>{const d=data();d.notifications.push({id:b.dataset.dismissNotification,read:true});save(d);b.closest('.tray-row').remove();renderNotificationCount()})}
function openCategory(id){categoryId=id;view='category-plans';render()}
function openPlan(id){planId=id;view='detail';render()}
function onPlanChange(){render()}
function bind(){ $$('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;
  $('#sidebar').classList.remove('open');
  render()});
  $('#mobile-menu').onclick=()=>$('#sidebar').classList.toggle('open');
  $('#sidebar-close').onclick=()=>$('#sidebar').classList.remove('open');
  $('#avatar-button').onclick=()=>{view='settings';
  settingsTab='general';
  render()};
  $('#today-button').onclick=()=>{calendarDate=localDate();
  monthCursor=new Date();
  view='calendar';
  render()};
  $('#notification-button').onclick=showNotifications;
  $('#side-add-category').onclick=()=>categoryModal(null,render);
  $$('[data-new-category]').forEach(b=>b.onclick=()=>categoryModal(null,render));
  $$('[data-edit-category]').forEach(b=>b.onclick=e=>{e.stopPropagation();
  const c=findCategory(b.dataset.editCategory);
  if(c)categoryModal(c,render)});
  $$('[data-delete-category]').forEach(b=>b.onclick=()=>deleteCategory(findCategory(b.dataset.deleteCategory),()=>{view='categories';
  render()}));
  $$('[data-open-category]').forEach(b=>b.onclick=()=>openCategory(b.dataset.openCategory));
  $$('[data-new-plan]').forEach(b=>b.onclick=()=>{let c=findCategory(categoryId);
  if(!c&&data().categories.length===0){toast('Add a category first');
  return}if(!c)c=data().categories[0];
  planModal(c,null,destId=>{categoryId=destId;
  view='category-plans';
  render()})});
  $$('[data-plan-card]').forEach(b=>b.onclick=e=>{if(e.target.closest('button'))return;
  openPlan(b.dataset.planCard)});
  $$('[data-edit-plan]').forEach(b=>b.onclick=e=>{e.stopPropagation();
  const f=findPlan(b.dataset.editPlan);
  planModal(f.category,f.plan,onPlanChange)});
  $$('[data-delete-plan]').forEach(b=>b.onclick=e=>{e.stopPropagation();
  const f=findPlan(b.dataset.deletePlan);
  if(f)deletePlan(f.category.id,f.plan.id,()=>{view='category-plans';
  render()})});
  $$('[data-back-category]').forEach(b=>b.onclick=()=>openCategory(b.dataset.backCategory));
  $$('[data-plan-status]').forEach(b=>b.onclick=()=>updatePlanStatus(b.dataset.planStatus,render));
  $$('[data-add-component]').forEach(b=>b.onclick=()=>addComponent(planId,b.dataset.addComponent,render));
  $$('[data-remove-component]').forEach(b=>b.onclick=()=>removeComponent(planId,b.dataset.removeComponent,render));
  $$('[data-add-task]').forEach(form=>form.onsubmit=e=>{e.preventDefault();
  const fd=new FormData(form);
  mutatePlan(planId,p=>{const c=p.components.find(c=>c.id===form.dataset.addTask);
  c.items.push({id:uid(),text:fd.get('text').trim(),due:fd.get('due'),done:false})});
  render()});
  $$('[data-task-toggle]').forEach(input=>input.onchange=()=>mutatePlan(planId,p=>{
    for(const c of p.components){
      if(c.type!=='checklist') continue;
      const task=c.items.find(item=>item.id===input.dataset.taskToggle);
      if(task){
        task.done=input.checked;
        task.completedAt=input.checked?localDate():'';
      }
    }
    render();
  }));
  $$('[data-edit-task]').forEach(b=>b.onclick=()=>{const found=findPlan(planId),task=found.plan.components.flatMap(c=>c.items||[]).find(t=>t.id===b.dataset.editTask);
  modal({title:'Edit checklist item',fields:`<div class="modal-field"><label>Task</label><input name="text" required value="${escapeHTML(task.text)}"></div><div class="modal-field"><label>Due date (optional)</label><input type="date" name="due" value="${task.due||''}"></div>`,onSubmit:d=>{mutatePlan(planId,p=>{const t=p.components.flatMap(c=>c.items||[]).find(t=>t.id===b.dataset.editTask);
  Object.assign(t,{text:d.text.trim(),due:d.due})});
  render();
  return true}})});
  $$('[data-delete-task]').forEach(b=>b.onclick=()=>{if(confirm('Delete this checklist item?')){mutatePlan(planId,p=>{for(const c of p.components)if(c.type==='checklist')c.items=c.items.filter(t=>t.id!==b.dataset.deleteTask)});
  render()}});
  $$('[data-notes]').forEach(el=>el.oninput=()=>mutatePlan(planId,p=>{p.components.find(c=>c.id===el.dataset.notes).text=el.value}));
  $$('[data-date-field]').forEach(el=>el.onchange=()=>mutatePlan(planId,p=>{const c=p.components.find(c=>c.id===el.dataset.component);
  c[el.dataset.dateField]=el.value}));
  $$('[data-add-activity]').forEach(form=>form.onsubmit=e=>{e.preventDefault();
  const f=new FormData(form);
  mutatePlan(planId,p=>{const c=p.components.find(c=>c.id===form.dataset.addActivity);
  c.activities.push({id:uid(),date:f.get('date'),title:f.get('title').trim(),time:f.get('time')})});
  render()});
  $$('[data-activity-date]').forEach(el=>el.onchange=()=>mutatePlan(planId,p=>{for(const c of p.components)if(c.type==='calendar'){const a=c.activities.find(a=>a.id===el.dataset.activityDate);
  if(a)a.date=el.value}}));
  $$('[data-activity-title]').forEach(el=>el.onchange=()=>mutatePlan(planId,p=>{for(const c of p.components)if(c.type==='calendar'){const a=c.activities.find(a=>a.id===el.dataset.activityTitle);
  if(a)a.title=el.value}}));
  $$('[data-activity-time]').forEach(el=>el.onchange=()=>mutatePlan(planId,p=>{for(const c of p.components)if(c.type==='calendar'){const a=c.activities.find(a=>a.id===el.dataset.activityTime);
  if(a)a.time=el.value}}));
  $$('[data-delete-activity]').forEach(b=>b.onclick=()=>{mutatePlan(planId,p=>{for(const c of p.components)if(c.type==='calendar')c.activities=c.activities.filter(a=>a.id!==b.dataset.deleteActivity)});
  render()});
  $$('[data-progress]').forEach(el=>el.oninput=()=>{mutatePlan(planId,p=>{p.components.find(c=>c.id===el.dataset.progress).value=Number(el.value)});
  $(`[data-progress-value="${el.dataset.progress}"]`).textContent=`${el.value}%`;
  el.closest('.component-card').querySelector('.progress-line span').style.width=`${el.value}%`});
  $$('[data-question]').forEach(el=>el.onchange=()=>mutatePlan(planId,p=>p.components.find(c=>c.id===el.dataset.question).question=el.value));
  $$('[data-add-option]').forEach(form=>form.onsubmit=e=>{e.preventDefault();
  mutatePlan(planId,p=>p.components.find(c=>c.id===form.dataset.addOption).options.push(new FormData(form).get('option').trim()));
  render()});
  $$('[data-choice]').forEach(el=>el.onchange=()=>mutatePlan(planId,p=>{const c=p.components.find(c=>c.id===el.dataset.choice),option=c.options[Number(el.dataset.index)];
  if(c.type==='radio')c.selected=option;
  else{const set=new Set(c.selected||[]);
  el.checked?set.add(option):set.delete(option);
  c.selected=[...set]}}));
  $$('[data-delete-option]').forEach(b=>b.onclick=()=>{mutatePlan(planId,p=>{const c=p.components.find(c=>c.id===b.dataset.deleteOption),i=Number(b.dataset.index),option=c.options[i];
  c.options.splice(i,1);
  if(c.type==='radio'&&c.selected===option)c.selected='';
  if(c.type==='multi')c.selected=(c.selected||[]).filter(x=>x!==option)});
  render()});
  $$('[data-input-label]').forEach(el=>el.onchange=()=>mutatePlan(planId,p=>p.components.find(c=>c.id===el.dataset.inputLabel).label=el.value));
  $$('[data-input-value]').forEach(el=>el.onchange=()=>mutatePlan(planId,p=>p.components.find(c=>c.id===el.dataset.inputValue).value=el.value));
  const search=$('#plan-search');
  if(search)search.oninput=()=>$('#plan-list').innerHTML=planCards(findCategory(categoryId),search.value);
  $$('[data-mini-day]').forEach(b=>b.onclick=()=>{calendarDate=b.dataset.miniDay;
  $('#selected-day-items').innerHTML=miniDayItems(calendarDate);
  $$('[data-mini-day]').forEach(x=>x.classList.toggle('selected',x.dataset.miniDay===calendarDate))});
  $$('[data-month-step]').forEach(b=>b.onclick=()=>{monthCursor.setMonth(monthCursor.getMonth()+Number(b.dataset.monthStep));
  render()});
  $$('[data-calendar-date]').forEach(b=>b.onclick=()=>{calendarDate=b.dataset.calendarDate;
  render()});
  $$('[data-open-plan]').forEach(b=>b.onclick=()=>openPlan(b.dataset.openPlan));
  $$('[data-settings-tab]').forEach(b=>b.onclick=()=>{settingsTab=b.dataset.settingsTab;
  render()});
  $$('[data-theme]').forEach(b=>b.onclick=()=>{const d=data();
  d.preferences.theme=b.dataset.theme;
  save(d);
  render()});
  $('#export-data')?.addEventListener('click',exportData);
  $('#import-file')?.addEventListener('change',importData)}
function exportData(){const blob=new Blob([store.export()],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`annual-planner-${new Date().getFullYear()}.json`;a.click();URL.revokeObjectURL(a.href);toast('Planner backup downloaded')}
async function importData(e){const file=e.target.files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());if(!parsed||parsed.version!==1||!Array.isArray(parsed.categories)||!parsed.categories.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&Array.isArray(c.plans)))throw Error('The file does not look like a valid planner backup.');if(!confirm('Replace your current planner data with this backup?'))return;store.replace(parsed);toast('Backup imported');render()}catch(error){alert(`Could not import backup: ${error.message}`)}finally{e.target.value=''}}
render();












