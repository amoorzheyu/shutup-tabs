import {bundledHolidays} from './bundled-holidays.js';
export const defaults = {manualMute:false,scheduleEnabled:false,dayMode:'cn_workday',timeRanges:[{start:'09:00',end:'18:30'}],whitelist:[],language:'auto'};
export function key(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function workday(d, mode, cache){if(mode==='everyday')return true;if(mode==='cn_workday' && typeof (cache[d.getFullYear()] || bundledHolidays[d.getFullYear()])?.days[key(d)]==='boolean')return (cache[d.getFullYear()] || bundledHolidays[d.getFullYear()]).days[key(d)];return d.getDay()>0&&d.getDay()<6;}
export function active(c,d,cache={}){if(c.manualMute)return true;if(!c.scheduleEnabled)return false;const m=d.getHours()*60+d.getMinutes();return c.timeRanges.some(r=>{const a=minutes(r.start),b=minutes(r.end);if(a===b)return false;if(a<b)return m>=a&&m<b&&workday(d,c.dayMode,cache);const origin=new Date(d);if(m<b)origin.setDate(origin.getDate()-1);return (m>=a||m<b)&&workday(origin,c.dayMode,cache);});}
export function minutes(t){const [h,m]=t.split(':').map(Number);return h*60+m;}
export function host(url){try{return new URL(url).hostname.toLowerCase();}catch{return '';}}
export function allowed(url,list){const h=host(url);return !!h&&list.includes(h);}
