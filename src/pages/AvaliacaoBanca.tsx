import { useEffect, useState, type FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import TextArea from '../components/TextArea';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import { calcularResultado, type Avaliacao } from '../models/Avaliacao';
import type { BancaDetalhada } from '../models/Banca';
import type { MembroBanca } from '../models/MembroBanca';
import type { ProfessorComUsuario } from '../models/Professor';
import { arquivoService } from '../services/arquivoService';
import { authService } from '../services/authService';
import { avaliacaoService } from '../services/avaliacaoService';
import { bancaService } from '../services/bancaService';
import { membroBancaService } from '../services/membroBancaService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';

// Critérios da tela do Figma; só a soma é gravada como nota.
const criterios = [
  { campo: 'texto', label: 'Texto e fundamentação (0–3)', max: 3 },
  { campo: 'metodologia', label: 'Metodologia e resultados (0–4)', max: 4 },
  { campo: 'apresentacao', label: 'Apresentação oral (0–2)', max: 2 },
  { campo: 'arguicao', label: 'Arguição (0–1)', max: 1 },
];

export default function AvaliacaoBanca() {
  const usuario = authService.usuarioLogado()!;
  const { membroId } = useParams();
  const [membro, setMembro] = useState<MembroBanca>();
  const [banca, setBanca] = useState<BancaDetalhada>();
  const [arquivo, setArquivo] = useState<ArquivoTcc>();
  const [professores, setProfessores] = useState<ProfessorComUsuario[]>([]);
  const [avaliacoes, setAvaliacoes] = useState<Avaliacao[]>([]);
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [parecer, setParecer] = useState('');
  const [exigeCorrecoes, setExigeCorrecoes] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      const [professor] = await professorService.listar(`?usuarioId=${usuario.id}`);
      const membro = await membroBancaService.buscarPorId(Number(membroId));
      if (membro.professorId !== professor.id) {
        setMensagem({ variant: 'danger', texto: 'Você não faz parte desta banca.' });
        return;
      }
      const [banca] = await bancaService.listar<BancaDetalhada>(
        `?id=${membro.bancaId}&_expand=tcc&_expand=sala&_embed=membrosBanca`,
      );
      setMembro(membro);
      setBanca(banca);
      setArquivo(await arquivoService.buscarPorId(banca.arquivoAvaliadoId));
      setProfessores(await professorService.listar<ProfessorComUsuario>('?_expand=usuario'));
      const ids = banca.membrosBanca.map((m) => m.id);
      setAvaliacoes((await avaliacaoService.listar()).filter((a) => ids.includes(a.membroBancaId)));
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar a banca.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  if (carregando) return <Spinner />;
  if (!membro || !banca) return mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>;

  const minhaAvaliacao = avaliacoes.find((a) => a.membroBancaId === membro.id);
  const podeAvaliar = !minhaAvaliacao && membro.papel !== 'SUPLENTE' && banca.status === 'CONFIRMADA';
  const nota = Math.round(criterios.reduce((soma, c) => soma + Number(notas[c.campo] || 0), 0) * 100) / 100;
  const nomeProfessor = (id: number) => professores.find((p) => p.id === id)?.usuario.nome;

  async function registrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!membro || !banca) return;
    const novos: Record<string, string> = {};
    for (const c of criterios) {
      const valor = Number(notas[c.campo]);
      if (notas[c.campo] === undefined || notas[c.campo] === '' || valor < 0 || valor > c.max) {
        novos[c.campo] = `Informe uma nota de 0 a ${c.max}.`;
      }
    }
    if (!parecer.trim()) novos.parecer = 'Escreva o parecer.';
    setErros(novos);
    if (Object.keys(novos).length) return;

    try {
      const registrada = await avaliacaoService.criar({
        membroBancaId: membro.id, nota, parecer, exigeCorrecoes, registradaEm: new Date().toISOString(),
      });
      // Quando o último titular avalia, a banca é encerrada com a nota final e o resultado.
      const titulares = banca.membrosBanca.filter((m) => m.papel !== 'SUPLENTE').map((m) => m.id);
      const deTitulares = [...avaliacoes, registrada].filter((a) => titulares.includes(a.membroBancaId));
      if (deTitulares.length === titulares.length) {
        const { notaFinal, resultado } = calcularResultado(deTitulares);
        await bancaService.atualizar(banca.id, { status: 'REALIZADA', notaFinal, resultado });
        await tccService.atualizar(banca.tccId, { status: resultado });
      }
      setMensagem({ variant: 'success', texto: 'Avaliação registrada.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao registrar a avaliação.' });
    }
  }

  return (
    <>
      <h1 className="h3">Avaliação da banca</h1>
      <p className="text-muted mb-4">
        {new Date(banca.dataHoraInicio).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
        {' · '}{banca.sala ? `Bloco ${banca.sala.bloco} – ${banca.sala.nome}` : banca.linkRemoto}
        {' · '}Papel: <Badge>{membro.papel}</Badge> · Banca: <Badge>{banca.status}</Badge>
      </p>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      {banca.resultado && (
        <Alert variant="info">Nota final: <strong>{banca.notaFinal}</strong> · Resultado: <Badge>{banca.resultado}</Badge></Alert>
      )}
      <div className="row">
        <div className="col-lg-5">
          <Card title={banca.tcc.titulo}>
            <p className="mb-1"><strong>PDF avaliado:</strong> {arquivo?.nomeOriginal} (v{arquivo?.versao})</p>
            <p className="mb-1"><strong>Composição:</strong></p>
            <ul>
              {banca.membrosBanca.map((m) => (
                <li key={m.id}>
                  {nomeProfessor(m.professorId)} — {m.papel.toLowerCase()}
                  {avaliacoes.some((a) => a.membroBancaId === m.id) && ' ✓ avaliou'}
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="col-lg-7">
          <Card title="Minha avaliação">
            {minhaAvaliacao ? (
              <>
                <p>Nota atribuída: <strong>{minhaAvaliacao.nota}</strong></p>
                <p>Parecer: {minhaAvaliacao.parecer}</p>
                <p>Exigiu correções: {minhaAvaliacao.exigeCorrecoes ? 'Sim' : 'Não'}</p>
              </>
            ) : !podeAvaliar ? (
              <Alert variant="info">
                {membro.papel === 'SUPLENTE' ? 'O suplente não registra avaliação.' : 'Só bancas confirmadas podem ser avaliadas.'}
              </Alert>
            ) : (
              <form onSubmit={registrar} noValidate>
                <div className="row">
                  {criterios.map((c) => (
                    <div className="col-md-6" key={c.campo}>
                      <Input label={c.label} name={c.campo} type="number" min={0} max={c.max} step={0.1}
                        value={notas[c.campo] ?? ''} error={erros[c.campo]}
                        onChange={(e) => setNotas({ ...notas, [c.campo]: e.target.value })} />
                    </div>
                  ))}
                </div>
                <p className="fs-5">Nota atribuída: <strong>{nota.toFixed(1)}</strong></p>
                <TextArea label="Parecer" name="parecer" value={parecer} error={erros.parecer}
                  onChange={(e) => setParecer(e.target.value)} />
                <Select label="Exigir correções antes da versão final?" name="exigeCorrecoes" value={String(exigeCorrecoes)}
                  options={[{ value: 'true', label: 'Sim' }, { value: 'false', label: 'Não' }]}
                  onChange={(e) => setExigeCorrecoes(e.target.value === 'true')} />
                <Button type="submit">Registrar avaliação</Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
