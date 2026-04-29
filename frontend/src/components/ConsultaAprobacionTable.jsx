import React, { useEffect, useMemo, useState } from "react";
import apiClient from "../apiClient";
import { Link, useSearchParams } from "react-router-dom";
import DetalleUsuario from "./DetalleUsuario"; // detalle en components
import "../styles/consulta-aprobacion.css";

export default function ConsultaAprobacionTable() {
  const [original, setOriginal] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [q, setQ] = useState("");
  const [rol, setRol] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  // Paginación
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // 🔎 leer ?ver=ID (hook siempre llamado)
  const [search] = useSearchParams();
  const verId = search.get("ver");

  // Carga de datos (hook SIEMPRE llamado)
  useEffect(() => {
    // si estás viendo el detalle, no hace falta cargar la tabla
    if (verId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    apiClient
      .get("/api/consulta-aprobacion", { params: { per_page: 1000, estado: 0 } }) //solo inhabilitados
      .then((res) => {
        const rows = Array.isArray(res.data?.data) ? res.data.data : res.data || [];
        setOriginal(rows);
        setLoading(false);
      })
      .catch(() => {
        setOriginal([]);
        setLoading(false);
      });
  }, [verId]);

  // Excluir SIEMPRE Admin / Operario
  const EXCLUDED = useMemo(() => new Set(["admin", "operario"]), []);

  // Opciones de rol (sin Admin/Operario)
  const rolesOptions = useMemo(() => {
    const set = new Set();
    original.forEach((u) => {
      const r = u?.rol?.nombre;
      if (r && !EXCLUDED.has(String(r).toLowerCase())) set.add(r);
    });
    return Array.from(set).sort();
  }, [original, EXCLUDED]);

  const norm = (s) => (s || "").toString().toLowerCase().trim();

  const inDateRange = (isoDate, from, to) => {
    if (!isoDate) return false;
    const t = new Date(isoDate).getTime();
    if (from && t < new Date(from + "T00:00:00").getTime()) return false;
    if (to && t > new Date(to + "T23:59:59").getTime()) return false;
    return true;
  };

  const filtered = useMemo(() => {
    const qn = norm(q);

    // Base: inhabilitados + excluir roles indeseados
    let arr = original.filter(
      (u) => u.estado === 0 && !EXCLUDED.has(norm(u?.rol?.nombre))
    );

    // Orden
    arr.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));

    // Filtro rol (ya sin excluidos)
    if (rol) arr = arr.filter((u) => norm(u?.rol?.nombre) === norm(rol));

    // Rango fechas
    if (from || to) arr = arr.filter((u) => inDateRange(u?.created_at, from, to));

    // Búsqueda
    if (qn) {
      arr = arr.filter((u) => {
        const campos = [
          u?.nombre,
          u?.ape_paterno,
          u?.ape_materno,
          u?.name,
          u?.email,
          u?.telefono,
          u?.rol?.nombre,
        ]
          .map(norm)
          .join(" ");
        return campos.includes(qn);
      });
    }

    return arr;
  }, [original, q, rol, from, to, EXCLUDED]);

  const total = filtered.length;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const pageClamped = Math.min(page, lastPage);
  const rows = filtered.slice((pageClamped - 1) * pageSize, pageClamped * pageSize);

  const toggleEstado = async (id) => {
    try {
      const res = await apiClient.patch(`/api/consulta-aprobacion/${id}/cambiar-estado`);
      const { nuevo_estado } = res.data || {};
      if (nuevo_estado) {
        setOriginal((prev) => prev.filter((u) => u.id !== id));
      } else {
        setOriginal((prev) => prev.map((u) => (u.id === id ? { ...u, estado: 0 } : u)));
      }
    } catch (err) {
      console.error("Error cambiando estado:", err);
    }
  };

  // ⬇️ Render
  if (verId) {
    return <DetalleUsuario />; // Detalle basado en ?ver=ID
  }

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

  return (
    <div className="p-4 md:p-6">

      <div className="ca-container">
        {/* Encabezado */}
        <p className="ca-subtitle">
          Listado de <span className="ca-subtitle-strong">solicitud de nuevos usuarios</span> de la plataforma.
        </p>
        {/* Filtros */}
        <div className="ca-filters">
          <input
            type="text"
            placeholder="Buscar…"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            className="ca-input"
          />

          <select
            value={rol}
            onChange={(e) => { setRol(e.target.value); setPage(1); }}
            className="ca-select"
          >
            <option value="">Todos los roles</option>
            {rolesOptions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>

          <input
            type="date"
            value={from}
            onChange={(e) => { setFrom(e.target.value); setPage(1); }}
            className="ca-date"
          />

          <input
            type="date"
            value={to}
            onChange={(e) => { setTo(e.target.value); setPage(1); }}
            className="ca-date"
          />
        </div>

        <div className="ca-bar">
          <span className="ca-badge">Resultados: {total}</span>
        </div>

        {/* Tabla */}
        <div className="ca-table-card overflow-x-auto">
          <table className="min-w-full">
            <thead className="ca-thead">
              <tr className="text-left text-sm">
                <th className="ca-th">Nombre</th>
                <th className="ca-th">Email</th>
                <th className="ca-th">Teléfono</th>
                <th className="ca-th">Rol</th>
                <th className="ca-th">Estado</th>
                <th className="ca-th text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((u, idx) => (
                <tr key={u.id} className="ca-row text-sm">
                  <td className="ca-td">{[u.nombre, u.ape_paterno, u.ape_materno].filter(Boolean).join(" ")}</td>
                  <td className="ca-td">{u.email || "-"}</td>
                  <td className="ca-td">{u.telefono || "-"}</td>
                  <td className="ca-td">{u.rol?.nombre || "-"}</td>
                  <td className="ca-td">
                    <span className="ca-badge">Inhabilitado</span>
                  </td>
                  <td className="ca-td">
                    <div className="ca-actions">
                      <Link
                        to={`?ver=${u.id}`}
                        state={{ user: u }}
                        className="btn-soft"
                        title="Ver detalles"
                      >
                        Detalles
                      </Link>
                      <button
                        onClick={() => toggleEstado(u.id)}
                        className="btn-soft btn-success"
                        title="Habilitar"
                      >
                        Habilitar
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr><td className="ca-td text-center" colSpan="6">Sin resultados</td></tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Paginación */}
        <div className="ca-pager">
          <button
            disabled={pageClamped <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn"
          >
            Anterior
          </button>

          <span className="muted">
            Página <strong>{pageClamped}</strong> de <strong>{lastPage}</strong>
          </span>

          <button
            disabled={pageClamped >= lastPage}
            onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
            className="btn"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
}
