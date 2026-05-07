export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";

  const apiBase =
    process.env.INTERNAL_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://localhost:8080/api";

  const url = new URL(`${apiBase}/guest/chains`);
  if (q) {
    url.searchParams.set("q", q);
  }

  try {
    const response = await fetch(url.toString(), { cache: "no-store" });
    const data = await response.json();

    return Response.json(data, { status: response.status });
  } catch {
    return Response.json(
      { code: "UPSTREAM_UNAVAILABLE", message: "Danh sách khách sạn đang tạm thời không phản hồi." },
      { status: 503 }
    );
  }
}
