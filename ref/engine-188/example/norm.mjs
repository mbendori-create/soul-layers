// GLSL of the model -> a plainer GLSL that three's converter can read: no comments, one declaration per line where needed, braces around every branch
export function strip(s){ return s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,''); }
export function braces(src){
  let i=0; const n=src.length; const ws=()=>{ let a=i; while(i<n&&/\s/.test(src[i])) i++; return src.slice(a,i); };
  const paren=()=>{ let d=0,a=i; do{ if(src[i]==='(') d++; if(src[i]===')') d--; i++; }while(d>0); return src.slice(a,i); };
  const word=()=>{ const m=/^[A-Za-z_]\w*/.exec(src.slice(i,i+40)); return m?m[0]:''; };
  function stmt(){ let o=ws(); const w=word();
    if(src[i]==='{'){ i++; let b='{'; while(ws(),src[i]!=='}') b+=stmt(); i++; return o+b+'}\n'; }
    if(w==='if'){ i+=2; ws(); const c=paren(); let b=stmt().trim(); if(b[0]!=='{') b='{'+b+'}'; let r=o+'if'+c+b; const save=i; ws(); if(word()==='else'){ i+=4; let e=stmt().trim(); if(e[0]!=='{'&&!/^if\b/.test(e)) e='{'+e+'}'; r+=' else '+e; } else i=save; return r+'\n'; }
    if(w==='for'){ i+=3; ws(); const c=paren(); let b=stmt().trim(); if(b[0]!=='{') b='{'+b+'}'; return o+'for'+c+b+'\n'; }
    let a=i,d=0; while(src[i]!==';'||d>0){ if(src[i]==='(') d++; if(src[i]===')') d--; i++; if(i>n) throw new Error('end: '+src.slice(a,a+80)); } i++; return o+src.slice(a,i)+'\n'; }
  let out=''; while(i<n){ // top level: functions and declarations
    out+=ws(); if(i>=n) break; let a=i; while(i<n&&src[i]!==';'&&src[i]!=='{') i++; if(src[i]===';'){ i++; out+=src.slice(a,i)+'\n'; } else { out+=src.slice(a,i); out+=stmt(); } }
  return out; }
