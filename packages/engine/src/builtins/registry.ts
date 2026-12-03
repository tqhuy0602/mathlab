import type { BuiltinDoc } from '../index';
import type { FormatMode } from '../format';
import type { PlotState } from '../plot';
import { runtime } from '../errors';
import type { MValue, SourcePos } from '../types';
import type { Tick } from '../values';

export interface BuiltinContext {
  pos: SourcePos;
  nargout: number;
  tick: Tick;
  plots: PlotState;
  random(): number;
  normal(): number;
  seed(seed: number): void;
  write(text: string): void;
  input(prompt: string, raw: boolean): MValue;
  invoke(handle: MValue, args: MValue[]): MValue;
  arity(handle: MValue, outputs: boolean): number;
  has(name: string): number;
  isBuiltin(name: string): boolean;
  get(name: string): MValue | undefined;
  set(name: string, value: MValue): void;
  readNumeric(text: string): MValue | undefined;
  symbolDouble(value: Extract<MValue, { type: 'sym' }>): MValue;
  clear(names: string[]): void;
  clc(): void;
  setFormat(mode: FormatMode | 'compact' | 'loose'): void;
  getFormat(): FormatMode;
  names(): string[];
  nargin: number;
  outputs: number;
}

export type Builtin = (args: MValue[], ctx: BuiltinContext) => MValue | MValue[] | void;
export interface Entry { doc: BuiltinDoc; run: Builtin; maxArgs: number }
export type Entries = Record<string, Entry>;

export function registrar(group: BuiltinDoc['group']): {
  entries: Entries;
  add: (name: string, signature: string, description: string, example: string, fn: Builtin, min?: number, max?: number) => void;
} {
  const entries: Entries = Object.create(null);
  return {
    entries,
    add(name, signature, description, example, fn, min = 0, max = Infinity) {
      entries[name] = {
        doc: { name, signature: `${name}(${signature})`, description, example: `${name}(${example})`, group },
        maxArgs: max,
        run(args, ctx) {
          if (args.length < min || args.length > max) {
            runtime(`số đối số của \`${name}\` không hợp lệ. Xem cú pháp \`${name}(${signature})\`.`, ctx.pos, 'argument-count');
          }
          return fn(args, ctx);
        },
      };
    },
  };
}
