import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactApp from "@/apps/contact/ContactApp";

const fetchMock = vi.fn();

const validValues = {
  name: "Alex Recruiter",
  email: "alex@example.com",
  subject: "Front-end role",
  message: "Hello Mohsen, I would love to discuss a front-end opportunity with you.",
};

async function fillValidForm(): Promise<void> {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Your name"), validValues.name);
  await user.type(screen.getByLabelText("Email address"), validValues.email);
  await user.type(screen.getByLabelText("Subject"), validValues.subject);
  await user.type(screen.getByLabelText("Message"), validValues.message);
}

function mockJsonResponse(status: number, body: unknown): void {
  fetchMock.mockResolvedValueOnce(
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

describe("ContactApp", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("shows the real public contact channels as working links and copyable details", () => {
    render(<ContactApp />);
    expect(screen.getByRole("link", { name: "mohsen.aslani7@gmail.com" })).toHaveAttribute(
      "href",
      "mailto:mohsen.aslani7@gmail.com",
    );
    expect(screen.getByRole("link", { name: "0912-712-8516" })).toHaveAttribute(
      "href",
      "tel:+989127128516",
    );
    expect(screen.getByText("Tehran, Iran")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/mohsen-aslani-881004238",
    );
    expect(screen.getByRole("link", { name: "GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/Moh3nAs",
    );
    expect(screen.queryByText("linkedin.com/in/mohsen-aslani-881004238")).toBeNull();
    expect(screen.queryByText("github.com/Moh3nAs")).toBeNull();
    expect(screen.queryByText("Not configured yet")).toBeNull();
  });

  it("blocks invalid submissions on the client and focuses the first invalid field", async () => {
    const user = userEvent.setup();
    render(<ContactApp />);
    await user.click(screen.getByRole("button", { name: /send message/i }));

    expect(fetchMock).not.toHaveBeenCalled();
    const name = screen.getByLabelText("Your name");
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveAccessibleDescription(/at least 2 characters/i);
    expect(screen.getByLabelText("Message")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Check the form");
    await waitFor(() => expect(name).toHaveFocus());
  });

  it("clears a field error as soon as the visitor edits that field", async () => {
    const user = userEvent.setup();
    render(<ContactApp />);
    await user.click(screen.getByRole("button", { name: /send message/i }));
    expect(screen.getByLabelText("Your name")).toHaveAttribute("aria-invalid", "true");
    await user.type(screen.getByLabelText("Your name"), "Alex");
    expect(screen.getByLabelText("Your name")).not.toHaveAttribute("aria-invalid");
  });

  it("reports honestly when email delivery is not configured on the server", async () => {
    mockJsonResponse(503, {
      ok: false,
      code: "not_configured",
      message: "Email delivery is not configured. Your message was NOT sent.",
    });
    const user = userEvent.setup();
    render(<ContactApp />);
    await fillValidForm();
    await user.click(screen.getByRole("button", { name: /send message/i }));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toMatchObject(validValues);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Email delivery is not configured");
    expect(alert).toHaveTextContent("NOT sent");
    expect(screen.getByLabelText("Your name")).toHaveValue(validValues.name);
  });

  it("shows the server field errors next to the matching fields", async () => {
    mockJsonResponse(400, {
      ok: false,
      code: "validation_error",
      message: "Please fix the highlighted fields.",
      fieldErrors: { email: "The email domain is blocked." },
    });
    const user = userEvent.setup();
    render(<ContactApp />);
    await fillValidForm();
    await user.click(screen.getByRole("button", { name: /send message/i }));

    await waitFor(() =>
      expect(screen.getByLabelText("Email address")).toHaveAttribute("aria-invalid", "true"),
    );
    expect(screen.getByText("The email domain is blocked.")).toBeInTheDocument();
  });

  it("reports network failures without claiming the message was sent", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));
    const user = userEvent.setup();
    render(<ContactApp />);
    await fillValidForm();
    await user.click(screen.getByRole("button", { name: /send message/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/could not reach the server/i);
    expect(alert).toHaveTextContent(/not sent/i);
  });

  it("reports an unexpected server response", async () => {
    fetchMock.mockResolvedValueOnce(new Response("gateway error", { status: 500 }));
    const user = userEvent.setup();
    render(<ContactApp />);
    await fillValidForm();
    await user.click(screen.getByRole("button", { name: /send message/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("unexpected response (HTTP 500)");
  });

  it("confirms delivery only after a successful server response and allows another message", async () => {
    mockJsonResponse(200, {
      ok: true,
      code: "sent",
      message: "Thanks! Your message was accepted by the email service.",
    });
    const user = userEvent.setup();
    render(<ContactApp />);
    await fillValidForm();
    await user.click(screen.getByRole("button", { name: /send message/i }));

    expect(await screen.findByRole("heading", { name: "Message sent" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("accepted by the email service");
    await user.click(screen.getByRole("button", { name: /send another message/i }));
    expect(screen.getByLabelText("Your name")).toHaveValue("");
  });

  it("keeps the honeypot hidden from assistive technology", () => {
    render(<ContactApp />);
    const honeypot = document.querySelector<HTMLInputElement>("#contact-website");
    expect(honeypot).not.toBeNull();
    expect(honeypot).toHaveAttribute("tabindex", "-1");
    expect(honeypot?.closest("[aria-hidden='true']")).not.toBeNull();
    expect(screen.queryByRole("textbox", { name: "Leave this field empty" })).toBeNull();
  });

  it("submits through the hidden field if a bot fills it so the server can reject it", async () => {
    mockJsonResponse(400, {
      ok: false,
      code: "spam_detected",
      message: "Your message could not be sent.",
    });
    render(<ContactApp />);
    const user = userEvent.setup();
    await fillValidForm();
    const honeypot = document.querySelector<HTMLInputElement>("#contact-website");
    if (!honeypot) throw new Error("Missing honeypot");
    fireEvent.change(honeypot, { target: { value: "https://spam.example" } });
    await user.click(screen.getByRole("button", { name: /send message/i }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toMatchObject({ website: "https://spam.example" });
    expect(await screen.findByRole("alert")).toHaveTextContent("Message not sent");
  });
});
