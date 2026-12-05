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
        <Card title={tcc.titulo}>
          <p>Status: <Badge>{tcc.status}</Badge></p>
          <ol className="list-group list-group-numbered list-group-horizontal-md">
            {etapas.map((etapa, i) => (
              <li key={etapa} className={`list-group-item flex-fill ${i < concluidas[tcc.status] ? 'list-group-item-success' : ''}`}>
                {etapa}
              </li>
            ))}
          </ol>
        </Card>
      )}
      {periodo && (
        <div className="row">
          <div className="col-md-4">
            <Card title="Prazo pré-banca">{periodo.prazoEnvioPreBanca.split('-').reverse().join('/')}</Card>
          </div>
          <div className="col-md-4">
            <Card title="Janela de agendamento">
              {periodo.inicioAgendamento.split('-').reverse().join('/')} a {periodo.fimAgendamento.split('-').reverse().join('/')}
            </Card>
          </div>
          <div className="col-md-4">
            <Card title="Prazo versão final">{periodo.prazoEnvioVersaoFinal.split('-').reverse().join('/')}</Card>
          </div>
        </div>
      )}
    </>
  );
}
