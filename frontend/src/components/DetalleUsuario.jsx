import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams, useParams } from "react-router-dom";
import apiClient from "../apiClient";

function Field({ label, value }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs text-gray-500">{label}</span>
      <span className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
        {value ?? "-"}
      </span>
    </div>
  );
}

const formatDateTime = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d)) return String(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

//NUEVO: helper para fechas tipo YYYY-MM-DD
const formatDate = (iso) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d)) return String(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

//NUEVO: helper para booleanos
const fmtBool = (v) => (v === true ? "Sí" : v === false ? "No" : "-");

export default function DetalleUsuario() {
  const location = useLocation();
  const [sp] = useSearchParams();
  const { id: idFromParams } = useParams(); // por si algún día usas /:id
  const idFromQuery = sp.get("ver");
  const id = idFromParams ?? idFromQuery;

  const userFromState = location.state?.user;
  const [user, setUser] = useState(userFromState || null);
  const [loading, setLoading] = useState(!userFromState);
  const [error, setError] = useState(null);

  // Cargar por ID si no vino en state
  useEffect(() => {
    if (userFromState) return;
    if (!id) {
      setError("Falta el parámetro de usuario.");
      setLoading(false);
      return;
    }
    setLoading(true);
    apiClient
      .get("/api/consulta-aprobacion", { params: { per_page: 1000 } })
      .then((res) => {
        const rows = Array.isArray(res.data?.data) ? res.data.data : res.data || [];
        const found = rows.find((u) => String(u.id) === String(id)) || null;
        setUser(found);
        if (!found) setError(`No se encontró el usuario #${id}`);
      })
      .catch((e) => {
        console.error(e);
        setError("No se pudo cargar el usuario.");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [id, userFromState]);

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse rounded-2xl border border-indigo-100 bg-gradient-to-r from-pink-50 to-indigo-50 p-6">
          <div className="h-5 w-40 bg-indigo-200/50 rounded mb-4" />
          <div className="h-10 w-full bg-indigo-200/40 rounded" />
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="p-6">
        <div className="rounded-2xl border border-rose-100 bg-rose-50 p-6">
          <h2 className="font-semibold mb-2">{error || `No se encontró el usuario #${id}`}</h2>
          <Link
            to={location.pathname} // vuelve a la misma ruta PERO sin el query (?ver=)
            className="inline-block mt-2 px-4 py-2 rounded-lg bg-indigo-100 border border-indigo-200 hover:bg-indigo-200"
            replace
          >
            ← Volver
          </Link>
        </div>
      </div>
    );
  }

  const fullName = [user?.nombre, user?.ape_paterno, user?.ape_materno].filter(Boolean).join(" ");
  const roleName = user?.rol?.nombre || "-";
  const estadoTxt = user?.estado ? "Habilitado" : "Inhabilitado";
  const createdFmt = formatDateTime(user?.created_at);

  const baseFields = useMemo(
    () => [
      { label: "Nombre: ", value: fullName || "—" },
      { label: "Usuario: ", value: user?.name },
      { label: "Email: ", value: user?.email },
      { label: "Teléfono: ", value: user?.telefono },
    ],
    [fullName, user, createdFmt]
  );

  let extra = [];
  if (user?.apoderado) {
    const a = user.apoderado;
    extra = [
      { label: "Tipo documento: ", value: a?.tipo_documento },
      { label: "N° documento: ", value: a?.num_documento },
      { label: "Fecha nacimiento: ", value: a?.fecha_nacimiento },
      { label: "País: ", value: a?.pais },
      { label: "Región: ", value: a?.region },
      { label: "Ciudad: ", value: a?.ciudad },
      { label: "Dirección: ", value: a?.direccion },
      { label: "Medio preferido: ", value: a?.medio_preferido },
      { label: "Contacto emergencia: ", value: a?.contacto_emergencia },
      { label: "Tel. emergencia: ", value: a?.tel_emergencia },
      { label: "Parentesco: ", value: a?.parentesco },
      { label: "Idioma: ", value: a?.idioma },
      { label: "Ocupación: ", value: a?.ocupacion },
    ];
    //Mostrar resumen de pacientes (por si también quieres mantener este resumen)
    const pacs = Array.isArray(a?.pacientes) ? a.pacientes : [];
    if (pacs.length) {
      const lista = pacs
        .map(p =>
          [p?.nombre, p?.apellido_paterno, p?.apellido_materno]
            .filter(Boolean)
            .join(" ")
        )
        .join(", ");
      extra.push({ label: "Pacientes a cargo (resumen)", value: lista });
    } else {
      extra.push({ label: "Pacientes a cargo (resumen)", value: "—" });
    }
  } else if (user?.facilitadora) {
    const f = user.facilitadora;
    extra = [
      { label: "Tipo documento: ", value: f?.tipo_documento },
      { label: "N° documento: ", value: f?.num_documento },
      { label: "Fecha nacimiento: ", value: f?.fecha_nacimiento },
      { label: "País: ", value: f?.pais },
      { label: "Región: ", value: f?.region },
      { label: "Ciudad: ", value: f?.ciudad },
      { label: "Colegiatura N°: ", value: f?.colegiatura_numero },
      { label: "Entidad colegiatura: ", value: f?.colegiatura_entidad },
      { label: "Vigencia colegiatura: ", value: f?.colegiatura_vigencia },
      { label: "Modalidades: ", value: f?.modalidades },
      { label: "Años experiencia: ", value: f?.anios_experiencia },
      { label: "Descripción: ", value: f?.descripcion_perfil },
      { label: "Idiomas: ", value: f?.idiomas },
    ];
  } else if (user?.mentora) {
    const m = user.mentora;
    extra = [
      { label: "Tipo documento: ", value: m?.tipo_documento },
      { label: "N° documento: ", value: m?.num_documento },
      { label: "Fecha nacimiento: ", value: m?.fecha_nacimiento },
      { label: "País: ", value: m?.pais },
      { label: "Región: ", value: m?.region },
      { label: "Ciudad: ", value: m?.ciudad },
      { label: "Resumen experiencia: ", value: m?.resumen_experiencia },
      { label: "Formación TCA: ", value: m?.formacion_tca },
      { label: "Área asesora: ", value: m?.area_asesora },
      { label: "Idioma: ", value: m?.idioma },
    ];
  }

  //Pacientes completos si es apoderado
  const pacientes = Array.isArray(user?.apoderado?.pacientes)
    ? user.apoderado.pacientes
    : [];

  return (
    <div className="p-4 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <Link
          to={location.pathname} // quita ?ver=
          className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300"
          replace
        >
          ← Volver
        </Link>
      </div>

      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-pink-50 to-indigo-50 p-6 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-lg md:text-xl font-semibold">{fullName || "—"}</h1>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="px-3 py-1 rounded-full text-xs bg-purple-100 text-purple-700">{roleName}</span>
              <span className={`px-3 py-1 rounded-full text-xs ${user?.estado ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                {estadoTxt}
              </span>
            </div>
          </div>
          <div className="px-3 py-1 rounded-full text-xs bg-sky-100 text-sky-700 self-start">
            ID: {user?.id}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {baseFields.map((f) => (
            <Field key={f.label} label={f.label} value={f.value} />
          ))}
          {extra.map((f) => (
            <Field key={f.label} label={f.label} value={f.value} />
          ))}
        </div>
      </div>

      {/*Sección completa de pacientes (solo si es Apoderado) */}
      {user?.apoderado && (
        <div className="rounded-2xl border border-sky-100 bg-white p-6 shadow-sm mt-6">
          <h3 className="font-semibold text-base mb-4">Pacientes a cargo</h3>

          {pacientes.length === 0 ? (
            <p className="text-sm text-gray-500">Sin pacientes registrados.</p>
          ) : (
            <div className="space-y-6">
              {pacientes.map((p, idx) => {
                const nombreCompleto = [p?.nombre, p?.apellido_paterno, p?.apellido_materno]
                  .filter(Boolean)
                  .join(" ");

                return (
                  <div
                    key={p.id ?? idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/40 p-4"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-semibold">
                        Paciente {idx + 1}: {nombreCompleto || "—"}
                      </h4>
                      <span className="text-xs text-gray-500">
                        ID: {p?.id ?? "—"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Nombre: " value={p?.nombre} />
                      <Field label="Apellido paterno: " value={p?.apellido_paterno} />
                      <Field label="Apellido materno: " value={p?.apellido_materno} />
                      <Field label="Fecha nacimiento: " value={formatDate(p?.fecha_nacimiento)} />
                      <Field label="Tipo documento: " value={p?.tipo_documento} />
                      <Field label="N° documento: " value={p?.num_documento} />
                      <Field label="País: " value={p?.pais} />
                      <Field label="Región: " value={p?.region} />
                      <Field label="Ciudad: " value={p?.ciudad} />
                      <Field label="Dirección: " value={p?.direccion} />
                      <Field label="Grado escolar: " value={p?.grado_escolar} />
                      <Field label="Alergias: " value={p?.alergias} />
                      <Field label="Medicación actual: " value={p?.medicacion_actual} />
                      <Field label="Obs. de salud: " value={p?.observaciones_salud} />
                      <Field label="Consentimiento apoderado: " value={fmtBool(p?.consentimiento_apoderado)} />
                      <Field label="Autorización compartir info: " value={fmtBool(p?.autorizacion_compartir_info)} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
