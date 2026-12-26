import { describe, expect, it } from "vitest";
import { getUndeletableIconMessage } from "@/content/clippy/messages";

describe("undeletable icon Clippy messages", () => {
  it("jokes about keeping the resume", () => {
    const message = getUndeletableIconMessage("resume", "Resume");
    expect(message.id).toBe("icon-undeletable-resume");
    expect(message.context).toBe("desktop");
    expect(message.trigger).toBe("event");
    expect(message.text).toContain("can't delete my resume");
    expect(message.text).toContain("Only saved notes");
  });

  it("explains that other main icons stay on the desktop", () => {
    const message = getUndeletableIconMessage("projects", "Projects");
    expect(message.id).toBe("icon-undeletable-projects");
    expect(message.context).toBe("desktop");
    expect(message.trigger).toBe("event");
    expect(message.text).toContain('"Projects"');
    expect(message.text).toContain("main desktop icon");
    expect(message.text).toContain("Only saved notes");
  });
});
