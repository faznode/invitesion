import ts from 'typescript';

/** JSON.parse keeps only the last value. Compare decoded property names in each object before accepting its data. */
export function parsePackageJson(source: string): unknown {
  const value: unknown = JSON.parse(source);
  function visit(node: ts.Node) {
    if (ts.isObjectLiteralExpression(node)) {
      const seen = new Set<string>();
      for (const entry of node.properties) {
        if (!entry.name || !ts.isStringLiteral(entry.name)) throw new Error('Expected a JSON property name.');
        if (seen.has(entry.name.text)) throw new Error(`Duplicate JSON key: ${entry.name.text}`);
        seen.add(entry.name.text);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(ts.parseJsonText('package.json', source));
  return value;
}
