import { isSupabaseConfigured, requireSupabase } from '../lib/supabase';
import { getCurrentUserId } from './auth';
// Upload preparado: bucket privado profile-photos. Se bucket ainda não existir, mantém URI local.
export async function uploadProfilePhoto(uri:string):Promise<string>{
 if(!isSupabaseConfigured) return uri;
 try{
  const userId=await getCurrentUserId();
  const ext=(uri.split('.').pop()?.split('?')[0]||'jpg').toLowerCase();
  const path=`${userId}/profile-${Date.now()}-${Math.random().toString(36).slice(2,10)}.${ext}`;
  const response=await fetch(uri); const blob=await response.blob();
  const {error}=await requireSupabase().storage.from('profile-photos').upload(path,blob,{upsert:true,contentType:blob.type||'image/jpeg'});
  if(error) return uri;
  const {data}=await requireSupabase().storage.from('profile-photos').createSignedUrl(path,60*60*24*365);
  return data?.signedUrl ?? uri;
 }catch{return uri;}
}

export async function uploadProfilePhotos(uris:string[]):Promise<string[]>{
 const uploaded:string[]=[];
 for(const uri of uris) uploaded.push(await uploadProfilePhoto(uri));
 return uploaded;
}
