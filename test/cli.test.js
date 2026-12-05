"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { parse } = require("jsonc-parser");
const {
  CORE_EXTENSIONS,
  PROJECT_EXTENSIONS,
  parseArgs,
  detectProject,
  extensionsFor,
  mergeJsonc,
  findEditorCli,
} = require("../cli.js");

const TEMPLATE = fs.readFileSync(
  path.join(__dirname, "..", ".vscode", "settings.json"),
  "utf8"
);

// A temporary project folder, removed after the test.
function tempProject(t, packageJson) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rn-vscode-settings-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  if (packageJson !== undefined) {
    const text =
      typeof packageJson === "string"
        ? packageJson
        : JSON.stringify(packageJson);
    fs.writeFileSync(path.join(dir, "package.json"), text);
  }
  return dir;
}

// --- settings template ------------------------------------------------------

test("the bundled settings template is valid JSON with comments", () => {
  const errors = [];
  const value = parse(TEMPLATE, errors, { allowTrailingComma: true });
  assert.deepEqual(errors, []);
  assert.equal(value["editor.defaultFormatter"], "esbenp.prettier-vscode");
});

// --- mergeJsonc -------------------------------------------------------------

test("mergeJsonc adds missing keys and keeps the user's values and comments", () => {
  const target = '{\n  // my comment\n  "editor.tabSize": 4\n}\n';
  const source = '{ "editor.tabSize": 2, "editor.formatOnSave": true }';

  const { text, added } = mergeJsonc(target, source);

  assert.deepEqual(added, ["editor.formatOnSave"]);
  assert.match(text, /\/\/ my comment/);
  assert.deepEqual(parse(text), {
    "editor.tabSize": 4,
    "editor.formatOnSave": true,
  });
});

test("mergeJsonc fills in nested objects", () => {
  const target =
    '{ "editor.codeActionsOnSave": { "source.organizeImports": "explicit" } }';
  const source =
    '{ "editor.codeActionsOnSave": { "source.fixAll.eslint": "explicit" } }';

  const { text } = mergeJsonc(target, source);

  assert.deepEqual(parse(text)["editor.codeActionsOnSave"], {
    "source.organizeImports": "explicit",
    "source.fixAll.eslint": "explicit",
  });
});

test("mergeJsonc combines recommendations but leaves other arrays alone", () => {
  const target = '{ "recommendations": ["a.one", "b.two"], "editor.rulers": [80] }';
  const source = '{ "recommendations": ["b.two", "c.three"], "editor.rulers": [100] }';

  const { text } = mergeJsonc(target, source);

  assert.deepEqual(parse(text), {
    recommendations: ["a.one", "b.two", "c.three"],
    "editor.rulers": [80],
  });
});

test("mergeJsonc changes nothing the second time", () => {
  const first = mergeJsonc('{ "editor.tabSize": 4 }', TEMPLATE);
  const second = mergeJsonc(first.text, TEMPLATE);

  assert.deepEqual(second.added, []);
  assert.equal(second.text, first.text);
});

test("mergeJsonc refuses files it cannot read", () => {
  assert.throws(() => mergeJsonc('{ "a": 1, oops }', "{}"), /could not parse/);
  assert.throws(() => mergeJsonc("[1, 2]", "{}"), /not a JSON object/);
});

// --- detectProject / extensionsFor ------------------------------------------

test("detectProject finds Expo projects", (t) => {
  const dir = tempProject(t, {
    dependencies: { expo: "~54.0.0", "react-native": "0.81.0" },
  });
  assert.equal(detectProject(dir), "expo");
});

test("detectProject finds React Native projects without Expo", (t) => {
  const dir = tempProject(t, { devDependencies: { "react-native": "0.81.0" } });
  assert.equal(detectProject(dir), "react-native");
});

test("detectProject reports other projects as unknown", (t) => {
  assert.equal(detectProject(tempProject(t, { dependencies: { react: "19" } })), "unknown");
  assert.equal(detectProject(tempProject(t, "{ not json")), "unknown");
});

test("detectProject returns null without a package.json", (t) => {
  assert.equal(detectProject(tempProject(t)), null);
});

test("extensionsFor adds the extension for the project type", () => {
  assert.deepEqual(extensionsFor("expo"), [...CORE_EXTENSIONS, PROJECT_EXTENSIONS.expo]);
  assert.deepEqual(extensionsFor("react-native"), [
    ...CORE_EXTENSIONS,
    PROJECT_EXTENSIONS["react-native"],
  ]);
  assert.deepEqual(extensionsFor("unknown"), CORE_EXTENSIONS);
});

// --- parseArgs / findEditorCli ----------------------------------------------

test("parseArgs reads the options", () => {
  assert.deepEqual(parseArgs([]), { skipExtensions: false, editor: null, help: false });
  assert.deepEqual(parseArgs(["--editor", "cursor", "--skip-extensions"]), {
    skipExtensions: true,
    editor: "cursor",
    help: false,
  });
  assert.equal(parseArgs(["--editor=codium"]).editor, "codium");
  assert.equal(parseArgs(["-h"]).help, true);
});

test("parseArgs rejects unknown options and unsafe editor names", () => {
  assert.throws(() => parseArgs(["--nope"]), /Unknown option/);
  assert.throws(() => parseArgs(["--editor"]), /--editor needs/);
  assert.throws(() => parseArgs(["--editor", "code && rm -rf /"]), /--editor needs/);
});

test("findEditorCli uses --editor when given", () => {
  assert.equal(findEditorCli("codium", () => true), "codium");
  assert.equal(findEditorCli("codium", () => false), null);
});

test("findEditorCli otherwise takes the first editor command it finds", () => {
  assert.equal(findEditorCli(null, (c) => c === "cursor" || c === "codium"), "cursor");
  assert.equal(findEditorCli(null, () => true), "code");
  assert.equal(findEditorCli(null, () => false), null);
});
