// Resistor colour code (4 bands: two digits, multiplier, 5 % gold)
const C=['#17181b','#7a4524','#d0342c','#ee7d26','#f0c419','#2f9a4a','#2f62c9','#8646b8','#8c9198','#f1f2f0'];
export function bandColors(ohms){const v=Math.max(1,Math.round(Number(ohms)||220));if(v<10)return [C[0],C[v],C[0],'#c9a227'];const s=String(v);return [C[+s[0]],C[+s[1]],C[Math.min(9,s.length-2)],'#c9a227'];}
