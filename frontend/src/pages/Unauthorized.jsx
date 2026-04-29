export default function Unauthorized() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gradient-to-br from-brand-aqua/20 to-brand-peach/20 px-6 text-center">
      {/* Ícono */}
      <div className="w-24 h-24 flex items-center justify-center bg-red-100 text-red-500 rounded-full shadow-md mb-6 animate-bounce">
        <span className="material-icons text-6xl">lock</span>
      </div>

      {/* Texto principal */}
      <h1 className="text-3xl md:text-4xl font-extrabold text-brand-black mb-4">
        Acceso denegado
      </h1>
      <p className="text-lg text-brand-black/70 max-w-md mb-8">
        Lo sentimos, no tienes permisos para acceder a esta página.  
        Si crees que esto es un error, contacta con el administrador.
      </p>

      {/* Botón volver */}
      <a
        href="/dashboard"
        className="px-6 py-3 bg-brand-aqua text-brand-black font-semibold rounded-lg shadow-md hover:bg-brand-peach hover:text-white transition-all duration-300 transform hover:scale-105"
      >
        Volver al inicio
      </a>
    </div>
  );
}
