// The drawing code of the model (GLSL) -> TSL, the shader language of three.js's WebGPU renderer.
import Transpiler from 'three/addons/transpiler/Transpiler.js'; import GLSLDecoder from 'three/addons/transpiler/GLSLDecoder.js'; import TSLEncoder from 'three/addons/transpiler/TSLEncoder.js';
import {strip,braces} from './norm.mjs';
class Enc extends TSLEncoder {
  emitVariables(node, isRoot = true){                       // every GLSL variable is a real variable: worked out once, where it stands
    const {name, type, value, next} = node; let v;
    if(value){ v = this.emitExpression(value); if(value.isNumericExpression || value.isNumber || /^-?\s*[\d.]+(e-?\d+)?$/.test(v)){ v = `${type}( ${v} )`; this.addImport(type); } else if(type === 'float' || type === 'int'){ v = `${type}( ${v} )`; this.addImport(type); } }
    else { this.addImport(type); v = type === 'float' || type === 'int' ? `${type}( 0 )` : `${type}( 0 )`; }
    return `${isRoot ? 'const ' : ''}${name} = ${v}.toVar()` + (next ? ', ' + this.emitVariables(next, false) : '');
  }
  emitExpression(node, output = null){
    if(node.isUnary && node.type === '-'){ this.addImport('float'); if(node.expression.isNumber) return node.expression.type === 'int' ? `int( ${-node.expression.value} )` : `float( ${-node.expression.value} )`; const e = this.emitExpression(node.expression); return `${e}.negate()`; }
    if(node.isOperator && node.isNumericExpression){ this.addImport('float'); return `float( ${this.num(node)} )`; }
    return super.emitExpression(node, output);
  }
  num(n){ return n.isNumber ? String(Number(n.value)) : n.isUnary ? '-(' + this.num(n.expression) + ')' : '(' + this.num(n.left) + n.type + this.num(n.right) + ')'; }
}
// inline: names of functions that read something of the point being drawn; they are written out at the place of the call
export function conv(glsl, {inline = [], arrays = [], provided = []} = {}){
  let s = new Transpiler(new GLSLDecoder(), new Enc()).parse(braces(strip(glsl).replace(/\btime\b/g, 'tim')));
  const im = /import \{ ([^}]*) \} from 'three\/tsl';/.exec(s), names = im[1].split(', ').filter(n => !provided.includes(n));
  s = s.slice(im.index + im[0].length).replace(/\/\/ Polyfills[\s\S]*?(?=export const)/, '');
  for(const a of arrays) s = s.replace(new RegExp(`\\b${a}\\[ (\\d) \\]`, 'g'), `${a}.element( $1 )`);
  for(const f of inline) s = s.replace(new RegExp(`(export const ${f} = [\\s\\S]*?\\n\\})(, \\{[^}]*\\})( \\);)`), '$1$3');
  return {names, code:s};
}
