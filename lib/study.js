const STORAGE_KEY = 'cs2680-study-v1';
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
export function filterLessons(lessons, {query='', part='all', kind='all', status='all', completed=[]}={}) {
  const text = query.trim().toLocaleLowerCase();
  return lessons.filter(lesson => {
    const matches = !text || JSON.stringify(lesson).toLocaleLowerCase().includes(text);
    return matches && (part==='all' || String(lesson.part)===String(part)) &&
      (kind==='all' || lesson.kind===kind) && (status==='all' ||
        (status==='completed' ? completed.includes(lesson.id) : !completed.includes(lesson.id)));
  });
}
export function normalizeState(value, lessons) {
  const source = value && typeof value==='object' && !Array.isArray(value) ? value : {};
  const ids = new Set(lessons.map(lesson=>lesson.id));
  const completed = [...new Set(Array.isArray(source.completed) ? source.completed.filter(id=>ids.has(id)) : [])];
  const notes = Object.fromEntries(Object.entries(source.notes && typeof source.notes==='object' ? source.notes : {})
    .filter(([id,note])=>ids.has(id) && typeof note==='string'));
  return {completed, notes, lastLesson:ids.has(source.lastLesson) ? source.lastLesson : null};
}
export function toggleCompleted(state, id) {
  return {...state,completed:state.completed.includes(id) ? state.completed.filter(item=>item!==id) : [...state.completed,id]};
}
export function saveNote(state, id, note) {
  return {...state,notes:{...state.notes,[id]:note}};
}
export function nextLesson(lessons, state) {
  const last=lessons.find(lesson=>lesson.id===state.lastLesson && !state.completed.includes(lesson.id));
  return last || lessons.find(lesson=>!state.completed.includes(lesson.id)) || null;
}
export function exportNotes(lessons, state) {
  const entries = lessons.filter(lesson=>state.notes[lesson.id]?.trim() || state.completed.includes(lesson.id));
  return '# CS2680 中文学习笔记\n\n' + (entries.length ? entries.map(lesson=>
    `## ${lesson.title}\n\n状态：${state.completed.includes(lesson.id)?'已完成':'学习中'}\n\n${state.notes[lesson.id] || '尚无笔记'}\n`).join('\n') : '尚无笔记\n');
}
export function parseRoute(hash) {
  const match = /^#\/(home|curriculum|assignments|resources|glossary|notes)$/.exec(hash);
  if (match) return {page:match[1]};
  const lesson = /^#\/lesson\/(lesson-\d{2})$/.exec(hash);
  return lesson ? {page:'lesson',id:lesson[1]} : {page:'home'};
}
export function collectTerms(lessons) {
  const entries=lessons.flatMap(lesson=>lesson.terms.map(term=>({...term,lesson:{id:lesson.id,title:lesson.title}})));
  return [...new Set(entries.map(term=>term.en.toLowerCase()))].map(key=>{
    const matches=entries.filter(term=>term.en.toLowerCase()===key);
    const {lesson,...term}=matches[0];
    return {...term,lessons:matches.map(item=>item.lesson)};
  }).sort((a,b)=>a.en.localeCompare(b.en));
}
export function readState(storage, lessons) {
  try { return {state:normalizeState(JSON.parse(storage.getItem(STORAGE_KEY)),lessons),error:false}; }
  catch { return {state:normalizeState(null,lessons),error:true}; }
}
export function writeState(storage, state) {
  try { storage.setItem(STORAGE_KEY,JSON.stringify(state));return true; }
  catch { return false; }
}
