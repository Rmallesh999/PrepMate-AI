import { ApiError } from "@/lib/auth";

/** Uniform error responder for API route handlers. */
export function errorResponse(err: unknown): Response {
  if (err instanceof ApiError) {
    return Response.json({ error: err.message }, { status: err.status });
  }
  if (err && typeof err === "object" && "name" in err && err.name === "ZodError") {
    return Response.json({ error: "Some fields are invalid. Please check and retry." }, { status: 400 });
  }
  console.error(err);
  return Response.json(
    { error: "Something went wrong on our side. Please try again." },
    { status: 500 },
  );
}

export function ok<T>(data: T, init?: ResponseInit): Response {
  return Response.json(data, init);
}
