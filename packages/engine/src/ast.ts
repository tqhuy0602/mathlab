import type { AstNode } from './types';

type Node<K extends string, T = object> = AstNode & { type: K } & T;

export type Expr =
  | Node<'Number', { value: number; imaginary?: boolean }>
  | Node<'String', { value: string }>
  | Node<'Ident', { name: string }>
  | Node<'End' | 'All' | 'Ignore'>
  | Node<'Unary' | 'Transpose', { op: string; operand: Expr }>
  | Node<'Binary', { op: string; left: Expr; right: Expr }>
  | Node<'Range', { first: Expr; step?: Expr; last: Expr }>
  | Node<'Matrix' | 'Cell', { rows: Expr[][] }>
  | Node<'Call' | 'CellIndex', { target: Expr; args: Expr[] }>
  | Node<'Field', { target: Expr; field: string | Expr }>
  | Node<'Anonymous', { params: string[]; body: Expr }>
  | Node<'Handle', { name: string }>;

export type FunctionNode = Node<'Function', { name: string; params: string[]; outputs: string[]; body: Stmt[] }>;
export type Stmt =
  | Node<'Assign', { target: Expr; value: Expr; silent: boolean }>
  | Node<'Expression', { value: Expr; silent: boolean }>
  | Node<'Command', { name: string; args: string[] }>
  | Node<'If', { branches: { cond: Expr; body: Stmt[] }[]; fallback: Stmt[] }>
  | Node<'For', { name: string; range: Expr; body: Stmt[] }>
  | Node<'While', { cond: Expr; body: Stmt[] }>
  | Node<'Switch', { value: Expr; cases: { match: Expr; body: Stmt[] }[]; fallback: Stmt[] }>
  | Node<'Break' | 'Continue' | 'Return'>
  | FunctionNode;

export type Program = Node<'Program', { body: Stmt[] }>;

export const keywords = new Set([
  'if', 'elseif', 'else', 'for', 'while', 'switch', 'case', 'otherwise', 'end',
  'function', 'break', 'continue', 'return',
]);
