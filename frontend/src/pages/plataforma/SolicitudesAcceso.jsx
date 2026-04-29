import ConsultaAprobacionTable from "../../components/ConsultaAprobacionTable";

export default function SolicitudesAcceso() {
  return (
    <div style={{ padding: "20px" }}>
      <h1>Solicitudes de Acceso</h1>
      <p>Página base para gestionar solicitudes de acceso.</p>
      <ConsultaAprobacionTable />
    </div>
  );
}