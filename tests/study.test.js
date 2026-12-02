import test from 'node:test';
import assert from 'node:assert/strict';
import { filterLessons, normalizeState, toggleCompleted, saveNote, nextLesson, exportNotes, parseRoute, escapeHtml, collectTerms, readState, writeState } from '../lib/study.js';
const lessons = [
  {id:'lesson-01', part:1, kind:'lecture', title:'上下文管理', originalTitle:'Context management', summary:'工具设计', terms:[{en:'Context',zh:'上下文',description:'模型可见的信息'}], sections:[{title:'理解',paragraphs:['循环与输入']}], resources:[]},
  {id:'lesson-02', part:2, kind:'sharing', title:'推理服务', originalTitle:'LLM Serving', summary:'GPU',terms:[{en:'Context',zh:'上下文',description:'duplicate'},{en:'KV cache',zh:'键值缓存',description:'缓存'}],sections:[],resources:[]}
];
test('search covers Chinese, English, terms and paragraphs with combined filters',()=>{
  assert.equal(filterLessons(lessons,{}).length,2);
  for(const query of ['  CONTEXT  ','工具','循环','模型可见']) assert.equal(filterLessons(lessons,{query})[0].id,'lesson-01');
  assert.equal(filterLessons(lessons,{part:'2',kind:'sharing'}).length,1);
  assert.equal(filterLessons(lessons,{part:'1',kind:'sharing'}).length,0);
  assert.equal(filterLessons(lessons,{query:'不存在'}).length,0);
  assert.equal(filterLessons(lessons,{status:'completed',completed:['lesson-01']}).length,1);
  assert.equal(filterLessons(lessons,{status:'pending',completed:['lesson-01']})[0].id,'lesson-02');
});
test('storage normalizes untrusted or stale state',()=>{
  for(const value of [null,[],42,'oops']) assert.deepEqual(normalizeState(value,lessons),{completed:[],notes:{},lastLesson:null});
  assert.deepEqual(normalizeState({completed:['lesson-01','bad','lesson-01'],notes:{'lesson-01':'笔记','bad':'x','lesson-02':3},lastLesson:'bad'},lessons),{completed:['lesson-01'],notes:{'lesson-01':'笔记'},lastLesson:null});
  assert.equal(normalizeState({lastLesson:'lesson-02'},lessons).lastLesson,'lesson-02');
});
test('updates are immutable and next lesson follows remaining order',()=>{
  const initial={completed:[],notes:{},lastLesson:null};
  const completed=toggleCompleted(initial,'lesson-01');
  assert.deepEqual(initial.completed,[]);
  assert.equal(nextLesson(lessons,completed).id,'lesson-02');
  assert.equal(nextLesson(lessons,{...completed,lastLesson:'lesson-01'}).id,'lesson-02');
  assert.equal(nextLesson(lessons,{...initial,lastLesson:'lesson-02'}).id,'lesson-02');
  assert.equal(nextLesson(lessons,{...initial,completed:lessons.map(x=>x.id)}),null);
  assert.deepEqual(toggleCompleted(completed,'lesson-01').completed,[]);
  assert.equal(saveNote(initial,'lesson-01','学习').notes['lesson-01'],'学习');
  assert.equal(initial.notes['lesson-01'],undefined);
});
test('markdown export preserves user notes and progress',()=>{
  const markdown=exportNotes(lessons,{completed:['lesson-01'],notes:{'lesson-01':'我的笔记\n第二行'},lastLesson:null});
  assert.match(markdown,/CS2680/); assert.match(markdown,/我的笔记\n第二行/);assert.match(markdown,/已完成/);
  assert.match(exportNotes(lessons,{completed:[],notes:{}}),/尚无笔记/);
});
test('routes reject malformed and unknown navigation',()=>{
  assert.deepEqual(parseRoute('#/lesson/lesson-01'),{page:'lesson',id:'lesson-01'});
  assert.deepEqual(parseRoute('#/curriculum'),{page:'curriculum'});
  for(const hash of ['', '#/unknown','#/lesson/../../x','#/lesson/%ZZ']) assert.deepEqual(parseRoute(hash),{page:'home'});
  for(const page of ['assignments','resources','glossary','notes']) assert.deepEqual(parseRoute('#/'+page),{page});
});
test('escaping protects HTML and glossary deduplicates concepts',()=>{
  assert.equal(escapeHtml('<script>"&\''),'&lt;script&gt;&quot;&amp;&#39;');
  assert.equal(escapeHtml(null),'');
  const terms=collectTerms(lessons);assert.equal(terms.length,2);assert.equal(terms.find(x=>x.en==='Context').lessons.length,2);
});
test('storage failures return actionable state instead of crashing',()=>{
  const memory={}; const storage={getItem:key=>memory[key]??null,setItem:(key,value)=>{memory[key]=value;}};
  assert.deepEqual(readState(storage,lessons).state.completed,[]);
  assert.equal(writeState(storage,{completed:['lesson-01'],notes:{}}),true);
  assert.equal(readState(storage,lessons).state.completed[0],'lesson-01');
  memory['cs2680-study-v1']='invalid json';assert.equal(readState(storage,lessons).error,true);
  const broken={getItem(){throw Error('denied');},setItem(){throw Error('quota');}};
  assert.equal(readState(broken,lessons).error,true);assert.equal(writeState(broken,{}),false);
});
