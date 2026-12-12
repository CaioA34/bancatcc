import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Card from '../components/Card';
import Spinner from '../components/Spinner';
import type { Periodo } from '../models/Periodo';
import type { StatusTcc, Tcc } from '../models/Tcc';
import { authService } from '../services/authService';
import { periodoService } from '../services/periodoService';
import { buscarTccDoUsuario } from '../services/tccService';

// "2026-11-20" -> "20/11/2026"
const data = (iso: string) => iso.split('-').reverse().join('/');

const etapas = ['TCC cadastrado', 'PDF pré-banca aprovado', 'Banca agendada', 'Resultado'];

// Quantas etapas já foram concluídas em cada status do TCC.
const concluidas: Record<StatusTcc, number> = {
  EM_ANDAMENTO: 1, APTO_BANCA: 2, AGENDADO: 3, APROVADO: 4, APROVADO_COM_RESSALVAS: 4, REPROVADO: 4, CONCLUIDO: 4,
};

export default function PainelAluno() {
  const usuario = authService.usuarioLogado()!;
  const [tcc, setTcc] = useState<Tcc>();
  const [periodo, setPeriodo] = useState<Periodo>();
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      const { tcc } = await buscarTccDoUsuario(usuario.id);
      setTcc(tcc);
      if (tcc) setPeriodo(await periodoService.buscarPorId(tcc.periodoId));
    } catch {
      setErro('Erro ao carregar o painel.');
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  if (carregando) return <Spinner />;

  return (
    <>
      <h1 className="h3">Olá, {usuario.nome.split(' ')[0]}</h1>
      <p className="text-muted mb-4">Acompanhe o andamento do seu TCC.</p>
      {erro && <Alert variant="danger">{erro}</Alert>}
      {!tcc && !erro && (
        <Alert variant="info">Você ainda não cadastrou seu TCC. <Link to="/aluno/tcc">Cadastrar agora</Link></Alert>
      )}
      {tcc && (
        <Card>
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div>
              <small className="text-muted">Meu TCC</small>
              <h2 className="h5 fw-bold mb-0">{tcc.titulo}</h2>
            </div>
            <Badge>{tcc.status}</Badge>
          </div>
          <div className="d-flex text-center border-top pt-3">
            {etapas.map((etapa, i) => {
              const feita = i < concluidas[tcc.status];
              const atual = i === concluidas[tcc.status];
              return (
                <div key={etapa} className="flex-fill">
                  <span style={{ width: 32, height: 32 }}
                    className={`rounded-circle d-inline-flex align-items-center justify-content-center mb-1 ${feita ? 'bg-success text-white' : atual ? 'bg-primary text-white' : 'border text-muted'}`}>
                    {feita ? <i className="bi bi-check-lg"></i> : i + 1}
                  </span>
                  <div className={`small ${atual ? 'fw-semibold' : 'text-muted'}`}>{etapa}</div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
      {periodo && tcc && (
        <div className="row">
          <div className="col-md-4">
            <Card>
              <small className="text-muted">Prazo pré-banca</small>
              <div className="fs-3 fw-bold">{data(periodo.prazoEnvioPreBanca)}</div>
            </Card>
          </div>
          <div className="col-md-4">
            <Card>
              <small className="text-muted">Janela de agendamento</small>
              <div className="fs-3 fw-bold">{data(periodo.inicioAgendamento).slice(0, 5)} – {data(periodo.fimAgendamento).slice(0, 5)}</div>
              {tcc.status === 'APTO_BANCA' && <Link className="btn btn-primary btn-sm mt-1" to="/aluno/banca">Solicitar banca</Link>}
            </Card>
          </div>
          <div className="col-md-4">
            <Card>
              <small className="text-muted">Prazo versão final</small>
              <div className="fs-3 fw-bold">{data(periodo.prazoEnvioVersaoFinal)}</div>
              <small className="text-muted">Após a defesa</small>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
