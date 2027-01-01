import {uid,localDate} from './utils.js';
const KEY='annualPlanner';
const initialCategories=[['Academic / Education','#8FAF91','Learning, study and qualifications.'],['Career / Professional Development','#F4A261','Work, skills and professional growth.'],['Spiritual Development','#E98973','Practice, reflection and spiritual life.'],['Personal Development','#344E41','Wellbeing, habits and personal goals.']].map(([name,color,description])=>({id:uid(),name,color,description,plans:[]}));
const emptyData=()=>({version:1,preferences:{theme:'light'},notifications:[],categories:initialCategories});
const componentShapes={checklist:c=>Array.isArray(c.items),notes:c=>typeof c.text==='string',dates:c=>true,calendar:c=>Array.isArray(c.activities),progress:c=>Number.isFinite(Number(c.value)),radio:c=>Array.isArray(c.options),multi:c=>Array.isArray(c.options),input:c=>true};
function validPlan(p){return p&&typeof p==='object'&&typeof p.id==='string'&&typeof p.title==='string'&&Array.isArray(p.components)&&p.components.every(c=>c&&typeof c.id==='string'&&typeof c.type==='string'&&componentShapes[c.type]?.(c))}
function normalize(data){if(!data||typeof data!=='object'||!Array.isArray(data.categories))throw Error('Invalid planner backup');if(data.categories.some(c=>!c||typeof c.id!=='string'||typeof c.name!=='string'||!Array.isArray(c.plans)||c.plans.some(p=>!validPlan(p))))throw Error('Backup contains an invalid category, plan or component');const clean=emptyData();clean.preferences={...clean.preferences,...(data.preferences||{}),theme:data.preferences?.theme==='dark'?'dark':'light'};clean.notifications=Array.isArray(data.notifications)?data.notifications.filter(n=>n&&typeof n.id==='string'):[];clean.categories=data.categories.map(c=>({...c,description:String(c.description||''),color:String(c.color||'#8eb38a'),plans:c.plans}));return clean}
export const store={
 get(){try{const raw=localStorage.getItem(KEY);if(!raw)return this.save(emptyData());return normalize(JSON.parse(raw))}catch(error){console.warn('Planner data could not be read safely.',error);return emptyData()}},
 save(data){const normalized=normalize(data);localStorage.setItem(KEY,JSON.stringify(normalized));return normalized},
 replace(data){return this.save(data)},
 export(){return JSON.stringify(this.get(),null,2)},
 key:KEY
};
export function makePlan(title,description,categoryId){return{id:uid(),title,description,status:'not-started',priority:'medium',startDate:'',endDate:'',createdAt:localDate(),components:[],categoryId}}


