import { useEffect, useState, type FormEvent } from 'react';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import InputData from '../components/InputData';
import Modal from '../components/Modal';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { AlunoComUsuario } from '../models/Aluno';
import { temConflitoDeSala, type BancaDetalhada, type StatusBanca } from '../models/Banca';
import type { Sala } from '../models/Sala';
import { alunoService } from '../services/alunoService';
import { bancaService } from '../services/bancaService';
import { salaService } from '../services/salaService';
import { tccService } from '../services/tccService';

const statusBanca: StatusBanca[] = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA', 'REALIZADA', 'CANCELADA'];

// Cores dos números dos contadores, como no Figma.
const corDoContador: Record<StatusBanca, string> = {
  SOLICITADA: 'warning', CONFIRMADA: 'primary', REAGENDADA: 'info', REALIZADA: 'success', CANCELADA: 'secondary',
};

export default function AgendaBancas() {
  const [bancas, setBancas] = useState<BancaDetalhada[]>([]);
  const [alunos, setAlunos] = useState<AlunoComUsuario[]>([]);
  const [salas, setSalas] = useState<Sala[]>([]);
  const [filtro, setFiltro] = useState('');
  const [reagendando, setReagendando] = useState<BancaDetalhada | null>(null);
  const [formReagendar, setFormReagendar] = useState({ dataHoraInicio: '', duracaoMinutos: 90, salaId: '' });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      setBancas(await bancaService.listar<BancaDetalhada>(
        '?_expand=tcc&_expand=sala&_embed=membrosBanca&_sort=dataHoraInicio',
      ));
      setAlunos(await alunoService.listar<AlunoComUsuario>('?_expand=usuario'));
      setSalas(await salaService.listar());
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar a agenda.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function confirmar(banca: BancaDetalhada) {
    try {
      await bancaService.atualizar(banca.id, { status: 'CONFIRMADA' });
      await tccService.atualizar(banca.tccId, { status: 'AGENDADO' });
      setMensagem({ variant: 'success', texto: 'Banca confirmada.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao confirmar a banca.' });
    }
  }

  async function cancelar(banca: BancaDetalhada) {
    if (!confirm('Cancelar esta banca?')) return;
    try {
      await bancaService.atualizar(banca.id, { status: 'CANCELADA' });
      await tccService.atualizar(banca.tccId, { status: 'APTO_BANCA' });
      setMensagem({ variant: 'success', texto: 'Banca cancelada.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao cancelar a banca.' });
    }
  }

  function abrirReagendar(banca: BancaDetalhada) {
    setReagendando(banca);
    setErros({});
    setFormReagendar({ dataHoraInicio: banca.dataHoraInicio, duracaoMinutos: banca.duracaoMinutos, salaId: String(banca.salaId ?? '') });
  }

  async function reagendar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!reagendando) return;
    const remota = reagendando.modalidade === 'REMOTA';
    const dados = {
      id: reagendando.id,
      dataHoraInicio: formReagendar.dataHoraInicio,
      duracaoMinutos: formReagendar.duracaoMinutos,
      salaId: remota ? null : Number(formReagendar.salaId),
    };
    const novos: Record<string, string> = {};
    if (!dados.dataHoraInicio) novos.dataHoraInicio = 'Informe a data e a hora.';
    if (dados.duracaoMinutos < 30) novos.duracaoMinutos = 'A duração mínima é de 30 minutos.';
    if (!remota && !formReagendar.salaId) novos.salaId = 'Escolha a sala.';
    else if (dados.dataHoraInicio && temConflitoDeSala(dados, bancas)) novos.salaId = 'Esta sala já tem uma banca nesse horário.';
    setErros(novos);
    if (Object.keys(novos).length) return;
    try {
      const { id, ...alteracoes } = dados;
      await bancaService.atualizar(id, { ...alteracoes, status: 'REAGENDADA' });
      setReagendando(null);
      setMensagem({ variant: 'success', texto: 'Banca reagendada. Confirme-a novamente.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao reagendar a banca.' });
    }
  }

  const visiveis = filtro ? bancas.filter((b) => b.status === filtro) : bancas;

  return (
    <>
      <h1 className="h3 mb-4">Agenda de bancas</h1>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      <div className="row">
        {statusBanca.slice(0, 4).map((s) => (
          <div className="col-6 col-md-3" key={s}>
            <Card>
              <small className="text-muted">{s.charAt(0) + s.slice(1).toLowerCase()}s</small>
              <div className={`fs-2 fw-bold text-${corDoContador[s]}`}>{bancas.filter((b) => b.status === s).length}</div>
            </Card>
          </div>
        ))}
      </div>
      <Card>
        <div className="col-md-4">
          <Select label="Filtrar por status" name="filtro" value={filtro}
            options={statusBanca.map((s) => ({ value: s, label: s }))} onChange={(e) => setFiltro(e.target.value)} />
        </div>
        {carregando ? <Spinner /> : (
          <Table
            data={visiveis}
            columns={[
              { titulo: 'Data / hora', valor: (b) => new Date(b.dataHoraInicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) },
              { titulo: 'Aluno', valor: (b) => alunos.find((a) => a.id === b.tcc.alunoId)?.usuario.nome },
              { titulo: 'Título', valor: (b) => b.tcc.titulo },
              { titulo: 'Sala', valor: (b) => b.sala?.nome ?? 'Remota' },
              { titulo: 'Membros', valor: (b) => b.membrosBanca.length },
              { titulo: 'Status', valor: (b) => <Badge>{b.status}</Badge> },
            ]}
            renderActions={(b) => {
              if (!['SOLICITADA', 'CONFIRMADA', 'REAGENDADA'].includes(b.status)) return null;
              const conflito = temConflitoDeSala(b, bancas);
              return (
                <>
                  {b.status !== 'CONFIRMADA' && (conflito
                    ? <span className="text-danger small">Sala ocupada</span>
                    : <Button size="sm" variant="success" onClick={() => confirmar(b)}>Confirmar</Button>)}
                  <Button size="sm" variant="outline-secondary" onClick={() => abrirReagendar(b)}>Reagendar</Button>
                  <Button size="sm" variant="outline-danger" onClick={() => cancelar(b)}>Cancelar</Button>
                </>
              );
            }}
          />
        )}
      </Card>

      <Modal show={!!reagendando} title="Reagendar banca" onClose={() => setReagendando(null)}>
        <form onSubmit={reagendar} noValidate>
          <InputData label="Data e hora" name="dataHoraInicio" comHora value={formReagendar.dataHoraInicio}
            error={erros.dataHoraInicio} onChange={(valor) => setFormReagendar({ ...formReagendar, dataHoraInicio: valor })} />
          <Input label="Duração (minutos)" name="duracaoMinutos" type="number" min={30} step={15}
            value={formReagendar.duracaoMinutos} error={erros.duracaoMinutos}
            onChange={(e) => setFormReagendar({ ...formReagendar, duracaoMinutos: Number(e.target.value) })} />
          {reagendando?.modalidade !== 'REMOTA' && (
            <Select label="Sala" name="salaId" value={formReagendar.salaId} error={erros.salaId}
              options={salas.map((s) => ({ value: s.id, label: `Bloco ${s.bloco} – ${s.nome}` }))}
              onChange={(e) => setFormReagendar({ ...formReagendar, salaId: e.target.value })} />
          )}
          <Button type="submit">Salvar novo horário</Button>
        </form>
      </Modal>
    </>
  );
}
