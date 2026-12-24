export class ApiError extends Error {
  status:number
  code:string
  constructor(status:number,code:string,message:string){super(message);this.name='ApiError';this.status=status;this.code=code}
}
function cookie(name:string){return document.cookie.split(';').map(x=>x.trim()).find(x=>x.startsWith(`${name}=`))?.slice(name.length+1)??''}
export async function apiRequest<T=any>(path:string,init:RequestInit={}){
  const method=(init.method??'GET').toUpperCase(),headers=new Headers(init.headers)
  if(init.body&&!headers.has('content-type'))headers.set('content-type','application/json')
  if(['POST','PATCH','PUT','DELETE'].includes(method)&&cookie('tadarus_csrf'))headers.set('x-csrf-token',decodeURIComponent(cookie('tadarus_csrf')))
  let response:Response
  try{response=await fetch(path,{...init,method,headers,credentials:'same-origin'})}catch{throw new ApiError(0,'NETWORK_ERROR','The development API could not be reached. Check that the backend is running and try again.')}
  if(response.status===204)return undefined as T
  const data=await response.json().catch(()=>null)
  if(!response.ok){const e=data?.error??{};if(response.status===401)window.dispatchEvent(new CustomEvent('tadarus:session-expired'));throw new ApiError(response.status,e.code??'REQUEST_FAILED',e.message??'The request could not be completed.')}
  return data as T
}
export function apiJson<T=any>(path:string,method:string,body?:unknown){return apiRequest<T>(path,{method,body:body===undefined?undefined:JSON.stringify(body)})}
export function getDevelopmentCode(email:string){return apiRequest<{email:string;code:string;expires_at:string}>(`/api/dev/mailbox?email=${encodeURIComponent(email)}`)}
