export type Mode='independent'|'guided';
export type Attempt={id:string;ownerId:string;exerciseId:string;mode:Mode;maxHintLevel:number;diagramViewed:boolean};
export function helpClass(a:Attempt):Mode{return a.mode==='guided'||a.maxHintLevel>0||a.diagramViewed?'guided':'independent';}
export function recordHelp(a:Attempt,owner:string,level:number):Attempt{if(a.ownerId!==owner)throw Error('FORBIDDEN');if(!Number.isInteger(level)||level<0||level>3)throw Error('INVALID_LEVEL');return {...a,maxHintLevel:Math.max(a.maxHintLevel,level)};}
export type State='QUEUED'|'DISPATCHING'|'RUNNING'|'CHECKING'|'COMPLETED'|'SYSTEM_ERROR';
const edges:Record<State,State[]>={QUEUED:['DISPATCHING','SYSTEM_ERROR'],DISPATCHING:['RUNNING','SYSTEM_ERROR'],RUNNING:['CHECKING','SYSTEM_ERROR'],CHECKING:['COMPLETED','SYSTEM_ERROR'],COMPLETED:[],SYSTEM_ERROR:[]};
export function transition(state:State,next:State):State{if(!edges[state].includes(next))throw Error('INVALID_TRANSITION');return next;}
export function canPublish(checks:Record<string,{status:string;evidence:string[]}>,guided=false):boolean{return ['content','reference','checker','tests','rights','owner_approval',...(guided?['guided_render','guided_review']:[])].every(k=>checks[k]?.status==='passed'&&checks[k].evidence.length>0);}
export function safeSource(source:string):boolean{return source.trim().length>0&&new TextEncoder().encode(source).length<=32768;}
export function learnerEvaluation(e:{id:string;ownerId:string;state:State;verdict:string|null;help:Mode;engineToken?:string;privateCases?:unknown},owner:string){if(e.ownerId!==owner)throw Error('FORBIDDEN');return {id:e.id,state:e.state,verdict:e.verdict,help:e.help};}
export class DisabledEngineAdapter{async submit():Promise<never>{throw Error('ISOLATED_RUNNER_NOT_PROVISIONED');}}
