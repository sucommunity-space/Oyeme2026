import RegistroRecomendacion from "../../components/atencion/RegistroRecomendacion";

export default function RegistrarRecomendacionPage() {
  return (
    <div className="p-6 space-y-8">
      <h1 className="text-2xl font-bold mb-4">Registrar Recomendación</h1>

      <div className="border rounded-lg shadow p-4 bg-white">
        <RegistroRecomendacion />
      </div>
    </div>
  );
}
