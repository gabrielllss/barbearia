import { useNavigate } from "react-router-dom";

export default function Sucesso() {
  const navigate = useNavigate();

  return (
    <div className="page-panel">
      <h1 className="section-title">Pagamento aprovado</h1>
      <div className="card">
        <p>Seu agendamento foi confirmado com sucesso.</p>
        <div className="summary-row" style={{ marginTop: "24px" }}>
          <span className="summary-label">Status</span>
          <span className="status-badge">Concluído</span>
        </div>
        <button className="button-primary" style={{ marginTop: 24 }} onClick={() => navigate("/")}>
          Voltar ao agendamento
        </button>
      </div>
    </div>
  );
}
