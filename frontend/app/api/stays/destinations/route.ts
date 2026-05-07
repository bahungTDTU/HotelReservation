export async function GET() {
  const apiBase =
    process.env.INTERNAL_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://localhost:8080/api";

  try {
    const response = await fetch(`${apiBase}/guest/stays/destinations`, { cache: "no-store" });
    const data = await response.json();
    return Response.json(data, { status: response.status });
  } catch {
    return Response.json(
      { code: "UPSTREAM_UNAVAILABLE", message: "Danh sách điểm đến đang tạm thời không phản hồi." },
      { status: 503 }
    );
  }
}
