// Tokens -> syntax tree. Types are looked up while parsing, because C++ cannot be read without knowing which
// names are types; everything else (names, argument counts, conversions) is checked in check.mjs.
import { CodeError } from './types.mjs';
import { tokenize } from './tokenizer.mjs';
import { suggest } from './suggest.mjs';

const BINARY = {
  '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7,
  '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10
};
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
const QUALIFIERS = new Set(['const', 'static', 'volatile', 'constexpr', 'inline', 'extern', 'register', 'PROGMEM', 'IRAM_ATTR',
  'ICACHE_RAM_ATTR', 'RTC_DATA_ATTR']);
const BASIC = new Set(['void', 'int', 'long', 'short', 'char', 'float', 'double', 'bool', 'boolean', 'byte', 'word', 'String',
  'uint8_t', 'int8_t', 'uint16_t', 'int16_t', 'uint32_t', 'int32_t', 'uint64_t', 'int64_t', 'size_t', 'unsigned', 'signed',
  '__FlashStringHelper']);
// These are only names defined by Arduino.h, so a sketch may use them for a variable: char word[8];
const ALIASES = new Set(['boolean', 'byte', 'word']);
const KEYWORDS = new Set(['if', 'else', 'while', 'do', 'for', 'return', 'break', 'continue', 'switch', 'case', 'default',
  'struct', 'enum', 'typedef', 'class', 'template', 'new', 'delete', 'goto', 'try', 'throw', 'namespace', 'using', 'sizeof',
  'static_cast', 'union', 'auto', ...BASIC, ...QUALIFIERS]);
const NOT_SUPPORTED = {
  class: 'Your own classes are not supported in this simulator; use a struct and functions',
  template: 'Templates are not supported in this simulator; write the function for one type',
  new: '"new" and "delete" are not supported in this simulator; use an array with a fixed size',
  delete: '"new" and "delete" are not supported in this simulator; use an array with a fixed size',
  union: '"union" is not supported in this simulator',
  goto: '"goto" is not supported in this simulator; use a loop or a function',
  namespace: '"namespace" is not supported in this simulator',
  try: '"try" does not exist in Arduino sketches'
};

// Words of a basic type -> type object of the board, for example ['unsigned','long']
function basicType(T, words) {
  const rest = words.filter(w => w !== 'int' && w !== 'signed' && w !== 'unsigned');
  const unsigned = words.includes('unsigned');
  const name = rest.join(' ');
  switch (name) {
    case '': return unsigned ? T.uint : T.int;
    case 'long': return unsigned ? T.ulong : T.long;
    case 'long long': return unsigned ? T.ullong : T.llong;
    case 'short': return unsigned ? T.ushort : T.short;
    case 'char': return unsigned ? T.u8 : words.includes('signed') ? T.i8 : T.char;
  }
  if (unsigned || words.includes('signed')) return null;
  return {
    byte: T.u8, uint8_t: T.u8, int8_t: T.i8, word: T.u16, uint16_t: T.u16, int16_t: T.i16, uint32_t: T.u32, int32_t: T.i32,
    size_t: T.uint, uint64_t: T.ullong, int64_t: T.llong, float: T.float, double: T.double, 'long double': T.double,
    bool: T.bool, boolean: T.bool, void: T.void, String: T.string, __FlashStringHelper: T.char
  }[name] || null;
}

// env: {T: types of the board, types: Map name -> class/struct/enum type, board, includes: [] (filled here)}
export function parse(source, env) {
  const { T, types } = env;
  const tokens = tokenize(source, { board: env.board, includes: env.includes });
  env.checkIncludes?.(); // a wrong #include explains most of the errors that would follow
  const functions = new Map(), items = [], prototypes = new Map();
  const reused = new Set(); // names from ALIASES that this sketch uses for a variable
  const isBasic = word => BASIC.has(word) && !reused.has(word);
  let p = 0, lambdas = 0, insideFunction = false;

  const peek = (o = 0) => tokens[Math.min(p + o, tokens.length - 1)];
  const next = () => tokens[p < tokens.length - 1 ? p++ : p];
  const is = (value, o = 0) => {
    const t = peek(o);
    return (t.type === 'p' || t.type === 'id' || t.type === 'eof') && t.value === value;
  };
  const shown = t => (t.type === 'num' ? t.text ?? t.value : t.type === 'char' ? String.fromCharCode(t.value) : t.value);

  // A #define with a stray ";" or "=" breaks the line where the name is used: point at the #define itself
  function macroTrouble(t) {
    if (!t.macro || t.type !== 'p') return null;
    if (t.value === ';') return new CodeError(`Remove the ";" at the end of #define ${t.macro}: it is copied into every place where the name is used`, t.macroLine, 1);
    if (t.value === '=') return new CodeError(`Remove the "=" from #define ${t.macro}: write only the name and the value`, t.macroLine, 1);
    return null;
  }
  const error = (message, t = peek()) => macroTrouble(t) || new CodeError(message, t.line, t.col);
  function expect(value) {
    if (is(value)) return next();
    const trouble = macroTrouble(peek()) || macroTrouble(tokens[p - 1] || peek());
    if (trouble) throw trouble;
    if (value === ';') {
      const previous = tokens[p - 1] || peek();
      const width = previous.type === 'str' || previous.type === 'char' ? String(previous.value).length + 2 : String(shown(previous)).length;
      throw new CodeError('Expected ";" at the end of this line', previous.line, previous.col + width);
    }
    throw error(`Expected "${value}" before "${shown(peek())}"`);
  }
  function name(message) {
    const t = next();
    if (t.type !== 'id' || (KEYWORDS.has(t.value) && !ALIASES.has(t.value))) throw error(message, t);
    if (ALIASES.has(t.value)) reused.add(t.value);
    return t;
  }

  // ---------- types ----------
  // A::B is read as one name
  function scopedName(o = 0) {
    let text = peek(o).value, length = 1;
    while (is('::', o + length) && peek(o + length + 1).type === 'id') {
      text += '::' + peek(o + length + 1).value;
      length += 2;
    }
    return { text, length };
  }
  function isTypeStart(o = 0) {
    const t = peek(o);
    if (t.type !== 'id') return false;
    if (isBasic(t.value) || QUALIFIERS.has(t.value) || t.value === 'auto') return true;
    if ((t.value === 'struct' || t.value === 'enum') && peek(o + 1).type === 'id') return true;
    return types.has(scopedName(o).text);
  }
  // Inside a function `State(2)` or `DateTime(…)` starts a value, `State s` starts a declaration
  function isDeclarationStart() {
    if (!isTypeStart()) return false;
    const t = peek();
    if (isBasic(t.value)) return !is('(', 1);
    if (QUALIFIERS.has(t.value) || t.value === 'auto' || t.value === 'struct' || t.value === 'enum') return true;
    const { length } = scopedName();
    const after = peek(length);
    return after.type === 'id' || is('&', length) || is('*', length);
  }

  function unknownType(t) {
    const guess = suggest(t.value, [...BASIC, ...types.keys(), 'const', 'static']);
    const library = env.unknownLibrary?.();
    if (guess) return error(`"${t.value}" is not a type. Did you mean "${guess}"?`, t);
    if (library) return error(`"${t.value}" is not known here: the simulator does not have the library <${library}>`, t);
    return error(`"${t.value}" is not a type the simulator knows. Check the spelling, or the #include line of its library.`, t);
  }

  // type with its qualifiers, without * and &
  function specifier() {
    const start = peek(), words = [];
    const spec = { type: null, isConst: false, isStatic: false, isAuto: false, line: start.line, col: start.col };
    for (;;) {
      const t = peek();
      if (t.type !== 'id') break;
      if (QUALIFIERS.has(t.value)) {
        if (t.value === 'const' || t.value === 'constexpr') spec.isConst = true;
        if (t.value === 'static') spec.isStatic = true;
        if (t.value === 'PROGMEM') spec.progmem = true;
        if (t.value === 'extern') throw error('"extern" is not needed: the simulator reads one file');
        next();
      } else if (spec.type) break;
      else if (words.length && (ALIASES.has(t.value) || ALIASES.has(words[0]))) break;
      else if (isBasic(t.value)) words.push(next().value);
      else if (words.length) break;
      else if (t.value === 'auto') { next(); spec.isAuto = true; spec.type = T.int; }
      else if ((t.value === 'struct' || t.value === 'enum') && types.has(peek(1).value)) next();
      else {
        const scoped = scopedName();
        if (!types.has(scoped.text)) break;
        p += scoped.length;
        spec.type = types.get(scoped.text);
      }
    }
    if (words.length) {
      spec.type = basicType(T, words);
      if (!spec.type) throw error(`Unknown type "${words.join(' ')}"`, start);
    }
    if (!spec.type) {
      if (peek().type === 'id' && peek(1).type === 'id') throw unknownType(peek());
      throw error('Expected a type');
    }
    return spec;
  }

  // [*|&] name [sizes] of one variable or parameter
  function declarator(spec, message, isParameter = false) {
    const d = { ...spec, ref: false, dims: null };
    if (is('*') || is('&')) {
      const mark = next();
      while (is('const')) { next(); d.pointerConst = true; }
      if (mark.value === '*') {
        if (spec.type.char) {
          // const char *p: the text is constant, the pointer itself may move
          d.type = spec.isConst ? T.cstr : { ...T.cstr, name: 'char*' };
          d.readOnlyText = spec.isConst;
          d.isConst = !!d.pointerConst;
        } else if (isParameter && (spec.type.kind === 'struct' || spec.type.kind === 'class')) d.ref = d.pointer = true;
        else if (isParameter && (spec.type.kind === 'int' || spec.type.kind === 'float' || spec.type.kind === 'bool')) d.dims = [null];
        else throw new CodeError('Pointers are not supported in this simulator', mark.line, mark.col);
        if (is('*')) throw new CodeError('Pointers are not supported in this simulator', peek().line, peek().col);
        if (is('&')) { next(); d.ref = true; }
      } else d.ref = true;
    }
    if (is('(') && is('*', 1)) throw error('Function pointers are not supported in this simulator; use switch to choose a function');
    const t = name(message);
    Object.assign(d, { name: t.value, line: t.line, col: t.col });
    while (is('[')) {
      next();
      (d.dims ||= []).push(is(']') ? null : expression());
      expect(']');
    }
    while (is('PROGMEM')) { next(); d.progmem = true; }
    return d;
  }

  // ---------- expressions ----------
  const node = (k, t, fields) => ({ k, ...fields, line: t.line, col: t.col });
  function argumentList() {
    const args = [];
    if (!is(')')) do args.push(assignment()); while (is(',') && next());
    expect(')');
    return args;
  }
  // { a, b, {c, d} }
  function list() {
    const t = expect('{'), items = [];
    while (!is('}')) {
      if (is('.') && peek(1).type === 'id') throw error('Write the values in the order of the struct fields, without .name =');
      items.push(is('{') ? list() : assignment());
      if (!is(',')) break;
      next();
    }
    expect('}');
    return node('list', t, { items });
  }
  function lambda() {
    const t = next();
    while (!is(']')) {
      if (peek().type === 'eof') throw error('Expected "]"', t);
      next();
    }
    next();
    const fn = { name: 'function' + (++lambdas) + ' ', type: T.void, params: [], line: t.line, col: t.col, lambda: true };
    if (is('(')) { next(); fn.params = parameters(); }
    const outer = insideFunction;
    insideFunction = true;
    fn.body = block();
    insideFunction = outer;
    functions.set(fn.name, fn);
    return node('id', t, { name: fn.name });
  }

  function primary() {
    const t = next();
    if (t.type === 'num') {
      return node('num', t, { v: t.value, float: t.float, unsigned: t.unsigned, long: t.long, base: t.base });
    }
    if (t.type === 'str') return node('str', t, { v: t.value });
    if (t.type === 'char') return node('char', t, { v: t.value });
    if (t.type === 'id') {
      switch (t.value) {
        case 'true': case 'false': return node('num', t, { v: t.value === 'true' ? 1 : 0, bool: true });
        case 'nullptr': case 'NULL': return node('num', t, { v: 0, isNull: true });
        case 'sizeof': {
          if (!is('(')) return node('sizeof', t, { e: unary() });
          expect('(');
          const isType = isTypeStart() && !(types.has(peek().value) && is('(', 1));
          const result = isType ? node('sizeof', t, { type: castType() }) : node('sizeof', t, { e: expression() });
          expect(')');
          return result;
        }
        case 'static_cast': case 'reinterpret_cast': case 'const_cast': {
          expect('<');
          const type = castType();
          expect('>');
          expect('(');
          const a = expression();
          expect(')');
          return node('cast', t, { type, a, args: [a] });
        }
      }
      if (NOT_SUPPORTED[t.value]) throw error(NOT_SUPPORTED[t.value], t);
      p--;
      if (isTypeStart()) {
        const { length } = scopedName();
        if (is('(', length)) {
          const { type } = specifier();
          expect('(');
          const args = argumentList();
          return node('cast', t, { type, a: args[0], args });
        }
        if (is('{', length)) {
          const { type } = specifier();
          return node('compound', t, { type, list: list() });
        }
        throw error(`Unexpected "${t.value}"`, t);
      }
      const scoped = scopedName();
      p += scoped.length;
      if (KEYWORDS.has(scoped.text) && !reused.has(scoped.text)) throw error(`Unexpected "${t.value}"`, t);
      return node('id', t, { name: scoped.text });
    }
    if (is2(t, '(')) {
      if (isTypeStart() && !(types.has(peek().value) && (is('(', scopedName().length) || is('{', scopedName().length)))) {
        const type = castType();
        expect(')');
        return node('cast', t, { type, a: unary(), prefix: true });
      }
      const e = expression();
      expect(')');
      return { ...e, parens: true };
    }
    if (is2(t, '[')) { p--; return lambda(); }
    if (is2(t, '{')) throw new CodeError('A {…} list can only be used to fill an array when it is declared', t.line, t.col);
    if (t.type === 'eof') throw new CodeError('The code ends too early: is a "}" or ")" missing?', t.line, t.col);
    throw error(`Unexpected "${t.value}"`, t);
  }
  const is2 = (t, value) => t.type === 'p' && t.value === value;
  // the type inside (…) of a cast or sizeof
  function castType() {
    const spec = specifier();
    let type = spec.type;
    while (is('*') || is('&') || is('const')) {
      const t = next();
      if (t.value !== '*') continue;
      if (type.char) type = T.cstr;
      else throw new CodeError('Pointers are not supported in this simulator', t.line, t.col);
    }
    return type;
  }

  function postfix() {
    let e = primary();
    for (;;) {
      const t = peek();
      if (is('(')) {
        next();
        if (e.k !== 'id' && e.k !== 'member') throw new CodeError('Only functions can be called', t.line, t.col);
        e = { k: 'call', f: e, args: argumentList(), line: e.line, col: e.col };
      } else if (is('[')) {
        next();
        const i = expression();
        expect(']');
        e = node('index', t, { a: e, i });
      } else if (is('.') || is('->')) {
        next();
        const member = next();
        if (member.type !== 'id') throw error('Expected a name after "."', member);
        e = node('member', member, { obj: e, prop: member.value, arrow: t.value === '->' });
      } else if (is('++') || is('--')) {
        next();
        e = node('post', t, { op: t.value, a: e });
      } else if (is('::')) throw error('"::" is not supported in this simulator');
      else return e;
    }
  }
  function unary() {
    const t = peek();
    if (t.type === 'p') {
      if (['!', '~', '-', '+'].includes(t.value)) { next(); return node('un', t, { op: t.value, a: unary() }); }
      if (t.value === '++' || t.value === '--') { next(); return node('pre', t, { op: t.value, a: unary() }); }
      if (t.value === '&') { next(); return node('addr', t, { a: unary() }); }
      if (t.value === '*') { next(); return node('deref', t, { a: unary() }); }
    }
    return postfix();
  }
  function binary(min) {
    let a = unary();
    for (;;) {
      const t = peek(), precedence = t.type === 'p' ? BINARY[t.value] : undefined;
      if (!precedence || precedence < min) return a;
      next();
      const b = binary(precedence + 1);
      a = node(t.value === '&&' || t.value === '||' ? 'log' : 'bin', t, { op: t.value, a, b });
    }
  }
  function ternary() {
    const c = binary(1);
    if (!is('?')) return c;
    const t = next();
    const a = assignment();
    expect(':');
    return node('cond', t, { c, a, b: assignment() });
  }
  function assignment() {
    const left = ternary(), t = peek();
    if (t.type !== 'p' || !ASSIGN.has(t.value)) return left;
    if (macroTrouble(t)) throw macroTrouble(t);
    next();
    if (!['id', 'index', 'member', 'deref'].includes(left.k)) throw new CodeError('Only variables can be assigned', t.line, t.col);
    return node('assign', t, { op: t.value, target: left, value: is('{') ? list() : assignment() });
  }
  function expression() {
    let e = assignment();
    while (is(',')) {
      const t = next();
      e = node('comma', t, { a: e, b: assignment() });
    }
    return e;
  }

  // ---------- declarations ----------
  // One variable after its type: name [sizes] [= value | {values} | (constructor values)]
  function variable(spec) {
    const d = declarator(spec, 'Expected a variable name');
    if (is('=')) {
      next();
      d.init = is('{') ? list() : assignment();
    } else if (is('{')) d.init = list();
    else if (is('(')) {
      const t = next();
      d.args = argumentList();
      if (d.type.kind === 'string') {
        d.init = node('cast', t, { type: T.string, a: d.args[0], args: d.args });
        d.args = null;
      } else if (d.type.kind !== 'class') {
        if (d.args.length !== 1) throw error('Expected ";" at the end of this line', t);
        d.init = d.args[0];
        d.args = null;
      }
    }
    return d;
  }
  function declaration(spec) {
    const start = peek(), vars = [variable(spec)];
    while (is(',')) { next(); vars.push(variable(spec)); }
    expect(';');
    return { k: 'decl', items: vars, line: spec.line ?? start.line, col: spec.col ?? start.col };
  }

  function structBody(typeName, t) {
    expect('{');
    const type = { kind: 'struct', name: typeName, fields: [], line: t.line, col: t.col };
    if (typeName) types.set(typeName, type);
    while (!is('}')) {
      if (peek().type === 'eof') throw new CodeError('A "{" is never closed: add a "}"', t.line, t.col);
      if (['public', 'private', 'protected'].includes(peek().value) && is(':', 1)) throw error(NOT_SUPPORTED.class);
      const spec = specifier();
      if (is('(')) throw error('Functions inside a struct are not supported; write a function that takes the struct as a parameter');
      do {
        const field = declarator(spec, 'Expected a variable name');
        if (is('(')) throw error('Functions inside a struct are not supported; write a function that takes the struct as a parameter');
        if (is(':')) throw error('Bit fields (name : bits) are not supported; use a normal variable');
        if (is('=')) { next(); field.init = is('{') ? list() : assignment(); } else if (is('{')) field.init = list();
        type.fields.push(field);
      } while (is(',') && next());
      expect(';');
    }
    next();
    return type;
  }
  function enumBody(typeName, scoped, t, base) {
    expect('{');
    const type = { ...(base || T.int), char: undefined, name: typeName || 'enum', isEnum: !!typeName, scoped };
    if (typeName) types.set(typeName, type);
    const values = [];
    while (!is('}')) {
      const v = name('Expected a name');
      const entry = { name: v.value, line: v.line, col: v.col, value: null };
      if (is('=')) { next(); entry.value = ternary(); }
      values.push(entry);
      if (!is(',')) break;
      next();
    }
    expect('}');
    return { k: 'enum', type, values, scoped, line: t.line, col: t.col };
  }
  // struct …; enum …; typedef …; using …;  Returns statements (the definition, then variables declared with it).
  function typeDefinition() {
    const t = next();
    if (t.value === 'using') {
      const alias = name('Expected a name');
      expect('=');
      types.set(alias.value, castType());
      expect(';');
      return [];
    }
    if (t.value === 'typedef') {
      if (!((is('struct') || is('enum')) && (is('{', 1) || is('{', 2)))) {
        const spec = specifier();
        if (is('(')) throw error('Function pointers are not supported in this simulator; use switch to choose a function');
        const d = declarator(spec, 'Expected a name');
        if (d.dims) throw error('typedef of an array is not supported; write the size at each variable', d);
        types.set(d.name, d.type);
        expect(';');
        return [];
      }
      const kind = next();
      if (peek().type === 'id') next();
      const alias = tokenAfterBody();
      const definition = kind.value === 'struct'
        ? { k: 'struct', type: structBody(alias, kind), line: kind.line, col: kind.col }
        : enumBody(alias, false, kind);
      name('Expected a name');
      expect(';');
      return [definition];
    }
    let scoped = false;
    if (t.value === 'enum' && (is('class') || is('struct'))) { next(); scoped = true; }
    const typeName = peek().type === 'id' ? name('Expected a name').value : null;
    let base = null;
    if (t.value === 'enum' && is(':')) { next(); base = specifier().type; }
    if (t.value === 'struct' && is(':')) throw error(NOT_SUPPORTED.class);
    const definition = t.value === 'struct'
      ? { k: 'struct', type: structBody(typeName, t), line: t.line, col: t.col }
      : enumBody(typeName, scoped, t, base);
    if (is(';')) { next(); return [definition]; }
    if (peek().type !== 'id' || isTypeStart()) expect(';');
    return [definition, declaration({ type: definition.type, isConst: false, isStatic: false, isAuto: false, line: t.line, col: t.col })];
  }
  // name after the closing brace of `typedef struct { … } Name;`
  function tokenAfterBody() {
    let depth = 0;
    for (let q = p; q < tokens.length; q++) {
      const t = tokens[q];
      if (t.type !== 'p') continue;
      if (t.value === '{') depth++;
      else if (t.value === '}' && --depth === 0) return tokens[q + 1]?.type === 'id' ? tokens[q + 1].value : null;
    }
    throw error('A "{" is never closed: add a "}"');
  }
  const isTypeDefinition = () => {
    if (is('typedef') || is('using')) return true;
    if (is('struct')) return is('{', 1) || (peek(1).type === 'id' && (is('{', 2) || is(':', 2)));
    if (!is('enum')) return false;
    return is('{', 1) || is('class', 1) || is('struct', 1) || is(':', 1) || is('{', 2) || is(':', 2);
  };

  // ---------- statements ----------
  function statement() {
    const t = peek();
    if (is('{')) return block();
    if (is(';')) { next(); return { k: 'empty', line: t.line, col: t.col }; }
    if (t.type === 'id') {
      switch (t.value) {
        case 'if': {
          next();
          expect('(');
          const c = expression();
          expect(')');
          const a = statement();
          let b = null;
          if (is('else')) { next(); b = statement(); }
          return node('if', t, { c, a, b });
        }
        case 'while': {
          next();
          expect('(');
          const c = expression();
          expect(')');
          return node('while', t, { c, body: statement() });
        }
        case 'do': {
          next();
          const body = statement();
          if (!is('while')) throw error('Expected "while" after the do { } block');
          const w = next();
          expect('(');
          const c = expression();
          expect(')');
          expect(';');
          return node('dowhile', t, { c, body, testLine: w.line });
        }
        case 'for': return forStatement();
        case 'return': {
          next();
          const e = is(';') ? null : is('{') ? list() : expression();
          expect(';');
          return node('ret', t, { e });
        }
        case 'break': next(); expect(';'); return node('brk', t);
        case 'continue': next(); expect(';'); return node('cont', t);
        case 'switch': return switchStatement();
        case 'else': throw error('"else" without a matching "if" (check the braces before it)');
        case 'case': case 'default': throw error(`"${t.value}" can only be used inside switch { }`);
      }
      if (isTypeDefinition()) return { k: 'group', body: typeDefinition(), line: t.line, col: t.col };
      if (NOT_SUPPORTED[t.value]) throw error(NOT_SUPPORTED[t.value]);
      if (isDeclarationStart()) {
        const spec = specifier();
        if (peek().type === 'id' && is('(', 1) && looksLikeFunction(spec, 1)) {
          throw error(`"${peek().value}()" starts inside another function. Is a "}" missing above it?`);
        }
        return declaration(spec);
      }
      // two names side by side on one line can only be a declaration with an unknown type
      if (peek(1).type === 'id' && peek(1).line === t.line && !KEYWORDS.has(peek(1).value)) throw unknownType(t);
      const lower = t.value.toLowerCase();
      if (t.value !== lower && ['if', 'while', 'for', 'switch', 'return', 'else', 'do'].includes(lower) && !functions.has(t.value)) {
        throw error(`Write "${lower}" in small letters, not "${t.value}"`);
      }
    }
    const e = expression();
    if (is('{') && e.k === 'call') throw error(`Expected ";" at the end of this line`, tokens[p - 1]);
    expect(';');
    return { k: 'expr', e, line: t.line, col: t.col };
  }
  function forStatement() {
    const t = next();
    expect('(');
    let init = null;
    if (is(';')) next();
    else if (isDeclarationStart()) {
      const spec = specifier();
      const start = p;
      const d = declarator(spec, 'Expected a variable name');
      if (is(':')) {
        next();
        const e = expression();
        expect(')');
        return node('range', t, { d, e, body: statement() });
      }
      p = start;
      init = declaration(spec);
    } else {
      init = { k: 'expr', e: expression(), line: t.line, col: t.col };
      expect(';');
    }
    const c = is(';') ? null : expression();
    expect(';');
    const step = is(')') ? null : expression();
    expect(')');
    return node('for', t, { init, c, step, body: statement() });
  }
  function switchStatement() {
    const t = next();
    expect('(');
    const e = expression();
    expect(')');
    const open = expect('{'), cases = [];
    while (!is('}')) {
      if (peek().type === 'eof') throw new CodeError('A "{" is never closed: add a "}"', open.line, open.col);
      if (is('case') || is('default')) {
        const c = next();
        const test = c.value === 'case' ? ternary() : null;
        expect(':');
        cases.push({ test, body: [], line: c.line, col: c.col });
      } else {
        if (!cases.length) throw error('Expected "case" inside switch');
        cases[cases.length - 1].body.push(statement());
      }
    }
    next();
    return node('switch', t, { e, cases });
  }
  function block() {
    const t = expect('{'), body = [];
    while (!is('}')) {
      if (peek().type === 'eof') throw new CodeError('A "{" is never closed: add a "}"', t.line, t.col);
      body.push(statement());
    }
    const end = next();
    return { k: 'block', body, line: t.line, col: t.col, endLine: end.line };
  }

  // ---------- functions ----------
  // `Type name(` : a function (parameters are types, or nothing) or an object with constructor values?
  function looksLikeFunction(spec, o) {
    if (is(')', o + 1)) return true;
    if (spec.type.kind !== 'class' && spec.type.kind !== 'string') {
      return !(insideFunction && !isTypeStart(o + 1)); // int x(5); is legal, though rare
    }
    if (!isTypeStart(o + 1)) return false;
    const { length } = scopedName(o + 1);
    return !is('(', o + 1 + length) && !is('{', o + 1 + length);
  }
  function parameters() {
    const params = [];
    if (is('void') && is(')', 1)) next();
    if (!is(')')) {
      do {
        const spec = specifier();
        if (is(',') || is(')')) { params.push({ ...spec, name: '', line: peek().line, col: peek().col }); continue; } // prototype
        const d = declarator(spec, 'Expected a parameter name', true);
        if (is('=')) { next(); d.init = assignment(); }
        params.push(d);
      } while (is(',') && next());
    }
    expect(')');
    return params;
  }
  function functionDefinition(spec) {
    let type = spec.type;
    if (is('*')) {
      if (!type.char) throw new CodeError('Pointers are not supported in this simulator', peek().line, peek().col);
      next();
      type = T.cstr;
    } else if (is('&')) next();
    const t = name('Expected a name');
    expect('(');
    const params = parameters();
    if (is(';')) { next(); prototypes.set(t.value, params); return; }
    if (functions.has(t.value)) throw new CodeError(`The function "${t.value}" is defined twice`, t.line, t.col);
    if (!is('{')) throw error(`Expected "{" after ${t.value}(…)`);
    const unnamed = params.find(prm => !prm.name);
    if (unnamed) throw new CodeError('Expected a parameter name', unnamed.line, unnamed.col);
    // default values may stand in the prototype
    prototypes.get(t.value)?.forEach((prm, i) => { if (prm.init && params[i] && !params[i].init) params[i].init = prm.init; });
    const fn = { name: t.value, type, params, line: t.line, col: t.col };
    functions.set(t.value, fn);
    insideFunction = true;
    fn.body = block();
    insideFunction = false;
  }

  // ---------- the file ----------
  while (peek().type !== 'eof') {
    const t = peek();
    if (is(';')) { next(); continue; }
    if (isTypeDefinition()) { items.push(...typeDefinition()); continue; }
    if (t.type === 'id' && NOT_SUPPORTED[t.value]) throw error(NOT_SUPPORTED[t.value]);
    if (is('}')) throw error('There is one "}" too many: the function above is already closed');
    if (!isTypeStart()) {
      if (t.type === 'id' && peek(1).type === 'id') throw unknownType(t);
      if (t.type === 'id' && is('(', 1)) {
        let q = 1, depth = 0;
        do { if (is('(', q)) depth++; if (is(')', q)) depth--; q++; } while (depth && peek(q).type !== 'eof');
        if (is('{', q)) throw error(`Write the type before the name of the function, for example void ${t.value}()`);
        throw error(`"${t.value}(…)" stands outside every function: move it into setup() or loop()`);
      }
      if (t.type === 'id' && ['if', 'for', 'while', 'switch', 'do', 'return'].includes(t.value) || (t.type === 'id' && (is('.', 1) || is('=', 1) || is('++', 1) || is('+=', 1)))) {
        throw error(`"${t.value}" stands outside every function: move it into setup() or loop(), and check the braces above it`);
      }
      throw error(`Expected a declaration or a function here, not "${shown(t)}"`);
    }
    const spec = specifier();
    let o = 0;
    while (is('*', o) || is('&', o) || is('const', o)) o++;
    if (peek(o).type === 'id' && is('(', o + 1) && looksLikeFunction(spec, o + 1)) functionDefinition(spec);
    else if (spec.type.kind === 'void' && peek(o).type === 'id' && is('{', o + 1)) {
      throw error(`The ( ) is missing: write void ${peek(o).value}() {`, peek(o));
    }
    else items.push(declaration(spec));
  }
  return { items, functions };
}
