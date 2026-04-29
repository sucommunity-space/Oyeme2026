import React, { useEffect, useState } from "react";

export default function EmailContactoField({
  defaultEmail = "",
  value = "",
  onChange,
  className = "",
}) {
  const [useOtro, setUseOtro] = useState(Boolean(value));
  const [email, setEmail] = useState(value);

  useEffect(() => {
    setUseOtro(Boolean(value));
    setEmail(value || "");
  }, [value]);

  const handleToggle = (e) => {
    const checked = e.target.checked;
    setUseOtro(checked);
    if (!checked) {
      setEmail("");
      onChange && onChange(""); // sin valor => backend usará el correo del usuario
    }
  };

  const handleEmailChange = (e) => {
    const v = e.target.value;
    setEmail(v);
    onChange && onChange(v);
  };

  return (
    <div className={className}>
      <label className="block text-sm font-medium mb-1">Correo de contacto</label>

      {!useOtro && (
        <div className="text-sm text-gray-700 mb-2">
          Usaremos tu correo registrado:{" "}
          <span className="font-medium">{defaultEmail || "—"}</span>
        </div>
      )}

      <label className="inline-flex items-center gap-2 mb-2">
        <input type="checkbox" checked={useOtro} onChange={handleToggle} />
        <span>Usar otro correo para esta cita</span>
      </label>

      {useOtro && (
        <input
          type="email"
          placeholder="nombre@correo.com"
          value={email}
          onChange={handleEmailChange}
          className="w-full border rounded px-3 py-2"
        />
      )}

      <p className="mt-1 text-xs text-gray-500">
        Si no marcas la casilla, invitaremos al correo de tu cuenta.
      </p>
    </div>
  );
}
