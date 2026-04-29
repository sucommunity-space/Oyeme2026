// menuService.js
import apiClient from "../apiClient";

export async function getMenuLateral() {
  const response = await apiClient.get("/api/menu-lateral");
  //console.log("Respuesta completa:", response);
  return response.data;
}

