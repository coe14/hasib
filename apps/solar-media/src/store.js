const database=new Promise((resolve,reject)=>{
  const request=indexedDB.open('solara',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('media',{keyPath:'id',autoIncrement:true})
  request.onsuccess=()=>resolve(request.result)
  request.onerror=()=>reject(request.error)
})

async function transaction(mode,operation){
  const db=await database
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('media',mode)
    const request=operation(tx.objectStore('media'))
    tx.oncomplete=()=>resolve(request?.result)
    tx.onabort=()=>reject(tx.error)
  })
}
export const records=async()=>(await transaction('readonly',store=>store.getAll())).reverse()
export const put=items=>transaction('readwrite',store=>items.forEach(item=>store.add(item)))
export const remove=id=>transaction('readwrite',store=>store.delete(id))
