const firebaseApiKey = "AIzaSyC-8N9WGdi6yghG7ll-TudiCjl1VZynlmc";
const bucket = "exercise-videos";
const allowedTypes: Record<string, string> = {"video/mp4": "mp4", "video/quicktime": "mov"};
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

function json(status: number, data: object) {
  return Response.json(data, { status, headers: cors });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (request.method !== "POST") return json(405, { error: "Método inválido." });

  const idToken = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!idToken) return json(401, { error: "Entre no painel para enviar o vídeo." });

  try {
    const identity = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + firebaseApiKey,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!identity.ok) return json(401, { error: "Entre novamente no painel." });
    const user = (await identity.json()).users?.[0];
    if (!user?.email || user.disabled) return json(403, { error: "Esta conta não pode enviar vídeos." });

    const base = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!base || !serviceKey) throw new Error("Storage configuration unavailable");
    const headers = { apikey: serviceKey, authorization: "Bearer " + serviceKey };
    const adminUrl = new URL("/rest/v1/video_upload_admins", base);
    adminUrl.searchParams.set("email", "eq." + user.email.trim().toLowerCase());
    adminUrl.searchParams.set("select", "email");
    const lookup = await fetch(adminUrl, { headers });
    if (!lookup.ok) throw new Error("Admin authorization unavailable");
    if (!(await lookup.json()).length) return json(403, { error: "Esta conta não pode enviar vídeos." });
    if (!user.emailVerified) {
      return json(403, { code: "verify-email", error: "Confirme o e-mail da conta de administração para enviar vídeos." });
    }

    const file = await request.json().catch(() => null);
    const ext = file?.type === "video/mp4" || file?.type === "video/quicktime" ? allowedTypes[file.type] : "";
    if (!ext || !Number.isSafeInteger(file.size) || file.size < 1 || file.size > 50_000_000) {
      return json(400, { error: "Escolha um vídeo MP4 ou MOV de até 50 MB." });
    }

    const path = bucket + "/" + crypto.randomUUID() + "." + ext;
    const signed = await fetch(base + "/storage/v1/object/upload/sign/" + path, {
      method: "POST",
      headers: { ...headers, "content-type": "application/json" },
      body: "{}",
    });
    if (!signed.ok) throw new Error("Upload signing failed (" + signed.status + ")");
    const signResult = await signed.json();
    const upload = new URL(base + "/storage/v1" + signResult.url);
    if (upload.origin !== new URL(base).origin || !upload.searchParams.get("token")) {
      throw new Error("Invalid signed upload URL");
    }

    return json(200, { upload: upload.href, video: base + "/storage/v1/object/public/" + path });
  } catch (error) {
    console.error("Unable to authorize exercise video upload", error);
    return json(503, { error: "O serviço de vídeo está indisponível. Tente novamente." });
  }
});
