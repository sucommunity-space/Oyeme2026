import apiClient from "../../apiClient";

export async function getCuestionario() {
  const response = await apiClient.get("/api/cuestionario");
  return response.data;
}

export async function saveCuestionario(data) {
  const response = await apiClient.post("/api/cuestionario", data);
  return response.data;
}
