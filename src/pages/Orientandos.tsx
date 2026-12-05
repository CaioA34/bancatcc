import { useEffect, useState } from 'react';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Card from '../components/Card';
import Spinner from '../components/Spinner';
import Table from '../components/Table';
import type { AlunoComUsuario } from '../models/Aluno';
import type { ArquivoTcc } from '../models/ArquivoTcc';
import type { Tcc } from '../models/Tcc';
import { alunoService } from '../services/alunoService';
import { arquivoService } from '../services/arquivoService';
import { authService } from '../services/authService';
import { professorService } from '../services/professorService';
import { tccService } from '../services/tccService';

export default function Orientandos() {
  const usuario = authService.usuarioLogado()!;
  const [tccs, setTccs] = useState<Tcc[]>([]);
  const [alunos, setAlunos] = useState<AlunoComUsuario[]>([]);
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([]);
  const [mensagem, setMensagem] = useState<{ variant: 'success' | 'danger'; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function carregar() {
    try {
      const [professor] = await professorService.listar(`?usuarioId=${usuario.id}`);
      setTccs(await tccService.listar(`?orientadorId=${professor.id}`));
      setAlunos(await alunoService.listar<AlunoComUsuario>('?_expand=usuario'));
      setArquivos(await arquivoService.listar('?_sort=versao&_order=desc'));
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao carregar os orientandos.' });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  async function avaliarPdf(tcc: Tcc, arquivo: ArquivoTcc, aprovado: boolean) {
    try {
      await arquivoService.atualizar(arquivo.id, { status: aprovado ? 'APROVADO_ORIENTADOR' : 'REJEITADO' });
      // Só um TCC ainda em andamento passa a apto; um TCC já agendado não volta de status.
      if (aprovado && arquivo.tipo === 'PRE_BANCA' && tcc.status === 'EM_ANDAMENTO') {
        await tccService.atualizar(tcc.id, { status: 'APTO_BANCA' });
      }
      setMensagem({ variant: 'success', texto: `Versão v${arquivo.versao} ${aprovado ? 'aprovada' : 'rejeitada'}.` });
      carregar();
    } catch {
      setMensagem({ variant: 'danger', texto: 'Erro ao atualizar a versão.' });
    }
  }

  if (carregando) return <Spinner />;

  return (
    <>
      <h1 className="h3 mb-4">Orientandos</h1>
      {mensagem && <Alert variant={mensagem.variant}>{mensagem.texto}</Alert>}
      {tccs.length === 0 && <Alert variant="info">Você ainda não orienta nenhum TCC.</Alert>}
      {tccs.map((tcc) => (
        <Card key={tcc.id} title={tcc.titulo}>
          <p>
            Aluno: {alunos.find((a) => a.id === tcc.alunoId)?.usuario.nome} · Status: <Badge>{tcc.status}</Badge>
          </p>
          <Table
            data={arquivos.filter((a) => a.tccId === tcc.id)}
            columns={[
              { titulo: 'Versão', valor: (a) => `v${a.versao}` },
              { titulo: 'Tipo', valor: (a) => a.tipo },
              { titulo: 'Arquivo', valor: (a) => a.nomeOriginal },
              { titulo: 'Enviado em', valor: (a) => new Date(a.enviadoEm).toLocaleString('pt-BR') },
              { titulo: 'Observação', valor: (a) => a.observacao },
              { titulo: 'Status', valor: (a) => <Badge>{a.status}</Badge> },
            ]}
            renderActions={(a) => a.status === 'PENDENTE' && (
              <>
                <Button size="sm" variant="success" onClick={() => avaliarPdf(tcc, a, true)}>Aprovar</Button>
                <Button size="sm" variant="outline-danger" onClick={() => avaliarPdf(tcc, a, false)}>Rejeitar</Button>
              </>
            )}
          />
        </Card>
      ))}
    </>
  );
}
