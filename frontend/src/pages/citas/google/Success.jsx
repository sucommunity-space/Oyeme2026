import { useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

export default function Success() {
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("auth_token");
    // enviamos una marca al dashboard
    const destino = token ? "/configuracion/google?gc=ok" : "/login";
    const t = setTimeout(() => {
      navigate(destino, { replace: true });
    }, 800);

    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">Google Calendar conectado ✅</h1>
      <p className="mt-2 text-sm text-gray-600">Redirigiendo a tu panel…</p>

      <div className="mt-4">
        {/* también actualiza el link manual */}
        <Link to="/configuracion/google?gc=ok" className="text-blue-600 underline">
          Ir ahora
        </Link>
      </div>
    </div>
  );
}
