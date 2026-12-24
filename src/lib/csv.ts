export function toCsv(rows:Record<string,unknown>[]) {
  if(!rows.length)return ''
  const headers=Object.keys(rows[0])
  const cell=(value:unknown)=>{
    let text=value===null||value===undefined?'':value instanceof Date?value.toISOString():typeof value==='object'?JSON.stringify(value):String(value)
    if(/^[=+@\-\t\r]/.test(text))text=`'${text}`
    return /[",\r\n]/.test(text)?`"${text.replace(/"/g,'""')}"`:text
  }
  return [headers.map(cell).join(','),...rows.map(row=>headers.map(key=>cell(row[key])).join(','))].join('\r\n')
}
export function downloadCsv(filename:string,rows:Record<string,unknown>[]) {
  const blob=new Blob(['\uFEFF',toCsv(rows)],{type:'text/csv;charset=utf-8'})
  const url=URL.createObjectURL(blob),anchor=document.createElement('a')
  anchor.href=url;anchor.download=filename;anchor.click();URL.revokeObjectURL(url)
}
