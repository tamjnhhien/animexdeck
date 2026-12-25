import { NextResponse, type NextRequest } from "next/server";

/** Refuses writes sent by other sites, then applies the optional password (HTTP Basic, ANIMEXDECK_PASSWORD). */
export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Cross-site requests are not allowed" }, { status: 403 });
  }

  const password = process.env.ANIMEXDECK_PASSWORD;
  if (!password) return NextResponse.next();

  const [scheme, encoded] = (request.headers.get("authorization") ?? "").split(" ");
  if (scheme === "Basic" && encoded) {
    try {
      const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
      const credentials = new TextDecoder().decode(bytes);
      if (credentials.slice(credentials.indexOf(":") + 1) === password) return NextResponse.next();
    } catch {
      // Malformed header: ask again.
    }
  }
  return new NextResponse("Password required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="AnimexDeck", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ["/((?!api/health$|_next/static|_next/image|manifest.json|icons/|favicon.ico|icon.svg).*)"],
};
