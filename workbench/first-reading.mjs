import {places,percent,method} from './contrast.mjs?v=23'

// An optional comparison between two existing drafts. Its first response is
// independent of either draft's working decision, which remains editable.
const choices = {A:'Develop A',B:'Develop B',both:'Develop both',neither:'Develop neither',unsure:'Undecided'}
const labels=['A','B']
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const time=()=>new Date().toISOString()
const name=(s,d)=>'Draft '+String(s.drafts.indexOf(d)+1).padStart(2,'0')
const paired=arr=>Array.isArray(arr)&&arr.length===2&&arr[0]!==arr[1]
const key=hashes=>hashes.slice().sort().join('/')
const samePair=(s,drafts)=>(s.readings||[]).find(r=>key(r.sha)===key(drafts.map(d=>d.sha)))
const familiar=(s,pair)=>pair.some(d=>d.infoViewed===true||d.choice||d.reason?.trim()||d.history?.length||d.measurements?.length||
  d.comparison||d.targetResults||d.advice?.length||['V','H'].includes(d.reading)||
  s.readings?.some(r=>r.sha.includes(d.sha)))

function check(ok) {
  if(!ok)throw Error('The paired reading is incomplete or no longer matches its drafts.')
}
function reading(value,earliest='') {
  check(value&&Object.hasOwn(choices,value.choice)&&typeof value.choice==='string')
  check(typeof value.reason==='string'&&value.reason.trim()&&value.reason.length<=600)
  check(typeof value.created==='string'&&Number.isFinite(Date.parse(value.created))&&
        new Date(value.created).toISOString()===value.created&&value.created>=earliest)
  return Object.freeze({created:value.created,choice:value.choice,reason:value.reason.trim()})
}
export function validateReadings(session,raw) {
  if(raw===undefined)return []
  check(Array.isArray(raw)&&raw.length<=3160)
  const ids=new Set(),pairs=new Set()
  return raw.map(r=>{
    check(r&&typeof r.id==='string'&&/^[a-f0-9-]{36}$/.test(r.id)&&!ids.has(r.id))
    check(paired(r.ids)&&paired(r.sha)&&r.ids.every((id,i)=>typeof id==='string'&&
      /^[a-f0-9]{64}$/.test(r.sha[i])&&session.drafts.find(d=>d.id===id)?.sha===r.sha[i]))
    check(!pairs.has(key(r.sha)) && typeof r.seen==='boolean')
    ids.add(r.id);pairs.add(key(r.sha))
    const first=reading(r.first)
    const area=r.area??null
    check(area===null || Number.isInteger(area)&&area>=0&&area<places.length)
    check(Array.isArray(r.reviews)&&r.reviews.length<=300)
    let earliest=first.created
    const reviews=r.reviews.map(value=>{
      const next=reading(value,earliest)
      earliest=next.created
      return next
    })
    return Object.freeze({id:r.id,ids:Object.freeze([...r.ids]),sha:Object.freeze([...r.sha]),
      seen:r.seen,area,first,reviews:Object.freeze(reviews)})
  })
}
function pairFor(s,r) {
  return r.ids.map(id=>s.drafts.find(d=>d.id===id))
}
function regionInfo(pair,area) {
  const i=area??4
  return (area===null?'Center':places[i])+' contrast share. '+pair.map((d,k)=>labels[k]+' '+percent(d.map.rows[0],i)).join(', ')+'.'
}
function log(r) {
  return [r.first,...r.reviews].map((v,i)=>
    '<p><b>'+(i?'Reassessment '+i:'Initial judgment')+'</b> '+choices[v.choice]+'. '+esc(v.reason)+'</p>').join('')
}
const priorText=r=>r.seen?'Prior exposure recorded.':'No prior exposure reported.'

export function readingArchive(s) {
  if(!s.readings?.length)return ''
  return '<div class="choiceSummary"><h3>Paired readings</h3>'+s.readings.map(r=>{
    const pair=pairFor(s,r)
    return '<div class="researchNotes"><p><b>A · '+name(s,pair[0])+' &nbsp; B · '+name(s,pair[1])+'</b></p>'+
      '<small>'+priorText(r)+' '+regionInfo(pair,r.area)+'</small>'+log(r)+'</div>'
  }).join('')+'</div>'
}

const styles='<style>'+
  'dialog.firstReading{width:min(1240px,96vw);max-width:96vw;max-height:95dvh;padding:clamp(16px,2.7vw,40px)}'+
  '.firstReading .fr-heading,.firstReading .fr-options{display:flex;align-items:center;gap:6px 22px;flex-wrap:wrap}'+
  '.firstReading .fr-heading{justify-content:space-between;margin-bottom:16px}'+
  '.firstReading h2{font-size:clamp(1.6rem,2.5vw,2rem);margin:0}'+
  '.firstReading .fr-work{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(340px,1fr);gap:clamp(20px,3vw,48px)}'+
  '.firstReading .fr-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}'+
  '.firstReading figure img{width:100%;height:min(50vh,470px);object-fit:contain}'+
  '.firstReading figcaption{text-align:center}'+
  '.firstReading form,.firstReading .fr-criteria{display:grid;gap:16px;align-content:start}'+
  '.firstReading form{max-width:700px}'+
  '.firstReading select{display:block;width:100%}'+
  '.firstReading textarea{display:block;margin-top:6px;font-size:var(--small);font-weight:400}'+
  '.firstReading .fr-options label{display:flex;align-items:center;gap:8px;min-height:38px;font-size:var(--small);font-weight:460;cursor:pointer}'+
  '.firstReading .fr-log p{margin:.5em 0;font-size:var(--small);overflow-wrap:anywhere}'+
  '.firstReading table{margin-block:10px;width:100%}'+
  '.firstReading table :is(th,td){padding:3px 0 3px 6px;position:static;min-width:0}'+
  '.firstReading [role=alert]{color:#903a29}.firstReading [role=alert]:empty{display:none}'+
  '.firstReading details{margin-top:10px}'+
  '@media(max-width:860px){.firstReading .fr-work{grid-template-columns:minmax(0,1fr)}.firstReading figure img{height:min(33vh,62vw)}}'+
  '</style>'

function form(entry,known) {
  const choicesMarkup=Object.entries(choices).map(([key,label])=>
    '<label><input type="radio" required name="choice" value="'+key+'">'+label+'</label>').join('')
  const context=known?'<small>Prior exposure is recorded because this session contains an earlier assessment or measurement.</small>':
    '<div><h3 id="fr-prior">Prior exposure</h3><small>Have you already seen either draft, its proposal or its measurements?</small>'+
    '<div role="radiogroup" aria-labelledby="fr-prior" class="fr-options">'+
    '<label><input type="radio" name="seen" value="yes" required>Yes</label>'+
    '<label><input type="radio" name="seen" value="no" required>No</label></div></div>'
  return '<form><div><h3 id="fr-choice">'+(entry?'Reassessment':'Initial judgment')+'</h3>'+
    '<div class="fr-options" role="radiogroup" aria-labelledby="fr-choice">'+choicesMarkup+'</div></div>'+
    '<label>'+(entry?'How the measurements affected your judgment':'Visual basis for your decision')+
    '<textarea name="reason" required rows="3" maxlength="600" placeholder="'+
    (entry?'Explain why your judgment changed or remained the same.':'Describe a relationship between forms, lines or colors.')+'"></textarea></label>'+
    (entry?'':'<label>Area of interest<select name="area"><option value="">Whole composition</option>'+
      places.map((p,i)=>'<option value="'+i+'">'+p+'</option>').join('')+'</select></label>'+context)+
    '<small role="alert"></small><button class="primary" type="submit">'+
    (entry?'Save reassessment':'Save judgment and reveal measurements')+'</button></form>'
}

function dataTable(pair) {
  return '<details><summary>Contrast by region</summary><table><thead><tr><th>Area</th><th>A</th><th>B</th></tr></thead><tbody>'+
    places.map((p,i)=>'<tr><th scope="row">'+p+'</th>'+pair.map(d=>'<td>'+percent(d.map.rows[0],i)+'</td>').join('')+'</tr>').join('')+
    '</tbody></table><small>'+esc(method)+'</small></details>'
}

export function openFirstReading({session:s,onSave=()=>{}}) {
  if(!s || new Set(s.drafts.map(d=>d.sha)).size<2)throw Error('Create two distinct drafts to compare them.')
  const dialog=document.createElement('dialog')
  dialog.className='firstReading'
  dialog.setAttribute('aria-labelledby','fr-title')
  dialog.innerHTML=styles+'<div class="fr-heading"><h2 id="fr-title"></h2><button type="button">Close</button></div><div id="fr-body"></div>'
  for(const event of ['input','change','click','keydown'])dialog.addEventListener(event,e=>e.stopPropagation())
  const title=dialog.querySelector('h2'),body=dialog.querySelector('#fr-body')
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.onclose=()=>dialog.remove()
  const choiceNeeded=s.drafts.length>2
  function choose() {
    title.textContent='Select two drafts'
    const initial=Math.max(0,s.current??0)
    const other=s.drafts.findIndex(d=>d.sha!==s.drafts[initial].sha)
    const select=(label,k)=>'<label>'+label+'<select>'+s.drafts.map((d,i)=>'<option value="'+i+'"'+(i===k?' selected':'')+'>'+name(s,d)+'</option>').join('')+'</select></label>'
    body.innerHTML='<form><small>The display order is randomized on the first comparison. Selecting the same pair again opens the saved reading.</small>'+
      select('First draft',initial)+select('Second draft',other)+'<small role="alert"></small><button class="primary">Compare drafts</button></form>'
    body.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      const pair=Array.from(body.querySelectorAll('select'),el=>s.drafts[Number(el.value)])
      if(pair[0].sha===pair[1].sha)body.querySelector('[role="alert"]').textContent='Select two different images.'
      else begin(pair)
    }
    dialog.scrollTop=0
  }

  function begin(pair) {
    const entry=samePair(s,pair)
    if(entry)return show(pairFor(s,entry),entry)
    if(crypto.getRandomValues(new Uint8Array(1))[0]&1)pair.reverse()
    show(pair)
  }

  function show(pair,entry) {
    const known=familiar(s,pair)
    title.textContent=entry?'Review the comparison':'Compare the drafts'
    const images=pair.map((d,i)=>{
      const label=entry?labels[i]+' · '+name(s,d)+' · '+((d.basePlan||d.plan).direction==='H'?'Horizontal':'Vertical')+' proposal':labels[i]
      return '<figure><img alt="Draft '+labels[i]+'"><figcaption>'+label+'</figcaption></figure>'
    }).join('')
    const data=entry?
      '<div class="fr-log"><p><b>'+regionInfo(pair,entry.area)+'</b></p>'+
      '<small>Each percentage is the share of total lightness and color contrast across three scales. It does not measure artistic quality.</small>'+
      dataTable(pair)+'</div>':''
    const preamble=entry?
      '<div class="fr-log"><small>'+priorText(entry)+'</small>'+log(entry)+'</div>':
      '<small>Assess both drafts before viewing proposal labels and measurements. Your initial judgment will remain in the session alongside any later reassessment.</small>'
    body.innerHTML='<div class="fr-work"><div><div class="fr-pair">'+images+'</div>'+data+'</div>'+
      '<div class="fr-criteria">'+preamble+form(entry,known)+
      (choiceNeeded?'<button type="button" id="fr-another">Select a different pair</button>':'')+'</div></div>'
    body.querySelectorAll('img').forEach((img,i)=>{img.src=pair[i].image})
    if(choiceNeeded)body.querySelector('#fr-another').onclick=choose
    const editor=body.querySelector('form')
    editor.onsubmit=e=>{
      e.preventDefault()
      const error=editor.querySelector('[role="alert"]')
      const values=new FormData(editor)
      const reason=values.get('reason').trim()
      if(!reason){error.textContent='Record the reason for your judgment.';return}
      const response={reason,choice:values.get('choice'),created:time()}
      const next=entry?{...entry,reviews:[...entry.reviews,response]}:{
        id:crypto.randomUUID(),ids:pair.map(d=>d.id),sha:pair.map(d=>d.sha),
        seen:known||values.get('seen')==='yes',first:response,reviews:[],
        area:values.get('area')===''?null:Number(values.get('area'))
      }
      try {
        const previous=s.readings||[]
        const updated=entry?previous.map(r=>r.id===entry.id?next:r):[...previous,next]
        s.readings=validateReadings(s,updated)
        show(pair,s.readings.find(r=>r.id===next.id))
        onSave()
      } catch(err) {error.textContent=err.message}
    }
    dialog.scrollTop=0
  }
  if(choiceNeeded)choose()
  else begin(s.drafts.slice())
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
