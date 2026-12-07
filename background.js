import {defaults,active,allowed,host,minutes} from './utils/rules.js';
import {holidays} from './utils/holiday.js';
let queue=Promise.resolve();
let holidayUpdate;
function refreshHolidays(cache, year) {
  if (holidayUpdate) return;
  holidayUpdate = holidays(cache, [year - 1, year, year + 1])
    .then(async updated => {
      if (JSON.stringify(updated) !== JSON.stringify(cache)) {
        await chrome.storage.local.set({holidayCache: updated});
        enqueue(sync);
      }
    }).catch(console.error).finally(() => { holidayUpdate = undefined; });
}
function enqueue(fn){queue=queue.then(fn).catch(console.error);return queue;}
async function sync(){const data=await chrome.storage.local.get(['config','holidayCache']);const c={...defaults,...data.config};const cache=data.holidayCache||{};const now=new Date();if(c.scheduleEnabled&&c.dayMode==='cn_workday')refreshHolidays(cache,now.getFullYear());const state=await chrome.storage.session.get(['owned','ignored']);const owned=new Set(state.owned||[]),ignored=new Set(state.ignored||[]);const on=active(c,new Date(),cache);const tabs=await chrome.tabs.query({});for(const tab of tabs){try{const mine=tab.mutedInfo?.reason==='extension'&&tab.mutedInfo.extensionId===chrome.runtime.id;if(owned.has(tab.id)&&(!tab.mutedInfo?.muted||!mine)){owned.delete(tab.id);ignored.add(tab.id);}if(allowed(tab.url,c.whitelist)||!on){if(owned.has(tab.id)&&mine)await chrome.tabs.update(tab.id,{muted:false});owned.delete(tab.id);}else if(!ignored.has(tab.id)&&!tab.mutedInfo?.muted){await chrome.tabs.update(tab.id,{muted:true});owned.add(tab.id);}}catch{/* Tab may close during synchronization. */}}const ids=new Set(tabs.map(t=>t.id));await chrome.storage.session.set({owned:[...owned].filter(id=>ids.has(id)),ignored:[...ignored].filter(id=>ids.has(id))});await chrome.action.setBadgeText({text:on?'ON':''});await chrome.action.setBadgeBackgroundColor({color:'#dc4848'});await chrome.action.setTitle({title:on?'闭嘴吧网页 · 静音中':'闭嘴吧网页'});const n=new Date();let next=new Date(n);next.setHours(24,0,0,0);for(const r of c.timeRanges)for(const t of [r.start,r.end]){const point=new Date(n);point.setHours(0,minutes(t),0,0);if(point<=n)point.setDate(point.getDate()+1);if(point<next)next=point;}await chrome.alarms.create('scheduleCheck',{when:next.getTime()});}
chrome.tabs.onCreated.addListener(()=>enqueue(sync));
chrome.tabs.onUpdated.addListener((id,change)=>{if(change.url||change.mutedInfo||change.audible)enqueue(sync);});
chrome.tabs.onRemoved.addListener(()=>enqueue(sync));
chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.config)enqueue(sync);});
chrome.alarms.onAlarm.addListener(()=>enqueue(sync));
chrome.runtime.onStartup.addListener(()=>enqueue(sync));
chrome.runtime.onInstalled.addListener(()=>enqueue(sync));
chrome.runtime.onMessage.addListener((msg,sender,reply)=>{if(msg.type==='sync'){enqueue(sync).then(()=>reply({ok:true}));return true;}});
async function handleCommand(cmd){const data=await chrome.storage.local.get(['config','holidayCache']);const c={...defaults,...data.config,whitelist:[...(data.config?.whitelist||[])]};if(cmd==='toggle-mute'){const on=active(c,new Date(),data.holidayCache||{});c.manualMute=!on;c.scheduleEnabled=false;}else if(cmd==='toggle-schedule'){const inSchedule=!c.manualMute&&c.scheduleEnabled;c.manualMute=false;c.scheduleEnabled=!inSchedule;}else if(cmd==='toggle-whitelist'){const [tab]=await chrome.tabs.query({active:true,currentWindow:true});const domain=host(tab?.url);if(!domain)return;if(c.whitelist.includes(domain))c.whitelist=c.whitelist.filter(d=>d!==domain);else c.whitelist.push(domain);}else{return;}await chrome.storage.local.set({config:c});}
chrome.commands?.onCommand.addListener((cmd)=>enqueue(()=>handleCommand(cmd)));
enqueue(sync);
