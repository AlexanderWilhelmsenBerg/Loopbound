import ts from "typescript";
import { isDeepStrictEqual } from "node:util";

export function formatJsonEdit(text, value) {
  const original = JSON.parse(text);
  const source = ts.parseJsonText("authoring.json", text);
  const changes = [];
  function sameShape(previous, next) {
    const keys = Object.keys(previous);
    return keys.length === Object.keys(next).length && keys.every(key => Object.hasOwn(next, key));
  }
  function visit(previous, next, node) {
    if (isDeepStrictEqual(previous, next)) return;
    if (Array.isArray(previous) && Array.isArray(next) && previous.length === next.length &&
      ts.isArrayLiteralExpression(node)) {
      node.elements.forEach((child, i) => visit(previous[i], next[i], child));
      return;
    }
    if (previous && next && typeof previous === "object" && typeof next === "object" &&
      !Array.isArray(previous) && !Array.isArray(next) && sameShape(previous, next) &&
      ts.isObjectLiteralExpression(node) && node.properties.every(prop =>
        ts.isPropertyAssignment(prop) && ts.isStringLiteral(prop.name))) {
      for (const prop of node.properties) visit(previous[prop.name.text], next[prop.name.text], prop.initializer);
      return;
    }
    const start = node.getStart(source);
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const indent = text.slice(lineStart, start).match(/^[ \t]*/)[0];
    const buffer = JSON.stringify(next, null, 2).replaceAll("\n", (text.includes("\r\n") ? "\r\n" : "\n") + indent);
    changes.push({ start, end: node.end, buffer });
  }
  visit(original, value, source.statements[0].expression);
  for (const edit of changes.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, edit.start) + edit.buffer + text.slice(edit.end);
  }
  if (!isDeepStrictEqual(JSON.parse(text), value)) {
    throw new Error("The edit could not be serialized without changing other data");
  }
  return text;
}
