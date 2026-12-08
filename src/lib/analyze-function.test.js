import assert from "node:assert/strict";
import test from "node:test";
import { createHandler, readAnalysis } from "../../netlify/functions/analyze.mjs";

const PACKET = {
  month: "2026-02-01",
  monthLabel: "February 2026",
  company: { id: "bestbuy", name: "Best Buy", domain: "bestbuy.com" },
  compareTo: [{ id: "target", name: "Target", domain: "target.com" }],
  metrics: [
    {
      id: "conv_pct",
      label: "Conv %",
      definition: "Share of visits that purchase.",
      direction: "higher",
      values: [
        { id: "bestbuy", name: "Best Buy", display: "2.1%" },
        { id: "target", name: "Target", display: "3.4%" },
      ],
    },
  ],
};

const ANALYSIS_JSON = JSON.stringify({
  bottomLine:
    "Best Buy trails Target on conversion and should close that gap before spending more to acquire traffic.",
  actions: [
    {
      label: "Fix conversion",
      detail: "Best Buy converts at 2.1% against Target at 3.4%, so tighten the path from landing page to checkout.",
    },
    {
      label: "Retarget abandoners",
      detail: "Use cart email and display retargeting to recover shoppers who leave before they purchase.",
    },
    {
      label: "Segment email",
      detail: "Coordinate email content with the conversion gap so returning visitors see a clearer offer.",
    },
    {
      label: "Watch paid mix",
      detail: "Shift spend toward high-intent terms until conversion is closer to the 3.4% peer display.",
    },
  ],
});

function postComparison() {
  return new Request("https://example.com/api/analyze", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(PACKET),
  });
}

function modelMessage({ stop_reason = "end_turn", content }) {
  return {
    ok: true,
    json: async () => ({ stop_reason, content }),
  };
}

test("readAnalysis skips thinking blocks and rejects a max_tokens stop", () => {
  const parsed = readAnalysis({
    stop_reason: "end_turn",
    content: [
      { type: "thinking", thinking: "", signature: "sig" },
      { type: "text", text: ANALYSIS_JSON },
    ],
  });
  assert.equal(parsed.actions.length, 4);
  assert.match(parsed.bottomLine, /Best Buy trails Target/);

  const capped = readAnalysis({
    stop_reason: "max_tokens",
    content: [{ type: "text", text: ANALYSIS_JSON }],
  });
  assert.equal(capped, null);
});

test("the Messages request uses Sonnet 5.5, medium effort, and no sampling or thinking params", async () => {
  let body;
  const handler = createHandler({
    env: { ANTHROPIC_API_KEY: "test-key" },
    fetchImpl: async (_url, init) => {
      body = JSON.parse(init.body);
      return modelMessage({
        content: [{ type: "text", text: ANALYSIS_JSON }],
      });
    },
  });

  const response = await handler(postComparison());
  assert.equal(response.status, 200);
  assert.equal(body.model, "claude-sonnet-5-5");
  assert.equal(body.max_tokens, 2048);
  assert.equal(body.output_config.effort, "medium");
  assert.equal(body.output_config.format.type, "json_schema");
  assert.equal(body.temperature, undefined);
  assert.equal(body.top_p, undefined);
  assert.equal(body.top_k, undefined);
  assert.equal(body.thinking, undefined);

  const analysis = await response.json();
  assert.equal(analysis.actions.length, 4);
});

test("a max_tokens stop is a failed read and is not cached", async () => {
  let calls = 0;
  const handler = createHandler({
    env: { ANTHROPIC_API_KEY: "test-key" },
    fetchImpl: async () => {
      calls += 1;
      return modelMessage({
        stop_reason: "max_tokens",
        content: [{ type: "text", text: ANALYSIS_JSON }],
      });
    },
  });

  const first = await handler(postComparison());
  const second = await handler(postComparison());
  assert.equal(first.status, 502);
  assert.equal(second.status, 502);
  assert.equal(calls, 2);
  assert.deepEqual(await first.json(), { error: "The analysis could not be generated." });
});
