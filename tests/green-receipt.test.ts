import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as path from "node:path";

import { describe, it } from "node:test";

const REPO = path.resolve(import.meta.dirname, "..");
const HOST_SHA = /host=\S+ sha=\S+/;

function green(stub: string): { out: string; code: number } {
  try {
    const out = execFileSync("bash", ["scripts/green.sh"], {
      cwd: REPO,
      encoding: "utf8",
      env: { ...process.env, GREEN_CMD: stub },
      timeout: 60_000,
    });
    return { out, code: 0 };
  } catch (error) {
    const e = error as { stdout?: string; status?: number };
    return { out: e.stdout ?? "", code: e.status ?? 1 };
  }
}

describe("scripts/green.sh", () => {
  it("reports a green TAP run as one stamped pass line", () => {
    const { out, code } = green(`printf '# tests 3\\n# pass 3\\n# fail 0\\n'`);
    const last = out.trim().split("\n").at(-1) ?? "";
    assert.equal(code, 0, out);
    assert.match(last, /^check: tests=3 pass=3 fail=0 result=OK /);
    assert.match(last, HOST_SHA);
    assert.equal(out.trim().split("\n").filter((l) => l.startsWith("check: ")).length, 1);
  });

  it("reports a failing suite as a red line and exits non-zero", () => {
    const { out, code } = green(`printf '# tests 5\\n# pass 3\\n# fail 2\\n'; exit 1`);
    const last = out.trim().split("\n").at(-1) ?? "";
    assert.notEqual(code, 0, out);
    assert.match(last, /fail=2 result=RED/);
    assert.match(last, HOST_SHA);
  });

  it("still stamps the line when the suite dies before its summary", () => {
    const { out, code } = green(`printf 'Error:Cannot find module\\n'; exit 1`);
    const last = out.trim().split("\n").at(-1) ?? "";
    assert.notEqual(code, 0, out);
    assert.match(last, /^check: tests=0 pass=0 fail=\? result=RED/);
    assert.match(last, HOST_SHA);
  });
});
