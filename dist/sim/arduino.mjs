// The sketch language of the simulator: a subset of Arduino C++ that runs in the browser.
//
//   const program = compile(source, {board: 'uno' | 'nano' | 'esp32'});   // throws CodeError{message, line, col}
//   const machine = new Machine(program, host);                          // host = runtime.mjs or a small test object
//   const run = machine.run();  run.next();                              // runs until host.clock reaches host.deadline
//
// The parts live in lang/:  tokenizer -> parser -> check (types and friendly errors) -> machine (runs it).
export { CodeError, TYPES, conv, typesFor } from './lang/types.mjs';
export { asText, dtostrf, fmtString, fmtValue, printf } from './lang/text.mjs';
export { tokenize } from './lang/tokenizer.mjs';
export { parse } from './lang/parser.mjs';
export { BUILTINS, CONSTANTS } from './lang/builtins.mjs';
export { compile } from './lang/check.mjs';
export { Machine, STMT_US, showValue } from './lang/machine.mjs';
