// VS Code loads this module as the test runner of a disposable extension host.
const fs = require("node:fs");
const vscode = require("vscode");

exports.run = async () => {
  const uri = vscode.Uri.parse("vscode://schemas/workbench-colors");
  const bytes = await vscode.workspace.fs.readFile(uri);
  const schema = JSON.parse(Buffer.from(bytes).toString("utf8"));
  const colors = Object.keys(schema.properties).sort();
  if (!colors.includes("editor.foreground") || !colors.includes("gitDecoration.modifiedResourceForeground")) {
    throw new Error("The registry is missing core or bundled-extension color IDs");
  }
  // VS Code compresses common fragments into local JSON Schema references.
  function resolve(entry) {
    return entry.$ref ? entry.$ref.slice(2).split("/").reduce((node, part) => node[part], schema) : entry;
  }
  const transparent = colors.filter((id) => resolve(schema.properties[id]).oneOf.some(
    (option) => resolve(option).format === "color-hex" && resolve(option).pattern,
  ));
  if (!transparent.includes("editor.selectionHighlightBackground")) throw new Error("Unknown color schema shape");
  fs.writeFileSync(process.env.THEME_REGISTRY_EXPORT, JSON.stringify({ version: vscode.version, colors, transparent }, null, 2) + "\n");
};
