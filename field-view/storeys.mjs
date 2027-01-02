// IFC building storeys in DS3_TalTech_V4. The numeric URL level is a
// stable array key. The first space (ID 1) belongs to the basement.
export const storeys=Object.freeze([
  {key:1,code:'B1',elevation:-3.5,ifc:'+Kelder'},
  {key:2,code:'1F',elevation:0,ifc:'1. korrus'},
  {key:3,code:'2F',elevation:4.9,ifc:'2. korrus'},
  {key:4,code:'3F',elevation:9.8,ifc:'3. korrus'}
].map(Object.freeze))
export const levels=storeys.map(s=>s.key)
export function storeyName(key,t){
  const info=storeys[key-1]
  if(!info)return ''
  return key===1?t(['지하 1층','Basement','地下1階']):t(['{0}층','Level {0}','{0}階'],key-1)
}
