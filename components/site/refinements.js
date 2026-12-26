/**
 * Finishing touches on a drawn site page: our icon set instead of emojis,
 * the rupee mark on amounts, and phone mockups scaled from their real size.
 * Safe to run again on the same page.
 */
import { EMOJI, iconSvg } from "./icons";

const all = (sel, root) => Array.from(root.querySelectorAll(sel));

export function refinePage(main) {
  const $$ = (s, e) => all(s, e || main);
/* our icons */
var IC={Home:'<path d="M3 10.5 12 3l9 7.5V21H3z"/>',Entries:'<path d="M4 6h16M4 12h16M4 18h10"/>',Wallets:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/>',Insights:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',Settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>'};
$$('.tabbar span').forEach(function(s){var k=s.textContent.trim();if(IC[k]&&!s.querySelector('svg'))s.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24">'+IC[k]+'</svg>')});
$$('.phone .s-body div').forEach(function(d){if(d.textContent.indexOf('\uD83C\uDFA4')===0)d.innerHTML='<svg class="wa-mic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg> Voice note, 0:04'});

/* our icon set in place of emojis */
(function(){
  var emoji=Object.assign({},EMOJI);
  emoji['\uD83D\uDED2']='salad';emoji['\uD83C\uDF5C']='plate';emoji['\u26A1']='bulb';emoji['\uD83C\uDFE2']='briefcase';
  var re=new RegExp('('+Object.keys(emoji).filter(Boolean).join('|')+')\\uFE0F?','g');
  var walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT),list=[],n;
  while((n=walker.nextNode())){re.lastIndex=0;if(re.test(n.nodeValue))list.push(n)}
  list.forEach(function(n){
    var s=document.createElement('span');
    s.innerHTML=n.nodeValue.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(re,function(m,k){return iconSvg(emoji[k])});
    n.replaceWith.apply(n,Array.prototype.slice.call(s.childNodes));
  });
})();

/* rupee mark, with a space after the sign */
function rupee(t){var m=t.trim().match(/^([\u2212+\u21C4-])?\s*([\d,]+)$/);return m?(m[1]?m[1]+' ':'')+'\u20B9'+m[2]:t}
$$('.phone .ruled .r b,.phone .tile b,.phone .chk b,.phone .cat b,.line .a,.a-led .am').forEach(function(b){b.textContent=rupee(b.textContent)});

}

/* phones keep the real 300px design; the whole thing is scaled */
export function sizePhones(main) {
  all(".phone", main).forEach((p) => {
    p.style.width = p.style.zoom = p.style.maxWidth = "";
    if (!p.offsetParent) return;
    const way = p.closest(".way");
    const to = way ? Math.min(240, way.clientWidth - 14) : Math.max(200, p.offsetWidth);
    p.style.width = "300px";
    p.style.maxWidth = "none";
    p.style.zoom = String(to / 300);
  });
}
