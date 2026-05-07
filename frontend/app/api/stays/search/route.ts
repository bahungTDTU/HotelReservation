export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city") ?? "";
  const guests = searchParams.get("guests") ?? "1";
  const rooms = searchParams.get("rooms") ?? "1";
  const checkInDate = searchParams.get("checkInDate") ?? "";
  const checkOutDate = searchParams.get("checkOutDate") ?? "";

  const apiBase =
    process.env.INTERNAL_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://localhost:8080/api";

  const url = new URL(`${apiBase}/guest/stays/search`);
  if (city) {
    url.searchParams.set("city", city);
  }
  url.searchParams.set("guests", guests);
  url.searchParams.set("rooms", rooms);
  if (checkInDate) {
    url.searchParams.set("checkInDate", checkInDate);
  }
  if (checkOutDate) {
    url.searchParams.set("checkOutDate", checkOutDate);
  }

  try {
    const response = await fetch(url.toString(), { cache: "no-store" });
    const data = await response.json();

    return Response.json(data, { status: response.status });
  } catch {
    return Response.json(
      { code: "UPSTREAM_UNAVAILABLE", message: "Dịch vụ tìm chỗ lưu trú đang tạm thời không phản hồi." },
      { status: 503 }
    );
  }
}
