import { useState, useRef } from "react";
import { Camera, Trash2, Eye, X } from "lucide-react";

export default function PerfilCard({
  user,
  previewUrl,
  colors,
  triggerFileInput, // lo dejo por compatibilidad, pero ya no se usa
  handleFileUpload,
  handleDeletePhoto,
  showConfirmation,
}) {
  const [showImageModal, setShowImageModal] = useState(false);
  const fileInputRef = useRef(null);

  // Obtiene la foto a mostrar
  const getProfilePhoto = () => {
    if (previewUrl) return previewUrl;
    if (user.foto_perfil_url) return user.foto_perfil_url;
    if (user.foto_perfil)
      return `${import.meta.env.VITE_API_URL}/storage/${user.foto_perfil}?t=${Date.now()}`;
    return (
      "https://ui-avatars.com/api/?name=" +
      (user.nombre || "U") +
      "&background=" +
      colors.teal.substring(1) +
      "&color=" +
      colors.white.substring(1) +
      "&bold=true&size=128"
    );
  };

  // Abre el selector de archivos usando la ref local
  const openFileDialog = () => {
    if (fileInputRef.current) {
      // reset para permitir seleccionar el mismo archivo de nuevo
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  return (
    <>
      {/* Card */}
      <div
        className="w-full lg:w-1/3 rounded-2xl shadow-lg transition-all duration-300 hover:shadow-xl p-6 flex flex-col items-center"
        style={{ backgroundColor: "rgba(0, 255, 255, 0.15)" }}
      >
        {/* Foto perfil */}
        <div className="relative group">
          <div
            className="w-32 h-32 rounded-full border-4 shadow-lg cursor-pointer transition-all duration-300 group-hover:ring-2 flex items-center justify-center overflow-hidden"
            style={{ borderColor: colors.white }}
            onClick={() => setShowImageModal(true)}
          >
            <img
              src={getProfilePhoto()}
              alt="Foto de perfil"
              className="w-full h-full object-cover"
            />
          </div>

          {/* Overlay visual (no bloquea el click) */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <span
              className="text-xs px-3 py-1.5 rounded-full flex items-center gap-1"
              style={{ backgroundColor: `${colors.black}99`, color: colors.white }}
            >
              <Eye size={14} /> Ver
            </span>
          </div>
        </div>

        {/* Botones foto */}
        <div className="mt-6 flex flex-col gap-3 w-full">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/jpg,image/jpeg,image/png"
            className="hidden"
          />

          {/* Cambiar Foto */}
          <button
            onClick={openFileDialog}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-300 shadow-md"
            style={{ backgroundColor: colors.teal, color: colors.white }}
            onMouseOver={(e) =>
              (e.currentTarget.style.backgroundColor = colors.orange)
            }
            onMouseOut={(e) =>
              (e.currentTarget.style.backgroundColor = colors.teal)
            }
          >
            <Camera size={18} /> Cambiar Foto
          </button>

          {/* Eliminar Foto */}
          {(user.foto_perfil || user.foto_perfil_url || previewUrl) && (
            <button
              onClick={() =>
                showConfirmation(
                  "¿Estás seguro de que quieres eliminar tu foto de perfil?",
                  handleDeletePhoto
                )
              }
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-300 shadow-md"
              style={{ backgroundColor: `${colors.peach}20`, color: colors.orange }}
              onMouseOver={(e) =>
                (e.currentTarget.style.backgroundColor = `${colors.peach}40`)
              }
              onMouseOut={(e) =>
                (e.currentTarget.style.backgroundColor = `${colors.peach}20`)
              }
            >
              <Trash2 size={18} /> Eliminar Foto
            </button>
          )}
        </div>

        {/* Info usuario */}
        <h2 className="mt-6 text-xl font-bold" style={{ color: colors.cocoa }}>
          {user.nombre} {user.ape_paterno}
        </h2>
        <p className="text-sm mt-1" style={{ color: colors.cocoa }}>
          {user.email}
        </p>
        <span
          className="mt-3 px-4 py-1.5 text-xs font-semibold rounded-full"
          style={{
            backgroundColor:
              user.estado === "Activo" ? `${colors.teal}20` : `${colors.peach}20`,
            color: user.estado === "Activo" ? colors.teal : colors.orange,
          }}
        >
          {user.estado || "Activo"}
        </span>
      </div>

      {/* Modal para ver foto */}
      {showImageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full flex flex-col items-center">
            <button
              onClick={() => setShowImageModal(false)}
              className="absolute top-3 right-3 text-gray-600 hover:text-red-500"
            >
              <X size={24} />
            </button>
            <img
              src={getProfilePhoto()}
              alt="Foto de perfil grande"
              className="w-full max-h-[80vh] object-contain rounded-b-2xl"
            />
          </div>
        </div>
      )}
    </>
  );
}
