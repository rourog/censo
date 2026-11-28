/* One shared appearance budget for festive people and deer. Pets and clinicians are ordinary. */
export const isSpecialCast=cast=>!!(cast.holiday||cast.special);
export function canUseCast(actors,actor,cast){
  return !actors.some(other=>other!==actor&&(other.cast.file===cast.file||
    (isSpecialCast(cast)&&isSpecialCast(other.cast)&&other.state!=='inside'&&other.node?.hidden!==true)));
}
