import { makeFunctionReference } from 'convex/server';
import type { FunctionReference } from 'convex/server';

export function internalRef<Kind extends 'query' | 'mutation' | 'action', Args, Result>(name: string) {
  return makeFunctionReference<Kind, Args, Result>(name) as FunctionReference<Kind, 'internal', Args, Result>;
}

export function publicRef<Kind extends 'query' | 'mutation' | 'action', Args, Result>(name: string) {
  return makeFunctionReference<Kind, Args, Result>(name) as FunctionReference<Kind, 'public', Args, Result>;
}
