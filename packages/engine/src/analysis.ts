import type { Expr, Program, Stmt } from './ast';
import { builtins } from './docs';
import type { AstNode } from './types';

export interface AstFeatures {
  nodes: Set<string>;
  calls: Set<string>;
}

type Bindings = Map<string, string | undefined>;

function bind(target: Expr, bindings: Bindings, value?: Expr): void {
  switch (target.type) {
    case 'Ident':
      if (value?.type === 'Handle') bindings.set(target.name, value.name);
      else if (!bindings.has(target.name)) bindings.set(target.name, undefined);
      return;
    case 'Matrix': target.rows[0]?.forEach(part => bind(part, bindings)); return;
    case 'Call': case 'CellIndex': case 'Field': bind(target.target, bindings); return;
  }
}

function bindingsFor(body: Stmt[], initial: string[] = []): Bindings {
  const bindings: Bindings = new Map(initial.map(name => [name, undefined]));
  const pending: AstNode[] = [...body].reverse();
  while (pending.length) {
    const node = pending.pop()! as Stmt;
    if (node.type === 'Function' || (node as AstNode).type === 'Anonymous') continue;
    if (node.type === 'Assign') bind(node.target, bindings, node.value);
    if (node.type === 'For' && !bindings.has(node.name)) bindings.set(node.name, undefined);
    for (let i = node.children.length - 1; i >= 0; i--) pending.push(node.children[i]!);
  }
  return bindings;
}

/** Duyệt AST do parse() trả về, phân biệt lời gọi với chỉ số của biến trong cùng scope. */
export function getAstFeatures(ast: AstNode): AstFeatures {
  const program = ast as Program;
  const nodes = new Set<string>(), calls = new Set<string>();
  const pending: { node: AstNode; bindings: Bindings; bare?: boolean }[] = [
    { node: program, bindings: bindingsFor(program.body) },
  ];
  while (pending.length) {
    const current = pending.pop()!;
    const node = current.node as Stmt | Expr | Program;
    let bindings = current.bindings;
    if (node.type === 'Function') bindings = bindingsFor(node.body, [...node.params, ...node.outputs]);
    if (node.type === 'Anonymous') {
      bindings = new Map(bindings);
      for (const param of node.params) bindings.set(param, undefined);
    }
    if (node.type === 'Call' && node.target.type === 'Ident') {
      const name = node.target.name;
      const tracked = bindings.get(name);
      if (tracked) {
        calls.add(name);
        calls.add(tracked);
        nodes.add('call');
      } else if (bindings.has(name)) nodes.add('index');
      else {
        calls.add(name);
        nodes.add('call');
      }
    } else nodes.add(node.type.toLowerCase());
    if (node.type === 'Command' || node.type === 'Ident' && current.bare &&
      !bindings.has(node.name) && Object.hasOwn(builtins, node.name)) calls.add(node.name);
    for (const child of node.children) pending.push({ node: child, bindings, bare: node.type === 'Expression' });
  }
  return { nodes, calls };
}
