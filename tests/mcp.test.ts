import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMcpServer } from "../src/mcp.js";
import { ProjectStore } from "../src/store.js";
import { createTestRepository, removeTestRepository } from "./helpers.js";

describe("MCP surface", () => {
  let root: string;
  let store: ProjectStore;

  beforeEach(() => {
    root = createTestRepository();
    store = new ProjectStore(root);
  });

  afterEach(() => {
    if (store) store.close();
    removeTestRepository(root);
  });

  it("advertises coordination and terminal tools and accepts a join call", async () => {
    const server = createMcpServer(store);
    const client = new Client({ name: "agentrelay-test-client", version: "1.0.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    await client.connect(clientTransport);

    expect(client.getInstructions()).toContain("At the start of development");
    expect(client.getInstructions()).toContain("Before ending or handing off");

    const listed = await client.listTools();
    expect(listed.tools.map((tool) => tool.name).sort()).toEqual([
      "agent_join",
      "agent_status",
      "build_context",
      "claim_scope",
      "claim_task",
      "create_handoff",
      "ingest_content",
      "project_init",
      "promote_content_to_task",
      "record_decision",
      "record_event",
      "review_content",
      "search_content",
      "search_memory",
      "terminal_doctor",
      "terminal_list",
      "terminal_name",
      "terminal_read",
      "terminal_send",
    ]);

    const result = await client.callTool({
      name: "agent_join",
      arguments: {
        agent_id: "codex-test",
        agent_type: "codex",
        task_summary: "Exercise MCP",
      },
    });
    expect(result.isError).not.toBe(true);
    expect(JSON.stringify(result.content)).toContain("codex-test");

    const ingested = await client.callTool({
      name: "ingest_content",
      arguments: {
        source_type: "text",
        title: "MCP content smoke test",
        text: "Review this captured source before creating work.",
        tags: ["mcp"],
      },
    });
    expect(ingested.isError).not.toBe(true);
    expect(JSON.stringify(ingested.content)).toContain("MCP content smoke test");
    const ingestedText = ingested.content.find((item) => item.type === "text");
    if (!ingestedText || ingestedText.type !== "text") throw new Error("Missing ingest response text");
    const contentId = (JSON.parse(ingestedText.text) as { item: { id: string } }).item.id;

    const searched = await client.callTool({
      name: "search_content",
      arguments: { query: "MCP content", statuses: ["inbox"] },
    });
    expect(searched.isError).not.toBe(true);
    expect(JSON.stringify(searched.content)).toContain("MCP content smoke test");

    const blockedPromotion = await client.callTool({
      name: "promote_content_to_task",
      arguments: { content_id: contentId },
    });
    expect(blockedPromotion.isError).toBe(true);

    const reviewed = await client.callTool({
      name: "review_content",
      arguments: {
        content_id: contentId,
        decision: "approve",
        summary: "Reviewed through the MCP surface.",
      },
    });
    expect(reviewed.isError).not.toBe(true);

    const promoted = await client.callTool({
      name: "promote_content_to_task",
      arguments: { content_id: contentId },
    });
    expect(promoted.isError).not.toBe(true);
    const promotedText = promoted.content.find((item) => item.type === "text");
    if (!promotedText || promotedText.type !== "text") throw new Error("Missing promotion response text");
    expect((JSON.parse(promotedText.text) as { task: { status: string } }).task.status).toBe("open");

    const doctor = await client.callTool({ name: "terminal_doctor", arguments: {} });
    expect(doctor.isError).not.toBe(true);
    expect(JSON.stringify(doctor.content)).toContain("readGuardSeconds");

    await client.close();
    await server.close();
  });
});
