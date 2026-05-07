export async function GET() {
  const apiBase =
    process.env.INTERNAL_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://localhost:8080/api";

  try {
    const response = await fetch(`${apiBase}/guest/homepage-config`, { cache: "no-store" });
    if (!response.ok) {
      return Response.json(null, { status: response.status });
    }
    const body = await response.text();
    if (!body.trim()) {
      return Response.json(null, { status: 200 });
    }
    const data = JSON.parse(body);
    return Response.json(data, { status: 200 });
  } catch {
    return Response.json(null, { status: 503 });
  }
}
