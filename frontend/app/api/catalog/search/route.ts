export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city") ?? "";
  const amenities = searchParams.get("amenities") ?? "";

  const apiBase =
    process.env.INTERNAL_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://localhost:8080/api";
  const url = new URL(`${apiBase}/catalog/search`);
  if (city) url.searchParams.set("city", city);
  if (amenities) url.searchParams.set("amenities", amenities);

  try {
    const response = await fetch(url.toString(), { cache: "no-store" });
    const data = await response.json();

    return Response.json(data, { status: response.status });
  } catch {
    return Response.json(
      { code: "UPSTREAM_UNAVAILABLE", message: "Dịch vụ catalog đang tạm thời không phản hồi." },
      { status: 503 }
    );
  }
}
