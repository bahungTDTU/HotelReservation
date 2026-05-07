type Params = {
  params: Promise<{
    hotelId: string;
  }>;
};

export async function GET(request: Request, { params }: Params) {
  const { searchParams } = new URL(request.url);
  const { hotelId } = await params;
  const apiBase =
    process.env.INTERNAL_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    "http://localhost:8080/api";

  try {
    const url = new URL(`${apiBase}/guest/stays/${hotelId}`);
    const checkInDate = searchParams.get("checkInDate");
    const checkOutDate = searchParams.get("checkOutDate");
    if (checkInDate) {
      url.searchParams.set("checkInDate", checkInDate);
    }
    if (checkOutDate) {
      url.searchParams.set("checkOutDate", checkOutDate);
    }

    const response = await fetch(url.toString(), { cache: "no-store" });
    const data = await response.json();
    return Response.json(data, { status: response.status });
  } catch {
    return Response.json(
      { code: "UPSTREAM_UNAVAILABLE", message: "Chi tiết chỗ lưu trú đang tạm thời không phản hồi." },
      { status: 503 }
    );
  }
}
