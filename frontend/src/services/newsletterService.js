// newsletterService.js
import apiClient from "../apiClient";

// Suscribir un nuevo email
export async function suscribirNewsletter(email) {
  try {
    const response = await apiClient.post("/api/newsletter", { email });
    return response.data; // contiene message + data
  } catch (error) {
    if (error.response) {
      // Si viene error de validación desde Laravel
      throw new Error(error.response.data.message || "Error en la suscripción");
    } else {
      throw new Error("Error de conexión con el servidor");
    }
  }
}

// Listar suscriptores (solo para admin, opcional)
export async function listarSuscriptores() {
  const response = await apiClient.get("/api/newsletter");
  return response.data;
}
