import { getNodeValue, parseTree, printParseErrorCode } from "jsonc-parser";

/** Read a JSON(C) file without silently discarding duplicate properties. */
export function readJson(text, { strict = false } = {}) {
  const parseErrors = [];
  const tree = parseTree(text, parseErrors, { allowTrailingComma: !strict, disallowComments: strict });
  const errors = [];
  function report(offset, message) {
    const lines = text.slice(0, offset).split(/\r\n|\r|\n/);
    errors.push(`${lines.length}:${lines.at(-1).length + 1}: ${message}`);
  }
  for (const error of parseErrors) report(error.offset, printParseErrorCode(error.error));

  function inspect(node) {
    if (node.type === "object") {
      const keys = new Set();
      for (const property of node.children ?? []) {
        const [key, value] = property.children;
        if (keys.has(key.value)) report(key.offset, `duplicate property "${key.value}"`);
        keys.add(key.value);
        if (value) inspect(value);
      }
    } else if (node.type === "array") {
      node.children.forEach(inspect);
    }
  }
  if (tree) inspect(tree);
  return { errors, value: tree && getNodeValue(tree) };
}
