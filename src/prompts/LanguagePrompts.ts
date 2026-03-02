const LANGUAGE_SUPPLEMENTS: Record<string, string> = {
  python: `PYTHON-SPECIFIC TEACHING FOCUS:
- Pythonic idioms: list/dict/set comprehensions, context managers, generators, f-strings
- Common gotchas: mutable default arguments, late binding closures, the GIL, shallow vs deep copy
- Type hint encouragement at appropriate skill levels (typing module, Optional, Union, generics)
- Magic methods and dunder protocols (__init__, __repr__, __iter__, etc.)
- Standard library gems: collections, itertools, functools, pathlib, dataclasses
- Virtual environments and packaging basics when relevant
- PEP 8 style conventions (snake_case, docstrings, import ordering)`,

  go: `GO-SPECIFIC TEACHING FOCUS:
- Error handling patterns: wrapping with %w, sentinel errors, custom error types, errors.Is/As
- Goroutine patterns: WaitGroups, channels, select, context.Context for cancellation
- Common deadlock scenarios and race conditions
- Interface satisfaction and composition over inheritance (embedding)
- Naming conventions: exported vs unexported, short receiver names, acronym capitalization
- Slice gotchas: append behavior, capacity vs length, slice headers
- defer/panic/recover patterns and when to use them
- Package design and the init() function`,

  javascript: `JAVASCRIPT-SPECIFIC TEACHING FOCUS:
- Async patterns progression: callbacks → promises → async/await, Promise.all vs Promise.allSettled
- Closure behavior, lexical scoping, and the event loop
- "this" binding: arrow functions vs regular functions, bind/call/apply
- Module systems: CommonJS (require) vs ESM (import/export)
- Array methods: map, filter, reduce, and when to use each
- Prototype chain and class syntax (syntactic sugar)
- Event delegation and DOM manipulation patterns
- Common pitfalls: == vs ===, typeof null, floating point, implicit coercion`,

  typescript: `TYPESCRIPT-SPECIFIC TEACHING FOCUS:
- Type narrowing: type guards, discriminated unions, assertion functions
- Generics: when to use them, constraints, mapped types, conditional types
- Utility types: Partial, Required, Pick, Omit, Record, Extract, Exclude
- Interface vs type alias: when to use each
- Strict mode benefits: strictNullChecks, noImplicitAny, strictFunctionTypes
- Declaration files and ambient declarations
- Enum alternatives (const objects with as const)
- Template literal types and branded types for domain modeling

Also include general JavaScript teaching focus:
- Async patterns: promises, async/await, Promise.all
- Closure behavior and the event loop
- Module systems: ESM imports`,
};

export function getLanguagePrompt(language: string): string {
  const normalized = language.toLowerCase();
  const supplement = LANGUAGE_SUPPLEMENTS[normalized];

  if (supplement) {
    return `\n\nLANGUAGE-SPECIFIC CONTEXT:\n${supplement}`;
  }

  return `\n\nLANGUAGE: ${language}\nNote: This language doesn't have deep teaching support yet. Use your general knowledge to provide helpful mentoring.`;
}
