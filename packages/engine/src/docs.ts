import { graphicsBuiltins } from './builtins/graphics';
import { ioBuiltins } from './builtins/io';
import { mathBuiltins } from './builtins/math';
import { matrixBuiltins } from './builtins/matrix';
import { numericBuiltins } from './builtins/numeric';
import type { Entries } from './builtins/registry';
import { symbolicBuiltins } from './builtins/symbols';
import type { BuiltinDoc } from './index';

export const builtins: Entries = Object.assign(Object.create(null), mathBuiltins, matrixBuiltins, ioBuiltins,
  numericBuiltins, symbolicBuiltins, graphicsBuiltins);

export const builtinDocs: BuiltinDoc[] = Object.values(builtins).map(entry => entry.doc)
  .sort((a, b) => a.name.localeCompare(b.name));
