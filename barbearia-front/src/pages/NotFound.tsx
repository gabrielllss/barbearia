import { useNavigate } from "react-router-dom";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="page-panel">
      <h1 className="section-title">Página não encontrada</h1>
      <div className="card">
        <p>O caminho que você tentou acessar não existe.</p>
        <button className="button-secondary" style={{ marginTop: 24 }} onClick={() => navigate("/")}>
          Voltar para o início
        </button>
      </div>
    </div>
  );
}
