export default function FormCommon({ form, setForm }) {
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  return (
    <>
      <input name="name" placeholder="Nombre de usuario" value={form.name} onChange={handleChange} required />
      <input name="nombre" placeholder="Nombre real" value={form.nombre} onChange={handleChange} required />
      <input name="ape_paterno" placeholder="Apellido paterno" value={form.ape_paterno} onChange={handleChange} />
      <input name="ape_materno" placeholder="Apellido materno" value={form.ape_materno} onChange={handleChange} />
      <input name="telefono" placeholder="Teléfono" value={form.telefono} onChange={handleChange} />
      <input type="email" name="email" placeholder="Correo" value={form.email} onChange={handleChange} required />
      <input type="password" name="password" placeholder="Contraseña" value={form.password} onChange={handleChange} required />
      <input type="password" name="password_confirmation" placeholder="Confirmar contraseña" value={form.password_confirmation} onChange={handleChange} required />
    </>
  );
}
