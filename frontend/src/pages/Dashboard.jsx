import { useAuth } from "../context/AuthContext";
import DashboardHeader from "../components/DashboardHeader";

export default function Dashboard() {
  const { user } = useAuth();
  const perfilId = localStorage.getItem("perfil") || "";

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#F6F7FF" }}>
      <main style={{ flex: 1, padding: 20 }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h1 style={{ margin: 0 }}>
            Bienvenido, {user?.name || "Usuario"}
          </h1>
        </header>

        <div style={{ marginTop: 20 }}>
          {user?.estado === 1 ? (
            //Usuario activo
            <DashboardHeader user={user} perfilId={perfilId} />
          ) : (
            //Usuario aún no validado
            <div
              style={{
                background: "white",
                padding: "30px",
                borderRadius: "10px",
                textAlign: "center",
                boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
              }}
            >
              <h2 style={{ color: "#333" }}>
                Gracias por registrarte en{" "}
                <span style={{ color: "#00BFB3" }}>Óyeme</span>
              </h2>
              <p style={{ marginTop: "10px", color: "#555" }}>
                Estamos validando tus datos.  
                Por favor espera la confirmación para que puedas usar todas las funciones de la plataforma.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
