import apiClient from "@/apiClient";

// Pide al backend la URL de Google OAuth y la devuelve
export async function getGoogleAuthUrl() {
  const { data } = await apiClient.get("/api/google/redirect-url");
  if (!data?.auth_url) {
    throw new Error("No se recibió la URL de autenticación de Google.");
  }
  return data.auth_url;
}
