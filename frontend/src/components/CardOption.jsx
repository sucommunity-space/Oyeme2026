import React from "react";
import { useNavigate } from 'react-router-dom';

export default function CardOption({ tipo, titulo, descripcion }) {
  const navigate = useNavigate();
  return (
    <div
      onClick={() => navigate(`/registro/${tipo}`)}
      style={{
        border: '1px solid #ccc',
        borderRadius: '10px',
        padding: '20px',
        width: '250px',
        cursor: 'pointer',
        textAlign: 'center',
        background: '#f9f9f9',
      }}
    >
      <h3>{titulo}</h3>
      <p>{descripcion}</p>
      <button style={{ marginTop: '10px' }}>Seleccionar</button>
    </div>
  );
}

