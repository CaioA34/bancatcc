import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import FileInput from '../components/FileInput';
import Input from '../components/Input';
import Select from '../components/Select';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import TextArea from '../components/TextArea';
import type { Aluno } from '../models/Aluno';
import { proximaVersao, type ArquivoTcc, type TipoArquivo } from '../models/ArquivoTcc';
import type { Periodo } from '../models/Periodo';
import type { ProfessorComUsuario } from '../models/Professor';
import type { Tcc } from '../models/Tcc';
import { arquivoService } from '../services/arquivoService';
import { authService } from '../services/authService';
import { periodoService } from '../services/periodoService';
import { professorService } from '../services/professorService';
import { buscarTccDoUsuario, tccService } from '../services/tccService';

const tccVazio = { titulo: '', resumo: '', palavrasChave: '', orientadorId: '', coorientadorId: '', periodoId: '' };

export default function EnvioPdf() {
  const usuario = authService.usuarioLogado()!;
  const [aluno, setAluno] = useState<Aluno>();
  const [tcc, setTcc] = useState<Tcc>();
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [professores, setProfessores] = useState<ProfessorComUsuario[]>([]);
  const [periodos, setPeriodos] = useState<Periodo[]>([]);
  const [formTcc, setFormTcc] = useState(tccVazio);
  const [tipo, setTipo] = useState<TipoArquivo>('PRE_BANCA');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [observacao, setObservacao] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      const dados = await buscarTccDoUsuario(usuario.id);
      setAluno(dados.aluno);
      setTcc(dados.tcc);
      if (dados.tcc) {
        setArquivos(await arquivoService.listar(`?tccId=${dados.tcc.id}&_sort=versao&_order=desc`));
      } else {
        setProfessores(await professorService.listar<ProfessorComUsuario>('?_expand=usuario'));
        setPeriodos(await periodoService.listar());
      }
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar os dados do TCC.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function cadastrarTcc(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const novos: Record<string, string> = {};
    if (!formTcc.titulo.trim()) novos.titulo = 'Informe o título.';
    if (!formTcc.resumo.trim()) novos.resumo = 'Informe o resumo.';
    if (!formTcc.palavrasChave.trim()) novos.palavrasChave = 'Informe as palavras-chave.';
    if (!formTcc.orientadorId) novos.orientadorId = 'Escolha o orientador.';
    if (formTcc.coorientadorId && formTcc.coorientadorId === formTcc.orientadorId) {
      novos.coorientadorId = 'O coorientador deve ser diferente do orientador.';
    }
    if (!formTcc.periodoId) novos.periodoId = 'Escolha o período letivo.';
    setErros(novos);
    if (Object.keys(novos).length || !aluno) return;
    try {
      await tccService.criar({
        alunoId: aluno.id,
        orientadorId: Number(formTcc.orientadorId),
        coorientadorId: formTcc.coorientadorId ? Number(formTcc.coorientadorId) : null,
        periodoId: Number(formTcc.periodoId),
        titulo: formTcc.titulo,
        resumo: formTcc.resumo,
        palavrasChave: formTcc.palavrasChave,
        status: 'EM_ANDAMENTO',
        criadoEm: new Date().toISOString(),
      });
      setMensagem({ variant: 'success', texto: 'TCC cadastrado. Agora envie o PDF.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao cadastrar o TCC.' });
    }
  }

  function escolherArquivo(e: ChangeEvent<HTMLInputElement>) {
    const escolhido = e.target.files?.[0] ?? null;
    setArquivo(escolhido);
    if (escolhido && escolhido.type !== 'application/pdf') setErros({ arquivo: 'O arquivo deve ser um PDF.' });
    // 20 MB em bytes
    else if (escolhido && escolhido.size > 20 * 1024 * 1024) setErros({ arquivo: 'O PDF deve ter no máximo 20 MB.' });
    else setErros({});
  }

  async function enviarPdf(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!arquivo) {
      setErros({ arquivo: 'Escolha o arquivo PDF.' });
      return;
    }
    if (erros.arquivo || !tcc) return;
    try {
      await arquivoService.criar({
        tccId: tcc.id,
        enviadoPor: usuario.id,
        tipo,
        versao: proximaVersao(arquivos),
        nomeOriginal: arquivo.name,
        mimeType: arquivo.type,
        tamanhoBytes: arquivo.size,
        enviadoEm: new Date().toISOString(),
        status: 'PENDENTE',
        observacao,
      });
      setArquivo(null);
      setObservacao('');
      setMensagem({ variant: 'success', texto: 'PDF enviado. Aguarde a análise do orientador.' });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao enviar o PDF.' });
    }
  }

  if (carregando) return <Spinner />;

  const opcoesProfessores = professores.map((p) => ({ value: p.id, label: p.usuario.nome }));

  return (
    <>
      <h1 className="h3 mb-4">{tcc ? 'Envio do arquivo do TCC' : 'Cadastrar TCC'}</h1>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}

      {!tcc && (
        <Card title="Dados do TCC">
          <form onSubmit={cadastrarTcc} noValidate>
            <Input label="Título" name="titulo" value={formTcc.titulo} error={erros.titulo}
              onChange={(e) => setFormTcc({ ...formTcc, titulo: e.target.value })} />
            <TextArea label="Resumo" name="resumo" value={formTcc.resumo} error={erros.resumo}
              onChange={(e) => setFormTcc({ ...formTcc, resumo: e.target.value })} />
            <Input label="Palavras-chave" name="palavrasChave" placeholder="separadas por vírgula"
              value={formTcc.palavrasChave} error={erros.palavrasChave}
              onChange={(e) => setFormTcc({ ...formTcc, palavrasChave: e.target.value })} />
            <div className="row">
              <div className="col-md-4">
                <Select label="Orientador" name="orientadorId" value={formTcc.orientadorId} error={erros.orientadorId}
                  options={opcoesProfessores} onChange={(e) => setFormTcc({ ...formTcc, orientadorId: e.target.value })} />
              </div>
              <div className="col-md-4">
                <Select label="Coorientador (opcional)" name="coorientadorId" value={formTcc.coorientadorId}
                  error={erros.coorientadorId} options={opcoesProfessores}
                  onChange={(e) => setFormTcc({ ...formTcc, coorientadorId: e.target.value })} />
              </div>
              <div className="col-md-4">
                <Select label="Período letivo" name="periodoId" value={formTcc.periodoId} error={erros.periodoId}
                  options={periodos.map((p) => ({ value: p.id, label: p.descricao }))}
                  onChange={(e) => setFormTcc({ ...formTcc, periodoId: e.target.value })} />
              </div>
            </div>
            <Button type="submit">Cadastrar TCC</Button>
          </form>
        </Card>
      )}

      {tcc && (
        <div className="row">
          <div className="col-lg-5">
            <Card title={tcc.titulo}>
              <p>Status do TCC: <Badge>{tcc.status}</Badge></p>
              <form onSubmit={enviarPdf} noValidate>
                <Select label="Tipo de envio" name="tipo" value={tipo}
                  options={[
                    { value: 'PRE_BANCA', label: 'PRE_BANCA — versão para a banca' },
                    { value: 'VERSAO_CORRIGIDA', label: 'VERSAO_CORRIGIDA' },
                    { value: 'VERSAO_FINAL', label: 'VERSAO_FINAL' },
                  ]}
                  onChange={(e) => setTipo(e.target.value as TipoArquivo)} />
                {/* key recria o input vazio depois de cada envio */}
                <FileInput key={arquivos.length} label="Arquivo (somente PDF, máx. 20 MB)" accept="application/pdf"
                  onChange={escolherArquivo} error={erros.arquivo} />
                <TextArea label="Observação para o orientador" name="observacao" value={observacao}
                  onChange={(e) => setObservacao(e.target.value)} />
                <Button type="submit">Enviar arquivo</Button>
              </form>
            </Card>
          </div>
          <div className="col-lg-7">
            <Card title="Histórico de versões">
              <Table
                data={arquivos}
                columns={[
                  { titulo: 'Versão', valor: (a) => `v${a.versao}` },
                  { titulo: 'Tipo', valor: (a) => a.tipo },
                  { titulo: 'Enviado em', valor: (a) => new Date(a.enviadoEm).toLocaleString('pt-BR') },
                  { titulo: 'Tamanho', valor: (a) => `${(a.tamanhoBytes / 1024 / 1024).toFixed(1)} MB` },
                  { titulo: 'Status', valor: (a) => <Badge>{a.status}</Badge> },
                ]}
              />
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
