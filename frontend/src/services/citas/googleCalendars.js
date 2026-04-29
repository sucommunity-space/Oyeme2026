import apiClient from "@/apiClient";


export async function fetchGoogleCalendars() {
  const { data } = await apiClient.get("/api/google/calendars");
  return data;
}

/**
 * Guarda el calendario elegido como "disponibilidad".
 * @param {{ id: string, summary?: string }} calendar
 */
export async function saveAvailabilityCalendar(calendar) {
  if (!calendar?.id) {
    throw new Error("Falta el ID del calendario.");
  }
  const payload = {
    availability_calendar_id: calendar.id,
    availability_calendar_summary: calendar.summary || null,
  };
  const { data } = await apiClient.post("/api/google/calendars", payload);
  return data; // { ok: true }
}
